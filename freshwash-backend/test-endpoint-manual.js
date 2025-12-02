const jwt = require('jsonwebtoken');
const axios = require('axios');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'freshwash_secret_key_2024_secure';

// Generate test token untuk user_id = 1
const testToken = jwt.sign(
  { id: 1, email: 'test@example.com' },
  JWT_SECRET,
  { expiresIn: '24h' }
);

console.log('Generated Test Token:', testToken);
console.log('\n');

// Test endpoint
const order_id = 'FW-20251129-1416-45'; // Order yang sudah dibayar di Midtrans

async function testEndpoint() {
  try {
    console.log(`Testing GET /api/payments/order/${order_id}`);
    console.log(`Token: ${testToken.substring(0, 20)}...`);
    console.log('');
    
    const resp = await axios({
      method: 'get',
      url: `http://localhost:3000/api/payments/order/${order_id}`,
      headers: {
        'Authorization': `Bearer ${testToken}`
      }
    });
    
    console.log('✅ Response Status:', resp.status);
    console.log('\nPayment Data:');
    console.log('  Order ID:', resp.data.data.order_id);
    console.log('  Status:', resp.data.data.status);
    console.log('  Amount:', resp.data.data.amount);
    console.log('  Provider TX ID:', resp.data.data.provider_transaction_id);
    console.log('  Paid At:', resp.data.data.paid_at);
    console.log('  Created At:', resp.data.data.created_at);
    
    if (resp.data.data.status === 'paid') {
      console.log('\n✅ SUCCESS! Status is PAID');
    } else {
      console.log('\n⚠️  Status is still', resp.data.data.status);
    }
    
  } catch (err) {
    console.error('❌ Error:', err.message);
    if (err.response) {
      console.error('Response Status:', err.response.status);
      console.error('Response Data:', err.response.data);
    }
  }
}

testEndpoint();
