import React, { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import { motion } from "framer-motion";
import axios from "axios";
import Swal from "sweetalert2";
import { RefreshCw } from "lucide-react";

const PaymentHistory = () => {
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [refreshing, setRefreshing] = useState(null);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoadingPayments(true);
        const token = localStorage.getItem("token");
        const response = await axios.get("http://localhost:3000/api/payments/user", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.data && response.data.success && Array.isArray(response.data.data)) {
          setPayments(response.data.data);
        } else {
          setPayments([]);
        }
      } catch (err) {
        setPayments([]);
      } finally {
        setLoadingPayments(false);
      }
    };
    fetchPayments();
  }, []);

  const handleRefreshStatus = async (orderId) => {
    try {
      setRefreshing(orderId);
      const token = localStorage.getItem("token");
      const response = await axios.post(`http://localhost:3000/api/payments/verify/${orderId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (response.data.success) {
        Swal.fire("✅ Status Diperbarui", `Status pembayaran: ${response.data.status}`, "success");
        // Reload payments
        const paymentsResp = await axios.get("http://localhost:3000/api/payments/user", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (paymentsResp.data && paymentsResp.data.success) {
          setPayments(paymentsResp.data.data);
        }
      }
    } catch (err) {
      Swal.fire("❌ Gagal", err.response?.data?.error || err.message, "error");
    } finally {
      setRefreshing(null);
    }
  };

  return (
    <MainLayout>
      <motion.div
        className="max-w-xl mx-auto py-10 px-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <h2 className="text-2xl font-semibold mb-6">Riwayat Pembayaran</h2>
        {loadingPayments ? (
          <p>Memuat riwayat pembayaran...</p>
        ) : payments.length === 0 ? (
          <p>Belum ada riwayat pembayaran.</p>
        ) : (
          <div className="space-y-3">
            {payments.map((pay) => (
              <div key={pay.id || pay.order_id} className="border rounded p-3 bg-white shadow">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-semibold">Order ID: {pay.order_id}</span>
                    <span className={`ml-4 ${pay.status === 'paid' ? 'text-green-600 font-semibold' : 'text-yellow-600 font-semibold'}`}>
                      {pay.status === 'paid' ? '✅ Lunas' : pay.status === 'pending' ? '⏳ Pending' : pay.status}
                    </span>
                  </div>
                  {pay.status !== 'paid' && (
                    <button
                      onClick={() => handleRefreshStatus(pay.order_id)}
                      disabled={refreshing === pay.order_id}
                      className="ml-2 p-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
                      title="Refresh status pembayaran"
                    >
                      <RefreshCw size={16} className={refreshing === pay.order_id ? 'animate-spin' : ''} />
                    </button>
                  )}
                </div>
                <div className="text-sm text-gray-700 mt-2">Jumlah: Rp{pay.amount}</div>
                <div className="text-xs text-gray-500">Metode: {pay.payment_method || '-'}</div>
                <div className="text-xs text-gray-500">Tanggal: {pay.created_at ? new Date(pay.created_at).toLocaleString() : '-'}</div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </MainLayout>
  );
};

export default PaymentHistory;
