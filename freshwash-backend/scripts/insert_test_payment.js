const pool = require('../config/db');

async function insert() {
  const conn = await pool.getConnection();
  try {
    const now = new Date();
    const order_id = process.argv[2] || 'TEST-ORDER-SCRIPT-001';
    const user_id = process.argv[3] ? Number(process.argv[3]) : null;
    const amount = process.argv[4] ? Number(process.argv[4]) : 10000;

    const [result] = await conn.query(
      `INSERT INTO payments (order_id, user_id, provider, amount, currency, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [order_id, user_id, 'midtrans', amount, 'IDR', 'pending', now, now]
    );
    console.log('Inserted payment id:', result.insertId, 'order_id:', order_id);
  } catch (err) {
    console.error(err);
  } finally {
    conn.release();
  }
  process.exit(0);
}

insert();
