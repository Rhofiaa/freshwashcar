const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkPayments() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME
  });

  try {
    console.log('=== Checking Payments in Database ===\n');
    
    const [payments] = await conn.query(
      `SELECT id, order_id, user_id, amount, status, created_at, paid_at, provider_transaction_id 
       FROM payments 
       ORDER BY created_at DESC 
       LIMIT 10`
    );
    
    console.log(`Found ${payments.length} payments:\n`);
    payments.forEach((p, i) => {
      console.log(`${i + 1}. Order ID: ${p.order_id}`);
      console.log(`   Status: ${p.status}`);
      console.log(`   Amount: ${p.amount}`);
      console.log(`   Created: ${p.created_at}`);
      console.log(`   Paid At: ${p.paid_at || 'NULL'}`);
      console.log(`   Provider TX ID: ${p.provider_transaction_id || 'NULL'}`);
      console.log('');
    });
    
    if (payments.length > 0) {
      console.log(`\n💡 Use this order_id for test: ${payments[0].order_id}`);
    }
    
  } finally {
    await conn.end();
  }
}

checkPayments();
