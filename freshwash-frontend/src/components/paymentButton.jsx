// src/components/PaymentButton.jsx
import React from 'react';

// order = { order_id, gross_amount, items, user_id, first_name, callback_url }
export default function PaymentButton({ order }) {
  const startPayment = async (order) => {
    try {
      const resp = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      const data = await resp.json();
      if (!data.success) throw new Error('Gagal membuat transaksi');

      const token = data.snapToken;
      window.snap.pay(token, {
        onSuccess: function(result){
          console.log('success', result);
          // contoh: redirect ke halaman success atau panggil API untuk verify
        },
        onPending: function(result){
          console.log('pending', result);
        },
        onError: function(result){
          console.log('error', result);
        },
        onClose: function(){
          console.log('customer closed the popup without finishing the payment');
        }
      });
    } catch (err) {
      console.error(err);
      alert('Gagal memulai pembayaran: ' + (err.message || err));
    }
  };

  return (
    <button onClick={() => startPayment(order)}>
      Bayar Sekarang
    </button>
  );
}