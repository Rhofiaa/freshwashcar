const axios = require('axios');
require('dotenv').config();

(async () => {
  try {
    const ngrokUrl = process.argv[2] || 'https://rawboned-prodigious-theda.ngrok.io';
    const order_id = process.argv[3] || 'FW-20251129-1416-45';
    const payload = {
      order_id,
      status_code: '200',
      gross_amount: '120000.00',
      signature_key: 'dummy',
      transaction_status: 'settlement',
      transaction_id: '0ba02ebb-1053-4be9-8182-4079d8c95517',
      payment_type: 'qris',
      transaction_time: (new Date()).toISOString().replace('T',' ').split('.')[0]
    };

    console.log('Sending test notification to', `${ngrokUrl}/api/payments/notification?testing=true`);
    const resp = await axios.post(`${ngrokUrl}/api/payments/notification?testing=true`, payload, { timeout: 10000 });
    console.log('Response:', resp.data);
  } catch (err) {
    console.error('Error sending test notification:', err.response?.data || err.message);
  }
})();