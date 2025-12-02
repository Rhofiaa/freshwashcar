// controllers/paymentController.js
const axios = require('axios');
const pool = require('../config/db'); // gunakan pool dari config/db.js
const qs = require('qs');

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;
const MIDTRANS_BASE = process.env.MIDTRANS_IS_PRODUCTION === 'true'
  ? 'https://api.midtrans.com'
  : 'https://api.sandbox.midtrans.com';

function authHeader() {
  const token = Buffer.from(MIDTRANS_SERVER_KEY + ':').toString('base64');
  return `Basic ${token}`;
}

exports.createSnapToken = async (req, res) => {
  try {
    const { order_id, gross_amount, items, callback_url } = req.body;
    // Get user_id dari authenticated user jika tersedia, atau dari body
    let user_id = req.user?.id || req.body.user_id || null;

    console.log('[createSnapToken] Request:', { order_id, gross_amount, user_id });
    console.log('[createSnapToken] MIDTRANS_SERVER_KEY available:', !!MIDTRANS_SERVER_KEY);
    console.log('[createSnapToken] MIDTRANS_BASE:', MIDTRANS_BASE);

    if (!order_id || !gross_amount) {
      return res.status(400).json({ 
        success: false, 
        error: 'order_id dan gross_amount diperlukan' 
      });
    }

    if (!MIDTRANS_SERVER_KEY) {
      console.error('[createSnapToken] MIDTRANS_SERVER_KEY tidak terset di .env');
      return res.status(500).json({
        success: false,
        error: 'Konfigurasi Midtrans tidak lengkap (MIDTRANS_SERVER_KEY)'
      });
    }

    // 1) simpan atau update record payments (status pending)
    const conn = await pool.getConnection();
    try {
      const now = new Date();
      console.log('[createSnapToken] Inserting or updating payment record to DB:', { order_id, user_id, gross_amount });
      await conn.query(
        `INSERT INTO payments (order_id, user_id, provider, amount, currency, status, callback_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE 
         user_id = VALUES(user_id),
         amount = VALUES(amount),
         status = 'pending',
         callback_url = VALUES(callback_url),
         updated_at = ?`,
        [order_id, user_id, 'midtrans', gross_amount, 'IDR', 'pending', callback_url || null, now, now, now]
      );
      console.log('[createSnapToken] ✅ Payment record inserted');
    } catch (dbErr) {
      console.error('[createSnapToken] ❌ DB Insert Error:', dbErr.message);
      conn.release();
      return res.status(500).json({ 
        success: false, 
        error: 'Gagal menyimpan data pembayaran ke database: ' + dbErr.message
      });
    } finally {
      conn.release();
    }

    // 2) buat request ke Midtrans Snap
    const body = {
      transaction_details: {
        order_id: String(order_id),
        gross_amount: Number(gross_amount)
      },
      item_details: items || [],
      customer_details: {
        // optional: isi nama, email, phone
        first_name: req.body.first_name || 'Customer'
      },
      callbacks: {
        finish: callback_url // optional, tergantung frontend flow
      }
    };

    console.log('[createSnapToken] Sending request to Midtrans:', { order_id, gross_amount, url: `${MIDTRANS_BASE}/snap/v1/transactions` });
    
    const resp = await axios({
      method: 'post',
      url: `${MIDTRANS_BASE}/snap/v1/transactions`,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader()
      },
      data: body
    });

    console.log('[createSnapToken] ✅ Midtrans response received:', { token: resp.data.token?.substring(0, 20) + '...', redirect_url: resp.data.redirect_url });

    // Simpan raw_response dari Midtrans ke tabel payments (untuk audit/debug)
    try {
      const conn2 = await pool.getConnection();
      try {
        const now2 = new Date();
        await conn2.query(
          `UPDATE payments SET raw_response = ?, updated_at = ? WHERE order_id = ?`,
          [JSON.stringify(resp.data), now2, order_id]
        );
      } finally {
        conn2.release();
      }
    } catch (err) {
      console.warn('Gagal menyimpan raw_response ke payments:', err.message || err);
    }

    // Snap response punya token dan redirect_url
    return res.json({
      success: true,
      snapToken: resp.data.token,
      redirect_url: resp.data.redirect_url,
      raw: resp.data
    });
  } catch (err) {
    console.error('[createSnapToken] ❌ Error:', {
      message: err.message,
      midtrans_error: err.response?.data,
      status: err.response?.status
    });
    
    // Return error detail untuk debug
    const errorMsg = err.response?.data?.error_id 
      ? `Midtrans Error (${err.response.data.error_id}): ${err.response.data.error_message}`
      : err.message;
    
    return res.status(500).json({ success: false, error: errorMsg, details: err.response?.data });
  }
};

// Ambil pembayaran untuk user yang sedang login
exports.getUserPayments = async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(400).json({ success: false, message: 'User tidak ditemukan' });

    const conn = await pool.getConnection();
    try {
      // Join dengan tabel orders untuk mengecek status reservasi
      // Hanya tampilkan pembayaran untuk reservasi yang:
      // 1. TIDAK dibatalkan (status != 'dibatalkan')
      // 2. Pembayaran sudah lunas (status = 'paid') ATAU masih dalam proses
      const [rows] = await conn.query(
        `SELECT p.* FROM payments p
         INNER JOIN orders o ON p.order_id = o.order_code
         WHERE p.user_id = ? 
         AND o.status != 'dibatalkan'
         AND (p.status = 'paid' OR o.status IN ('pending', 'scheduled', 'dalam_antrian', 'sedang_dicuci', 'pencucian_selesai', 'selesai'))
         ORDER BY p.created_at DESC`,
        [userId]
      );
      return res.json({ success: true, data: rows });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Ambil semua pembayaran (admin)
exports.getAllPayments = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(`SELECT * FROM payments ORDER BY created_at DESC`);
      return res.json({ success: true, data: rows });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Ambil payment berdasarkan order_id (bisa diakses user/admin)
exports.getPaymentByOrder = async (req, res) => {
  try {
    const { order_id } = req.params;
    console.log(`\n[getPaymentByOrder] Called for order_id: ${order_id}`);
    
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(`SELECT * FROM payments WHERE order_id = ? LIMIT 1`, [order_id]);
      if (!rows || rows.length === 0) {
        console.log(`[getPaymentByOrder] Payment not found for order_id: ${order_id}`);
        return res.status(404).json({ success: false, message: 'Payment tidak ditemukan' });
      }
      
      const payment = rows[0];
      console.log(`[getPaymentByOrder] Current DB status: ${payment.status}`);
      
      // Jika status masih pending, query ke Midtrans untuk cek status real
      if (payment.status === 'pending') {
        try {
          console.log(`[getPaymentByOrder] Querying Midtrans API for status...`);
          const midtransResp = await axios({
            method: 'get',
            url: `${MIDTRANS_BASE}/v2/${order_id}/status`,
            headers: {
              'Authorization': authHeader()
            }
          });
          
          const midtransData = midtransResp.data;
          console.log(`[getPaymentByOrder] Midtrans transaction_status: ${midtransData.transaction_status}`);
          
          // Jika Midtrans menunjukkan paid/settlement, update DB
          if (midtransData.transaction_status === 'settlement' || midtransData.transaction_status === 'capture') {
            console.log(`[getPaymentByOrder] ✅ Midtrans shows PAID, updating DB...`);
            const now = new Date();
            await conn.query(
              `UPDATE payments SET status = 'paid', provider_transaction_id = ?, payment_method = ?, raw_response = ?, paid_at = ?, updated_at = ?
               WHERE order_id = ?`,
              [
                midtransData.transaction_id || order_id,
                midtransData.payment_type || null,
                JSON.stringify(midtransData),
                now,
                now,
                order_id
              ]
            );
              // Update the orders table status to 'paid' as well
              try {
                // Try to update orders.payment_status (safer than changing orders.status enum)
                await conn.query(`UPDATE orders SET payment_status = ? WHERE order_code = ? LIMIT 1`, ['paid', order_id]);
                console.log(`[getPaymentByOrder] ✅ orders table payment_status updated to 'paid' for ${order_id}`);
              } catch (err) {
                console.warn(`[getPaymentByOrder] Failed to update orders.payment_status for ${order_id}:`, err.message);
              }
            
            console.log(`[getPaymentByOrder] ✅ DB updated successfully. Fetching updated record...`);
            // Re-query updated payment
            const [updated] = await conn.query(`SELECT * FROM payments WHERE order_id = ? LIMIT 1`, [order_id]);
            console.log(`[getPaymentByOrder] Returning updated payment with status: ${updated[0].status}`);
            return res.json({ success: true, data: updated[0] });
          } else {
            console.log(`[getPaymentByOrder] Midtrans status not paid (${midtransData.transaction_status}), keeping pending`);
          }
        } catch (err) {
          console.error(`[getPaymentByOrder] Error checking Midtrans: ${err.message}`);
          console.error(err.response?.data || '');
          // Jika Midtrans error, tetap return data dari DB
        }
      }
      
      console.log(`[getPaymentByOrder] Returning payment with status: ${payment.status}`);
      return res.json({ success: true, data: payment });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(`[getPaymentByOrder] Fatal error: ${err.message}`);
    console.error(err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Verifikasi ulang status pembayaran ke Midtrans dan update DB
exports.verifyPaymentStatus = async (req, res) => {
  try {
    const { order_id } = req.params;
    console.log(`\n[verifyPaymentStatus] Verifying payment status for order_id: ${order_id}`);
    
    const conn = await pool.getConnection();
    try {
      // Query ke Midtrans untuk status terbaru
      const midtransResp = await axios({
        method: 'get',
        url: `${MIDTRANS_BASE}/v2/${order_id}/status`,
        headers: {
          'Authorization': authHeader()
        }
      });
      
      const midtransData = midtransResp.data;
      console.log(`[verifyPaymentStatus] Midtrans transaction_status: ${midtransData.transaction_status}`);
      
      // Tentukan status baru berdasarkan Midtrans
      let newStatus = 'pending';
      if (midtransData.transaction_status === 'settlement' || midtransData.transaction_status === 'capture') {
        newStatus = 'paid';
      } else if (midtransData.transaction_status === 'expire') {
        newStatus = 'expired';
      } else if (midtransData.transaction_status === 'cancel' || midtransData.transaction_status === 'deny') {
        newStatus = 'failed';
      } else {
        newStatus = midtransData.transaction_status;
      }
      
      // Update database
      const now = new Date();
      await conn.query(
        `UPDATE payments SET status = ?, provider_transaction_id = ?, payment_method = ?, raw_response = ?, paid_at = ?, updated_at = ?
         WHERE order_id = ?`,
        [
          newStatus,
          midtransData.transaction_id || order_id,
          midtransData.payment_type || null,
          JSON.stringify(midtransData),
          newStatus === 'paid' ? now : null,
          now,
          order_id
        ]
      );
      
      // Update orders table
      try {
        await conn.query(`UPDATE orders SET payment_status = ? WHERE order_code = ? LIMIT 1`, [newStatus, order_id]);
        console.log(`[verifyPaymentStatus] orders.payment_status updated to '${newStatus}'`);
      } catch (err) {
        console.warn(`[verifyPaymentStatus] Failed to update orders.payment_status:`, err.message);
      }
      
      console.log(`[verifyPaymentStatus] ✅ Status updated to '${newStatus}'`);
      return res.json({ success: true, status: newStatus, data: midtransData });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(`[verifyPaymentStatus] Error:`, err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
};