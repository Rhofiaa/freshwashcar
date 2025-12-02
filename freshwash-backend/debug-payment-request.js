// debug-payment-request.js
// Script untuk test memanggil /api/payments/create dengan payload yang sama seperti frontend
// Jalankan: node debug-payment-request.js

const http = require('http');

const payload = {
  order_id: 'FW-2025-1129-1000-999',
  gross_amount: 50000,
  items: [
    {
      id: '4',
      price: 50000,
      quantity: 1,
      name: 'Cuci Mobil Angkat',
    },
  ],
  user_id: 1,
  first_name: 'Tester User',
  callback_url: 'http://localhost:5175/payment-result',
};

const postData = JSON.stringify(payload);

console.log('=== Debug Payment Create Request ===');
console.log('Endpoint: POST http://localhost:3000/api/payments/create');
console.log('Payload:', JSON.stringify(payload, null, 2));
console.log('');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/payments/create',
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
    console.log('✅ Response Status:', res.statusCode);
    console.log('Response Headers:', res.headers);
    console.log('');
    console.log('Response Body:');
    try {
      const json = JSON.parse(data);
      console.log(JSON.stringify(json, null, 2));
    } catch {
      console.log(data);
    }
    console.log('');
    
    if (res.statusCode === 200) {
      console.log('✅ Create payment berhasil!');
      console.log('Cek database: SELECT * FROM payments WHERE order_id = \'FW-2025-1129-1000-999\'');
    } else {
      console.log('❌ Ada error. Periksa response di atas.');
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Error:', error.message);
});

req.write(postData);
req.end();
