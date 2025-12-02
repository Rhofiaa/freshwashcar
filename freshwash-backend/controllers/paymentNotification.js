// controllers/paymentNotification.js
const crypto = require('crypto');
const pool = require('../config/db');
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;

function calcSignature(order_id, status_code, gross_amount) {
  const input = order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY;
  return crypto.createHash('sha512').update(input).digest('hex');
}

exports.handleNotification = async (req, res) => {
  const body = req.body;
  try {
    const { order_id, status_code, gross_amount, signature_key, transaction_status, payment_type, transaction_time } = body;

    // If testing flag present, skip signature verification so we can simulate notifications locally.
    if (req.query.testing !== 'true') {
      const expected = calcSignature(order_id, status_code, gross_amount.toString());
      if (expected !== signature_key) {
        console.warn('Invalid signature for order', order_id);
        return res.status(403).json({ status: 'invalid signature' });
      }
    } else {
      console.log('Bypassing signature verification (testing mode) for order', order_id);
    }

    // Update payments table berdasarkan order_id
    const conn = await pool.getConnection();
    try {
      const now = new Date();
      let newStatus = 'pending';
      if (transaction_status === 'settlement' || transaction_status === 'capture' || transaction_status === 'settlement') {
        newStatus = 'paid';
      } else if (transaction_status === 'expire') {
        newStatus = 'expired';
      } else if (transaction_status === 'cancel' || transaction_status === 'deny') {
        newStatus = 'failed';
      } else {
        newStatus = transaction_status; // simpan raw status
      }

      await conn.query(
        `UPDATE payments SET status = ?, provider_transaction_id = ?, payment_method = ?, raw_response = ?, paid_at = ?, updated_at = ?
         WHERE order_id = ?`,
        [
          newStatus,
          body.transaction_id || body.order_id || null,
          payment_type || null,
          JSON.stringify(body),
          newStatus === 'paid' ? now : null,
          now,
          order_id
        ]
      );
      // Update orders.payment_status in the orders table
      try {
        await conn.query(`UPDATE orders SET payment_status = ? WHERE order_code = ? LIMIT 1`, [newStatus, order_id]);
        console.log(`[paymentNotification] Order ${order_id} payment_status set to '${newStatus}' in orders table`);
      } catch (err) {
        console.warn(`[paymentNotification] Failed to update orders.payment_status for ${order_id}:`, err.message);
      }
    } finally {
      conn.release();
    }

    return res.json({ status: 'ok' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 'error', error: err.message });
  }
};