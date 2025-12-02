// manual-payment-verification.js
// Script untuk memverifikasi dan manual UPDATE payment status di database
// Gunakan ini jika payment berhasil tapi status di DB masih pending

const mysql = require('mysql2/promise');
require('dotenv').config();

async function verifyAndUpdatePayment(orderId, newStatus = 'paid') {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
    });

    const conn = await pool.getConnection();

    console.log('=== Manual Payment Verification ===');
    console.log('Order ID:', orderId);
    console.log('');

    // Query current status
    const [current] = await conn.query(
      `SELECT id, order_id, status, amount, provider_transaction_id FROM payments WHERE order_id = ?`,
      [orderId]
    );

    if (!current || current.length === 0) {
      console.log('❌ Payment record tidak ditemukan');
      conn.release();
      process.exit(1);
    }

    console.log('Status sebelum:', current[0].status);
    console.log('');

    // Update status
    const now = new Date();
    await conn.query(
      `UPDATE payments SET status = ?, paid_at = ?, updated_at = ? WHERE order_id = ?`,
      [newStatus, newStatus === 'paid' ? now : null, now, orderId]
    );

    // Query hasil update
    const [updated] = await conn.query(
      `SELECT id, order_id, status, amount, paid_at, provider_transaction_id FROM payments WHERE order_id = ?`,
      [orderId]
    );

    console.log('✅ Update berhasil');
    console.log('Status setelah:', updated[0].status);
    console.log('Paid At:', updated[0].paid_at);
    console.log('');

    conn.release();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

// Ambil order_id dari argument
const orderId = process.argv[2];
if (!orderId) {
  console.log('Usage: node manual-payment-verification.js <order_id> [status]');
  console.log('Example: node manual-payment-verification.js FW-20251129-1000-1 paid');
  process.exit(1);
}

const status = process.argv[3] || 'paid';
verifyAndUpdatePayment(orderId, status);
