import React, { useState, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import MainLayout from "../layouts/MainLayout";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion"; 
import PaymentComponent from "../components/PaymentComponent";

const API_BASE_URL = "http://localhost:3000/api";

const YourReservation = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ==============================================
  // FETCH DATA
  // ==============================================
  const fetchReservations = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Token tidak ditemukan. Silakan login terlebih dahulu.");
        setLoading(false);
        return;
      }

      const response = await axios.get(`${API_BASE_URL}/user/reservations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (Array.isArray(response.data)) {
        setReservations(response.data);
        setError(null);
      } else {
        setReservations([]);
        setError(null);
      }
    } catch (err) {
      console.error("Gagal memuat data reservasi:", err);
      let message = "Gagal memuat data reservasi";
      if (err.response) {
        message += `: ${err.response.status} ${JSON.stringify(err.response.data)}`;
      } else if (err.request) {
        message += ": Tidak ada respons dari server (network error).";
      } else {
        message += `: ${err.message}`;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  // ==============================================
  // CANCEL RESERVATION
  // ==============================================
  const handleCancelReservation = async (reservationId) => {
    console.log('🔍 handleCancelReservation called with:', reservationId);
    const result = await Swal.fire({
      title: "Apakah anda yakin?",
      text: "Tindakan ini akan membatalkan reservasi Anda.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, batalkan!",
      cancelButtonText: "Batal",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      console.log(`📤 Sending DELETE request to: ${API_BASE_URL}/user/reservations/${reservationId}`);
      const deleteResp = await axios.delete(`${API_BASE_URL}/user/reservations/${reservationId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      console.log('✅ DELETE response:', deleteResp.data);

      Swal.fire("Berhasil!", "Reservasi Anda telah dibatalkan.", "success");
      // Tunggu sebentar kemudian refresh data
      setTimeout(() => {
        console.log('🔄 Refreshing reservations...');
        fetchReservations();
      }, 500);
    } catch (err) {
      console.error("❌ Gagal membatalkan reservasi:", err);
      Swal.fire("Gagal", "Gagal membatalkan reservasi.", "error");
      setLoading(false);
    }
  };

  // ==============================================
  // HANDLE PAYMENT SUCCESS
  // ==============================================
  const handlePaymentSuccess = () => {
    fetchReservations();
  };

  // ==============================================
  // RENDERING
  // ==============================================
  if (loading) {
    return (
      <MainLayout>
        <motion.div
          className="max-w-xl mx-auto pt-6 px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
          <h2 className="text-2xl font-semibold mb-6">Reservasi Anda</h2>
          <p>Memuat data reservasi...</p>
        </motion.div>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <motion.div
          className="max-w-xl mx-auto pt-6 px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
          <h2 className="text-2xl font-semibold mb-6">Reservasi Anda</h2>
          <p className="text-red-600 whitespace-pre-wrap">{error}</p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => {
                setLoading(true);
                setError(null);
                fetchReservations();
              }}
              className="bg-sky-500 text-white px-4 py-2 rounded"
            >
              Muat Ulang
            </button>

            <button
              onClick={async () => {
                try {
                  const token = localStorage.getItem("token");
                  if (!token) return Swal.fire('Token tidak ditemukan');
                  const resp = await axios.get(`${API_BASE_URL}/user/reservations/debug`, {
                    headers: { Authorization: `Bearer ${token}` },
                  });
                  Swal.fire({
                    title: 'Raw response',
                    html: `<pre style="text-align:left;white-space:pre-wrap">${
                      JSON.stringify(resp.data, null, 2)
                    }</pre>`,
                    width: 800,
                  });
                } catch (e) {
                  console.error('Debug fetch error', e);
                  Swal.fire('Gagal fetch debug', e.message || String(e));
                }
              }}
              className="bg-gray-700 text-white px-4 py-2 rounded"
            >
              Debug: Lihat Raw API
            </button>
          </div>
        </motion.div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <motion.div
        className="max-w-xl mx-auto pt-6 px-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <h2 className="text-2xl font-semibold mb-6">Reservasi Anda</h2>

        {reservations.length === 0 ? (
          <p>Belum ada reservasi mendatang. Yuk reservasi sekarang untuk cuci mobilmu!</p>
        ) : (
          <div className="space-y-4">
            {reservations.map((reservation) => (
              <div key={reservation.id} className="bg-white p-6 shadow-md rounded-lg">
                <div className="flex justify-between items-start mb-4">
                  <div className="space-y-2 flex-1">
                    <p><strong>ID Reservasi:</strong> {reservation.orderId || "N/A"}</p>
                    <p><strong>Plat Kendaraan:</strong> {reservation.plateNumber || "N/A"}</p>
                    <p><strong>Jenis Layanan:</strong> {reservation.servicePackage || "N/A"}</p>
                    <p><strong>Harga Total:</strong> Rp {reservation.final_price ? reservation.final_price.toLocaleString("id-ID") : "0"}</p>
                    <p><strong>Waktu:</strong> {reservation.date ? new Date(reservation.date).toLocaleString() : "N/A"}</p>
                    
                    {/* Status Pengerjaan */}
                    <p>
                      <strong>Status Pengerjaan:</strong>{" "}
                      <span className={`font-semibold ${
                        reservation.status === 'pending' ? 'text-yellow-600' :
                        reservation.status === 'scheduled' ? 'text-blue-600' :
                        reservation.status === 'dalam_antrian' ? 'text-orange-600' :
                        reservation.status === 'sedang_dicuci' ? 'text-purple-600' :
                        reservation.status === 'pencucian_selesai' ? 'text-green-600' :
                        reservation.status === 'selesai' ? 'text-green-700' :
                        'text-gray-600'
                      }`}>
                        {reservation.status === 'pending' ? 'Pending' :
                         reservation.status === 'scheduled' ? 'Terjadwal' :
                         reservation.status === 'dalam_antrian' ? 'Dalam Antrian' :
                         reservation.status === 'sedang_dicuci' ? 'Sedang Dicuci' :
                         reservation.status === 'pencucian_selesai' ? 'Pencucian Selesai' :
                         reservation.status === 'selesai' ? 'Selesai' :
                         reservation.status || 'N/A'}
                      </span>
                    </p>

                    {/* Status Pembayaran */}
                    <p>
                      <strong>Status Pembayaran:</strong>{" "}
                      <span className={`font-semibold ${
                        reservation.payment_status === 'paid' ? 'text-green-600' :
                        reservation.payment_status === 'pending' ? 'text-yellow-600' :
                        'text-gray-600'
                      }`}>
                        {reservation.payment_status === 'paid' ? '✅ Lunas' :
                         reservation.payment_status === 'pending' ? '⏳ Menunggu' :
                         reservation.payment_status || 'N/A'}
                      </span>
                    </p>
                  </div>

                  {reservation.payment_status !== 'paid' && (
                    <button
                      onClick={() => handleCancelReservation(reservation.id)}
                      className="text-red-600 hover:underline cursor-pointer ml-4"
                    >
                      Batalkan
                    </button>
                  )}
                </div>

                {/* Payment Component */}
                {reservation.status !== "completed" && reservation.payment_status !== 'paid' && (
                  <PaymentComponent
                    orderId={reservation.orderId || reservation.id}
                    finalPrice={reservation.final_price}
                    customerName={reservation.userName || "Customer"}
                    onPaymentSuccess={handlePaymentSuccess}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </MainLayout>
  );
};

export default YourReservation;
