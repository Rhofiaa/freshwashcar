const axios = require('axios');
const crypto = require('crypto');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function notify(order_id, gross_amount) {
  const status_code = '200';
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const signature = crypto.createHash('sha512').update(order_id + status_code + String(gross_amount) + serverKey).digest('hex');

  const payload = {
    order_id,
    status_code,
    gross_amount: String(gross_amount),
    signature_key: signature,
    transaction_status: 'settlement',
    payment_type: 'bank_transfer',
    transaction_id: 'SIMULATED-TRX-' + Date.now(),
    transaction_time: new Date().toISOString().replace('T', ' ').split('.')[0]
  };

  try {
    // Use testing=true to bypass signature verification locally
    const resp = await axios.post('http://localhost:3000/api/payments/notification?testing=true', payload, {
      headers: { 'Content-Type': 'application/json' }
    });
    console.log('Notification response:', resp.data);
  } catch (err) {
    console.error('Notification error:', err.response?.data || err.message || err);
  }
}

const order = process.argv[2] || 'TEST-ORDER-SCRIPT-001';
const amount = process.argv[3] ? Number(process.argv[3]) : 10000;
notify(order, amount);
