const axios = require('axios');
require('dotenv').config();

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;
const MIDTRANS_BASE = 'https://api.sandbox.midtrans.com';

function authHeader() {
  const token = Buffer.from(MIDTRANS_SERVER_KEY + ':').toString('base64');
  return `Basic ${token}`;
}

async function checkMidtransStatus(order_id) {
  try {
    console.log(`\n=== Checking Midtrans Status for: ${order_id} ===\n`);
    
    const resp = await axios({
      method: 'get',
      url: `${MIDTRANS_BASE}/v2/${order_id}/status`,
      headers: {
        'Authorization': authHeader()
      }
    });
    
    const data = resp.data;
    console.log('Midtrans Response:');
    console.log('  Order ID:', data.order_id);
    console.log('  Transaction ID:', data.transaction_id);
    console.log('  Transaction Status:', data.transaction_status);
    console.log('  Status Code:', data.status_code);
    console.log('  Gross Amount:', data.gross_amount);
    console.log('  Payment Type:', data.payment_type);
    console.log('  Transaction Time:', data.transaction_time);
    
    // Tampilkan status mapping
    console.log('\n📊 Status Mapping to DB:');
    if (data.transaction_status === 'settlement' || data.transaction_status === 'capture') {
      console.log('  → Should be: PAID ✅');
    } else if (data.transaction_status === 'pending') {
      console.log('  → Should be: PENDING ⏳');
    } else if (data.transaction_status === 'expire') {
      console.log('  → Should be: EXPIRED ❌');
    } else {
      console.log('  → Should be:', data.transaction_status);
    }
    
  } catch (err) {
    if (err.response?.status === 404) {
      console.error('❌ Order not found in Midtrans!');
      console.log('   This order may never have been created in Midtrans');
    } else {
      console.error('❌ Error:', err.response?.data || err.message);
    }
  }
}

// Test with recent orders
const orders = [
  'FW-20251129-1416-45',
  'FW-20251129-1412-44', 
  'FW-2025-1129-1000-999',
];

(async () => {
  for (const order_id of orders) {
    await checkMidtransStatus(order_id);
  }
})();
