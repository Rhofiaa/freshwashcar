// test-payment.js
// Script untuk generate signature dan test notification endpoint
// Jalankan: node test-payment.js

const crypto = require('crypto');
const http = require('http');

// Config
const SERVER_KEY = 'YOUR_MIDTRANS_SERVER_KEY_HERE';
const ORDER_ID = 'TEST-PAYMENT-001';
const STATUS_CODE = '200';
const GROSS_AMOUNT = '50000';

// Generate signature
function generateSignature(orderId, statusCode, grossAmount) {
  const input = orderId + statusCode + grossAmount + SERVER_KEY;
  return crypto.createHash('sha512').update(input).digest('hex');
}

const signature = generateSignature(ORDER_ID, STATUS_CODE, GROSS_AMOUNT);

console.log('=== Test Payment Notification ===');
console.log('Order ID:', ORDER_ID);
console.log('Status Code:', STATUS_CODE);
console.log('Gross Amount:', GROSS_AMOUNT);
console.log('Signature:', signature);
console.log('');

// Payload notifikasi
const payload = {
  order_id: ORDER_ID,
  status_code: STATUS_CODE,
  gross_amount: GROSS_AMOUNT,
  signature_key: signature,
  transaction_status: 'settlement',
  payment_type: 'bank_transfer',
  transaction_id: 'MID-' + Math.random().toString(36).substr(2, 9),
  transaction_time: new Date().toISOString(),
};

console.log('Payload:', JSON.stringify(payload, null, 2));
console.log('');

// Kirim POST ke /api/payments/notification
const postData = JSON.stringify(payload);

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/payments/notification',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData),
  },
};

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    console.log('Response Status:', res.statusCode);
    console.log('Response:', data);
    console.log('');
    console.log('✅ Test selesai. Cek database untuk melihat update pada tabel payments.');
  });
});

req.on('error', (error) => {
  console.error('Error:', error.message);
});

req.write(postData);
req.end();
