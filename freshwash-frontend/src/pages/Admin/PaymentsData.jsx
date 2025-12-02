import React, { useEffect, useState } from 'react';
import RequireAdmin from '../../components/RequireAdmin';
import MainLayout from '../../layouts/MainLayout';

export default function PaymentsData() {
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:3000/api/payments', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) setPayments(json.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchPayments();
  }, []);

  return (
    <RequireAdmin>
      <MainLayout>
        <div className="container mx-auto px-6 py-8">
          <h2 className="text-2xl font-bold mb-4">Semua Pembayaran</h2>
          <div className="overflow-auto">
            <table className="min-w-full bg-white">
              <thead>
                <tr>
                  <th className="py-2 px-4">ID</th>
                  <th className="py-2 px-4">Order ID</th>
                  <th className="py-2 px-4">User ID</th>
                  <th className="py-2 px-4">Jumlah</th>
                  <th className="py-2 px-4">Status</th>
                  <th className="py-2 px-4">Metode</th>
                  <th className="py-2 px-4">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t">
                    <td className="py-2 px-4">{p.id}</td>
                    <td className="py-2 px-4">{p.order_id}</td>
                    <td className="py-2 px-4">{p.user_id}</td>
                    <td className="py-2 px-4">Rp {Number(p.amount).toLocaleString('id-ID')}</td>
                    <td className="py-2 px-4">{p.status}</td>
                    <td className="py-2 px-4">{p.payment_method || p.provider}</td>
                    <td className="py-2 px-4">{new Date(p.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </MainLayout>
    </RequireAdmin>
  );
}
