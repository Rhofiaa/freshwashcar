const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const token = jwt.sign({ id: 1, email: 'test@example.com' }, process.env.JWT_SECRET || 'freshwash_secret_key_2024_secure', { expiresIn: '1h' });

(async () => {
  try {
    console.log('Fetching reservations for test user...');
    const res = await axios.get('http://127.0.0.1:3000/api/user/reservations', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const reservations = res.data;
    console.log(`Found ${reservations.length} reservations`);
    for (const r of reservations) {
      const orderId = r.order_code || r.orderId;
      console.log('\nReservation', orderId);
      console.log('  reservation.id', r.id);
      console.log('  reservation.order_code', r.order_code);
      console.log('  reservation.orderId', r.orderId);

      // Try to fetch payment for that order
      try {
        const pay = await axios.get(`http://127.0.0.1:3000/api/payments/order/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('  Payment status:', pay.data.data ? pay.data.data.status : 'none');
      } catch (err) {
        console.error('  Error fetching payment:', err.response ? err.response.data : err.message);
      }
    }
  } catch (err) {
    console.error('Error fetching reservations:', err.response ? err.response.data : err.message);
  }
})();