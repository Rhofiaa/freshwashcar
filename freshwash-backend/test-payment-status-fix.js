const axios = require('axios');
require('dotenv').config();

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;
const MIDTRANS_BASE = process.env.MIDTRANS_IS_PRODUCTION === 'true'
  ? 'https://api.midtrans.com'
  : 'https://api.sandbox.midtrans.com';

function authHeader() {
  const token = Buffer.from(MIDTRANS_SERVER_KEY + ':').toString('base64');
  return `Basic ${token}`;
}

async function testPaymentStatusSync() {
  try {
    console.log('=== Testing Payment Status Sync ===\n');
    
    // Ganti dengan order_id pembayaran yang sudah dilakukan
    const order_id = 'ORDER-20250129-USER1-001'; // Ubah sesuai order_id kamu
    
    console.log(`1. Testing Midtrans API query for order: ${order_id}`);
    console.log(`   Midtrans Base: ${MIDTRANS_BASE}`);
    
    const midtransResp = await axios({
      method: 'get',
      url: `${MIDTRANS_BASE}/v2/${order_id}/status`,
      headers: {
        'Authorization': authHeader()
      }
    });
    
    console.log(`✓ Midtrans API Response:\n`, {
      transaction_id: midtransResp.data.transaction_id,
      transaction_status: midtransResp.data.transaction_status,
      order_id: midtransResp.data.order_id,
      gross_amount: midtransResp.data.gross_amount,
      payment_type: midtransResp.data.payment_type,
    });
    
    console.log(`\n2. Testing backend endpoint GET /api/payments/order/${order_id}`);
    
    const backendResp = await axios({
      method: 'get',
      url: `http://localhost:3000/api/payments/order/${order_id}`,
      headers: {
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJ1c2VyQGV4YW1wbGUuY29tIiwiaWF0IjoxNzA4MzAxNzAzfQ.8qS_2eY3vH_k0pT9w6xL4m5nQ8aB2cD3eF4gH5iJ6kL'
      }
    });
    
    console.log(`✓ Backend API Response:\n`, {
      success: backendResp.data.success,
      status: backendResp.data.data?.status,
      amount: backendResp.data.data?.amount,
      created_at: backendResp.data.data?.created_at,
      paid_at: backendResp.data.data?.paid_at,
    });
    
    if (backendResp.data.data?.status === 'paid') {
      console.log('\n✅ SUCCESS! Payment status is now PAID');
    } else {
      console.log('\n⚠️  WARNING! Payment status is still PENDING');
      console.log('   This means the Midtrans sync did NOT work');
      console.log('   Check backend logs for errors');
    }
    
  } catch (err) {
    console.error('❌ Error:', err.response?.data || err.message);
    if (err.response?.status === 401) {
      console.error('   → Invalid token or endpoint not authenticated properly');
    }
  }
}

testPaymentStatusSync();
