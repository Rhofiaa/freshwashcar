const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkSchema() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME
  });

  try {
    const [columns] = await conn.query(
      `DESCRIBE users`
    );
    
    console.log('Users table columns:');
    columns.forEach(c => {
      console.log(`  ${c.Field} (${c.Type})`);
    });
    
    console.log('\n\nPayments table columns:');
    const [paymentCols] = await conn.query(`DESCRIBE payments`);
    paymentCols.forEach(c => {
      console.log(`  ${c.Field} (${c.Type})`);
    });
    
  } finally {
    await conn.end();
  }
}

checkSchema();
