// test-insert-payment.js
// Script untuk INSERT test payment record ke database
// Jalankan: node test-insert-payment.js

const mysql = require('mysql2/promise');
require('dotenv').config();

async function testInsertPayment() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    const conn = await pool.getConnection();

    console.log('=== Test Insert Payment ===');
    console.log('Database:', process.env.DB_NAME);
    console.log('');

    // Insert test payment
    const now = new Date();
    const orderId = 'TEST-PAYMENT-001';
    const userId = 1;
    const amount = 50000;

    const [result] = await conn.execute(
      `INSERT INTO payments (order_id, user_id, provider, amount, currency, status, callback_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderId, userId, 'midtrans', amount, 'IDR', 'pending', null, now, now]
    );

    console.log('✅ Insert berhasil');
    console.log('Inserted ID:', result.insertId);
    console.log('Order ID:', orderId);
    console.log('Status: pending');
    console.log('');

    // Query untuk memverifikasi
    const [rows] = await conn.query(
      `SELECT id, order_id, user_id, provider, amount, currency, status, created_at, updated_at FROM payments WHERE order_id = ?`,
      [orderId]
    );

    console.log('Record di database:');
    console.log(rows[0]);
    console.log('');

    conn.release();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

testInsertPayment();
