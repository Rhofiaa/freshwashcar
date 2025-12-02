const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkOrder(orderCode) {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME
  });

  try {
    const [rows] = await conn.query(
      `SELECT order_id, order_code, status, final_price, created_at FROM orders WHERE order_code = ? LIMIT 1`,
      [orderCode]
    );
    if (rows.length === 0) {
      console.log('Order not found:', orderCode);
      return;
    }
    console.log(rows[0]);
  } finally {
    await conn.end();
  }
}

const orderCode = process.argv[2] || 'FW-20251129-1416-45';
checkOrder(orderCode);
