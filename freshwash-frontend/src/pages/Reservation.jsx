import React, { useState, useEffect } from "react";
import MainLayout from "../layouts/MainLayout";
import { useNavigate } from "react-router-dom";
import emailjs from "emailjs-com";
import Swal from "sweetalert2";
import axios from "axios";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

const Reservation = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const [selectedSize, setSelectedSize] = useState("");
  const [selectedPrice, setSelectedPrice] = useState(0);

  const [paymentData, setPaymentData] = useState(null);
  const [orderCode, setOrderCode] = useState(null);
  const [paymentError, setPaymentError] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    plateNumber: "",
    date: "",
    time: "",
    serviceId: "",
    carSize: "",
    price: 0,
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const res = await axios.get("http://localhost:3000/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setUser(res.data);
        setFormData((prev) => ({
          ...prev,
          name: res.data.name,
          email: res.data.email,
        }));
      } catch (err) {
        console.error("Gagal mengambil data user:", err);
      }
    };

    const fetchServices = async () => {
      try {
        const res = await axios.get("http://localhost:3000/api/reservations/services");
        setServices(res.data);
      } catch (err) {
        console.error("Gagal mengambil layanan:", err);
      }
    };

    fetchUser();
    fetchServices();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "serviceId") {
      setSelectedSize("");
      setSelectedPrice(0);
      return setFormData((prev) => ({
        ...prev,
        serviceId: value,
        carSize: "",
        price: 0,
      }));
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const now = new Date();
    const currentDate = now.toISOString().split("T")[0];
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    const selectedDate = formData.date;
    const [selectedHour, selectedMinute] = formData.time.split(":").map(Number);

    if (selectedDate < currentDate) {
      await Swal.fire({
        icon: "error",
        title: "Tanggal Tidak Valid",
        text: "Tanggal yang dipilih sudah lewat.",
        confirmButtonColor: "#ef4444",
      });
      return;
    }

    if (selectedDate === currentDate) {
      if (selectedHour < currentHour || (selectedHour === currentHour && selectedMinute < currentMinute)) {
        await Swal.fire({
          icon: "error",
          title: "Waktu Tidak Valid",
          text: "Anda tidak bisa memilih waktu yang sudah terlewat pada hari ini.",
          confirmButtonColor: "#ef4444",
        });
        return;
      }
    }

    if (selectedHour < 8 || selectedHour > 21 || (selectedHour === 21 && selectedMinute > 0)) {
      await Swal.fire({
        icon: "error",
        title: "Waktu Tidak Valid",
        text: "Waktu reservasi hanya diperbolehkan antara 08:00 hingga 21:00!",
        confirmButtonColor: "#ef4444",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:3000/api/reservations",
        {
          name: formData.name,
          plateNumber: formData.plateNumber,
          orderDate: formData.date,
          timeOrder: formData.time,
          serviceId: formData.serviceId,
          carSize: formData.carSize,
          finalPrice: formData.price,
          userEmail: formData.email,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const orderCode = response.data.order_code;
      setOrderCode(orderCode);

      const selectedService = services.find((s) => s.service_id === parseInt(formData.serviceId));

      const emailPayload = {
        order_id: orderCode,
        to_name: formData.name,
        user_email: formData.email,
        plate_number: formData.plateNumber,
        reservation_date: formData.date,
        reservation_time: formData.time,
        service_package: selectedService?.name || "",
        car_size: formData.carSize,
        final_price: formData.price,
      };

      await emailjs.send("service_9u7kwqj", "template_gy6uqus", emailPayload, "n8aK1J1r5ua2E9u5f");

      await Swal.fire({
        icon: "success",
        title: "Reservasi Berhasil!",
        text: `Reservasi dengan Order ID: ${orderCode} telah dikirim ke email ${formData.email}.`,
        confirmButtonColor: "#0ea5e9",
      });

      // Navigate ke halaman Reservasi Anda
      navigate("/profile/orders");

      // Setelah navigate, buat transaksi pembayaran di backend (background process)
      const processPayment = async () => {
        try {
          console.log("🔄 Membuat transaksi pembayaran...");
          const token = localStorage.getItem("token");
          const paymentResp = await fetch("http://localhost:3000/api/payments/create", {
            method: "POST",
            headers: { 
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
              order_id: orderCode,
              gross_amount: formData.price,
              items: [
                {
                  id: formData.serviceId,
                  price: formData.price,
                  quantity: 1,
                  name: selectedService?.name || "Service",
                },
              ],
              user_id: user?.id || null,
              first_name: formData.name,
              callback_url: `${window.location.origin}/profile/orders`
            }),
          });

          const paymentResult = await paymentResp.json();
          console.log("💳 Payment response:", paymentResult);

          if (paymentResult && paymentResult.success && paymentResult.snapToken) {
            setPaymentData(paymentResult);
            setPaymentError(null);
            
            // Tampilkan Snap popup
            console.log("🎫 Menampilkan Midtrans Snap...");
            window.snap.pay(paymentResult.snapToken, {
              onSuccess: function (result) {
                console.log("✅ Payment success", result);
                
                // Tampilkan popup sukses langsung
                Swal.fire({
                  icon: "success",
                  title: "Pembayaran Berhasil!",
                  text: "Terima kasih, pembayaran Anda telah diterima.",
                  confirmButtonColor: "#0ea5e9",
                }).then(() => navigate("/profile/orders"));
                
                // Verifikasi status ke backend di background (tidak perlu menunggu)
                setTimeout(() => {
                  fetch(`http://localhost:3000/api/payments/order/${orderCode}`, {
                    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                  })
                  .then(r => r.json())
                  .then(data => {
                    console.log("✅ Payment status verified:", data);
                  })
                  .catch(err => {
                    console.warn("⚠️ Failed to verify payment status:", err);
                  });
                }, 100);
              },
              onPending: function (result) {
                console.log("⏳ Payment pending", result);
                Swal.fire({
                  icon: "info",
                  title: "Pembayaran Menunggu",
                  text: "Pembayaran Anda sedang diproses.",
                  confirmButtonColor: "#0ea5e9",
                }).then(() => navigate("/profile/orders"));
              },
              onError: function (result) {
                console.error("❌ Payment error", result);
                setPaymentError("Terjadi kesalahan dalam pembayaran. Silakan coba lagi.");
                Swal.fire({
                  icon: "error",
                  title: "Pembayaran Gagal",
                  text: "Terjadi kesalahan dalam pembayaran. Silakan coba lagi.",
                  confirmButtonColor: "#ef4444",
                });
              },
              onClose: function () {
                console.log("❌ Payment popup closed");
                // Verifikasi status pembayaran saat popup ditutup
                fetch(`http://localhost:3000/api/payments/order/${orderCode}`, {
                  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                })
                .then(r => r.json())
                .then(data => {
                  console.log("Payment status after close:", data);
                  if (data.success && data.data.status === 'paid') {
                    Swal.fire({
                      icon: "success",
                      title: "Pembayaran Berhasil!",
                      text: "Pembayaran Anda telah dikonfirmasi.",
                      confirmButtonColor: "#0ea5e9",
                    }).then(() => navigate("/profile/orders"));
                  }
                });
              },
            });
          } else {
            const errorMsg = paymentResult?.error || "Gagal membuat transaksi pembayaran";
            console.warn("⚠️ Payment creation failed:", errorMsg);
            setPaymentError(errorMsg);
            
            Swal.fire({
              icon: "warning",
              title: "Pembayaran Gagal",
              text: errorMsg,
              confirmButtonColor: "#facc15",
            });
          }
        } catch (err) {
          console.error("❌ Error membuat pembayaran:", err);
          setPaymentError(err.message || "Terjadi kesalahan dalam membuat pembayaran");
          
          Swal.fire({
            icon: "error",
            title: "Error",
            text: "Terjadi kesalahan dalam membuat pembayaran.",
            confirmButtonColor: "#ef4444",
          });
        }
      };

      // Jalankan proses pembayaran secara background (non-blocking)
      processPayment();
    } catch (error) {
      console.error("Gagal melakukan reservasi:", error);
      await Swal.fire({
        icon: "warning",
        title: "Reservasi Gagal",
        text: "Terjadi kesalahan saat memproses reservasi.",
        confirmButtonColor: "#facc15",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MainLayout>
      <section className="container mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white p-8 shadow-md rounded-2xl max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-8">Formulir Reservasi</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-gray-700 mb-2">Nama</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full border rounded-lg p-3"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                disabled
                className="w-full border bg-gray-100 rounded-lg p-3"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Plat Nomor Kendaraan</label>
              <input
                type="text"
                name="plateNumber"
                value={formData.plateNumber}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    plateNumber: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="Contoh: B 1234 ABC"
                className="w-full border rounded-lg p-3"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Tanggal Reservasi</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full border rounded-lg p-3"
                required
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Waktu Reservasi</label>
              <input
                type="time"
                name="time"
                value={formData.time}
                onChange={handleChange}
                className="w-full border rounded-lg p-3"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Pilih Paket Layanan</label>
              <select
                name="serviceId"
                value={formData.serviceId}
                onChange={handleChange}
                className="w-full border rounded-lg p-3"
                required>
                <option value="" disabled>
                  --- Pilih Layanan ---
                </option>

                {services.map((service) => (
                  <option key={service.service_id} value={service.service_id}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>

            {formData.serviceId && (
              <div>
                <label className="block text-gray-700 mb-2">Ukuran Mobil</label>
                <select
                  value={selectedSize}
                  onChange={(e) => {
                    const size = e.target.value;

                    const selectedService = services.find((s) => s.service_id === parseInt(formData.serviceId));

                    const sizeData = selectedService.sizes.find((sz) => sz.size === size);

                    setSelectedSize(size);
                    setSelectedPrice(sizeData.price);

                    setFormData((prev) => ({
                      ...prev,
                      carSize: size,
                      price: sizeData.price,
                    }));
                  }}
                  className="w-full border rounded-lg p-3"
                  required>
                  <option value="" disabled>
                    --- Pilih Ukuran Mobil ---
                  </option>

                  {services
                    .find((s) => s.service_id === parseInt(formData.serviceId))
                    ?.sizes?.map((sz, i) => (
                      <option key={i} value={sz.size}>
                        {sz.size} — Rp {Number(sz.price).toLocaleString("id-ID")}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {selectedPrice > 0 && (
              <div>
                <label className="block text-gray-700 mb-2">Harga</label>
                <input
                  type="text"
                  value={"Rp " + Number(selectedPrice).toLocaleString("id-ID")}
                  disabled
                  className="w-full border rounded-lg p-3 bg-gray-100"
                />
              </div>
            )}

            {paymentError && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                <p className="font-semibold">Pembayaran Gagal</p>
                <p>{paymentError}</p>
              </div>
            )}

            {paymentData && (
              <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded">
                <p className="font-semibold">💳 Info Pembayaran</p>
                <p>Order ID: <strong>{orderCode}</strong></p>
                <p>Snap Token: <strong>{paymentData.snapToken?.substring(0, 10)}...</strong></p>
                <p className="text-sm mt-2">Popup pembayaran akan terbuka secara otomatis.</p>
                <p className="text-sm">Silakan ikuti instruksi pembayaran di Midtrans Snap.</p>
              </div>
            )}

            <div className="text-center">
              <button
                type="submit"
                className={`bg-sky-500 hover:bg-sky-600 text-white font-semibold px-8 py-3 rounded-full shadow-md ${
                  isLoading ? "cursor-not-allowed bg-sky-400" : ""
                }`}
                disabled={isLoading}>
                {isLoading ? (
                  <div className="spinner-border animate-spin w-6 h-6 border-4 border-t-4 border-white rounded-full"></div>
                ) : (
                  "Konfirmasi Reservasi & Bayar"
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </section>
    </MainLayout>
  );
};

export default Reservation;
