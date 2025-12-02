const jwt = require('jsonwebtoken');
const axios = require('axios');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'freshwash_secret_key_2024_secure';
const testToken = jwt.sign(
  { id: 1, email: 'test@example.com' },
  JWT_SECRET,
  { expiresIn: '24h' }
);

async function testSync() {
  try {
    console.log('=== Testing Payment Status Sync ===\n');
    
    // Test dengan order yang sudah dibayar di Midtrans
    const order_id = 'FW-20251129-1416-45';
    
    console.log(`Order ID: ${order_id}`);
    console.log('Expected Midtrans status: settlement (PAID)');
    console.log('Expected DB status before: pending');
    console.log('Expected DB status after: paid\n');
    
    console.log('Calling: GET /api/payments/order/' + order_id);
    console.log('');
    
    const resp = await axios({
      method: 'get',
      url: `http://127.0.0.1:3000/api/payments/order/${order_id}`,
      headers: {
        'Authorization': `Bearer ${testToken}`
      },
      timeout: 5000
    });
    
    const payment = resp.data.data;
    
    console.log('✅ Response received:\n');
    console.log(`  Order ID: ${payment.order_id}`);
    console.log(`  Status: ${payment.status}`);
    console.log(`  Amount: ${payment.amount}`);
    console.log(`  Provider TX ID: ${payment.provider_transaction_id}`);
    console.log(`  Paid At: ${payment.paid_at}`);
    console.log(`  Updated At: ${payment.updated_at}`);
    
    if (payment.status === 'paid') {
      console.log('\n✅ SUCCESS! Status is now PAID');
      console.log('   The sync from Midtrans API worked!');
    } else if (payment.status === 'pending') {
      console.log('\n⚠️  Status is still PENDING');
      console.log('   Possible reasons:');
      console.log('   1. Payment not completed in Midtrans');
      console.log('   2. Backend error connecting to Midtrans');
      console.log('   3. Check backend logs for errors');
    } else {
      console.log(`\n❓ Unexpected status: ${payment.status}`);
    }
    
  } catch (err) {
    console.error('❌ Error:', err.message);
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Data:', err.response.data);
    }
  }
}

testSync();
