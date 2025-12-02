import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';

const PaymentComponent = ({ orderId, finalPrice, customerName, onPaymentSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);

  // Load Midtrans Snap script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', 'SB-Mid-client-XXXXXXX'); // akan di-set dari backend
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handlePayment = async () => {
    if (!orderId || !finalPrice) {
      Swal.fire({
        icon: 'error',
        title: 'Data Tidak Lengkap',
        text: 'Order ID atau harga tidak ditemukan.',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get user token
      const token = localStorage.getItem('token');
      if (!token) {
        Swal.fire({
          icon: 'error',
          title: 'Belum Login',
          text: 'Silakan login terlebih dahulu untuk melakukan pembayaran.',
          confirmButtonColor: '#ef4444',
        });
        setIsLoading(false);
        return;
      }

      const response = await fetch('http://localhost:3000/api/payments/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_id: String(orderId),
          gross_amount: Number(finalPrice),
          items: [
            {
              id: String(orderId),
              price: Number(finalPrice),
              quantity: 1,
              name: 'Service Payment',
            },
          ],
          first_name: customerName || 'Customer',
          callback_url: `${window.location.origin}/payment-result`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const paymentResult = await response.json();
      console.log('Payment response:', paymentResult);

      if (paymentResult && paymentResult.success && paymentResult.snapToken) {
        // Check if snap is loaded
        if (!window.snap) {
          throw new Error('Midtrans Snap script belum dimuat. Silakan refresh halaman dan coba lagi.');
        }

        // Display Snap popup
        window.snap.pay(paymentResult.snapToken, {
          onSuccess: async function (result) {
            console.log('✅ Payment success', result);
            
            // Verifikasi status ke backend (backend akan query Midtrans)
            try {
              const token = localStorage.getItem('token');
              const verifyResp = await fetch(`http://localhost:3000/api/payments/order/${String(orderId)}`, {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });
              if (verifyResp.ok) {
                const verifyData = await verifyResp.json();
                console.log('✅ Status verified from backend:', verifyData);
              }
            } catch (err) {
              console.warn('⚠️ Failed to verify status:', err);
            }
            
            Swal.fire({
              icon: 'success',
              title: 'Pembayaran Berhasil!',
              text: 'Terima kasih, pembayaran Anda telah diterima.',
              confirmButtonColor: '#0ea5e9',
            }).then(() => {
              if (onPaymentSuccess) {
                onPaymentSuccess();
              }
            });
          },
          onPending: function (result) {
            console.log('⏳ Payment pending', result);
            Swal.fire({
              icon: 'info',
              title: 'Pembayaran Menunggu',
              text: 'Pembayaran Anda sedang diproses.',
              confirmButtonColor: '#0ea5e9',
            });
          },
          onError: function (result) {
            console.error('❌ Payment error', result);
            Swal.fire({
              icon: 'error',
              title: 'Pembayaran Gagal',
              text: 'Terjadi kesalahan dalam pembayaran. Silakan coba lagi.',
              confirmButtonColor: '#ef4444',
            });
          },
          onClose: function () {
            console.log('❌ Payment popup closed');
            setIsLoading(false);
          },
        });
      } else {
        const errorMsg = paymentResult?.error || 'Gagal membuat transaksi pembayaran';
        console.warn('⚠️ Payment creation failed:', errorMsg);
        Swal.fire({
          icon: 'error',
          title: 'Pembayaran Gagal',
          text: errorMsg,
          confirmButtonColor: '#ef4444',
        });
        setIsLoading(false);
      }
    } catch (err) {
      console.error('❌ Error creating payment:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.message || 'Terjadi kesalahan dalam membuat pembayaran.',
        confirmButtonColor: '#ef4444',
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t">
      <button
        onClick={handlePayment}
        disabled={isLoading}
        className={`w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors ${
          isLoading ? 'cursor-not-allowed bg-sky-400' : ''
        }`}
      >
        {isLoading ? 'Memproses...' : 'Bayar Sekarang'}
      </button>
    </div>
  );
};

export default PaymentComponent;
