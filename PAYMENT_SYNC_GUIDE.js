/**
 * SOLUSI LENGKAP: Payment Status Sync dari Midtrans
 * 
 * MASALAH: Pembayaran sukses di Midtrans tapi status UI tetap "pending"
 * 
 * PENYEBAB:
 * 1. Localhost tidak bisa menerima webhook dari Midtrans (internet limitation)
 * 2. Jadi database status tidak terupdate otomatis
 * 
 * SOLUSI DITERAPKAN:
 * 1. ✅ Backend: Endpoint GET /api/payments/order/:order_id sekarang query Midtrans API
 * 2. ✅ Backend: Jika Midtrans menunjukkan "settlement", auto-update DB ke "paid"
 * 3. ✅ Frontend: YourReservation.jsx auto-refresh status setiap 5 detik
 * 4. ✅ Frontend: Ada tombol "↻ Refresh" untuk manual refresh
 * 
 * CARA KERJA:
 * 
 * User melakukan pembayaran:
 * ┌─────────────────────────────────────────┐
 * │ 1. Click "Konfirmasi & Bayar"          │
 * │    ↓                                    │
 * │ 2. Snap popup terbuka                  │
 * │    ↓                                    │
 * │ 3. User bayar (misal: QRIS)            │
 * │    ↓                                    │
 * │ 4. Snap popup close                    │
 * │    ↓                                    │
 * │ 5. Frontend redirect ke /profile/orders│
 * └─────────────────────────────────────────┘
 * 
 * Di halaman /profile/orders:
 * ┌─────────────────────────────────────────────┐
 * │ Frontend (YourReservation.jsx)              │
 * │ ├─ Fetch reservations: GET /api/user/reservations
 * │ ├─ For each reservation:                    │
 * │ │  └─ Fetch payment status:                 │
 * │ │     GET /api/payments/order/:order_id    │
 * │ │                                           │
 * │ │     ↓↓↓ Auto-repeat setiap 5 detik ↓↓↓   │
 * │ │                                           │
 * │ └─ Backend sync:                            │
 * │    GET /api/payments/order/:order_id       │
 * │    ├─ Query database: status = ?            │
 * │    ├─ Jika pending:                         │
 * │    │  └─ Query Midtrans API                 │
 * │    │     GET /v2/{order_id}/status          │
 * │    │     ├─ Jika transaction_status = settlement
 * │    │     │  └─ UPDATE database: status = paid
 * │    │     │     ↓                             │
 * │    │     │  Return: status = "paid" ← ✅   │
 * │    │     │                                  │
 * │    │     └─ Jika masih pending              │
 * │    │        └─ Return: status = "pending"   │
 * │    │                                        │
 * │    └─ Jika sudah paid di DB:                │
 * │       └─ Return: status = "paid"            │
 * │                                             │
 * │ ↓ Frontend menerima response:              │
 * │ UI Update: "⏳ Pending" → "✓ Sudah Bayar" │
 * └─────────────────────────────────────────────┘
 * 
 * TESTING LANGKAH DEMI LANGKAH:
 * 
 * STEP 1: Start Backend
 * ─────────────────────
 * cd freshwash-backend
 * npm start
 * 
 * Tunggu sampai tampil: "Server running on http://localhost:3000"
 * 
 * 
 * STEP 2: Start Frontend
 * ─────────────────────
 * cd freshwash-frontend
 * npm run dev
 * 
 * Tunggu sampai tampil: "VITE ... ready in XXX ms"
 * 
 * 
 * STEP 3: Buka aplikasi di browser
 * ─────────────────────────────────
 * http://localhost:5173/
 * 
 * 
 * STEP 4: Login
 * ────────────
 * Email: (gunakan akun yang terdaftar)
 * Password: (password akun)
 * 
 * 
 * STEP 5: Buat reservasi
 * ──────────────────────
 * 1. Ke halaman "Layanan"
 * 2. Pilih service dan ukuran
 * 3. Klik "Reservasi"
 * 4. Isi tanggal & waktu
 * 5. Klik "Konfirmasi Reservasi & Bayar"
 * 
 * 
 * STEP 6: Proses pembayaran
 * ─────────────────────────
 * 1. Snap popup terbuka
 * 2. Pilih metode pembayaran (misal: QRIS)
 * 3. Scan QRIS atau bayar sesuai instruksi
 * 4. Tunggu konfirmasi pembayaran
 * 5. Popup akan close otomatis
 * 
 * 
 * STEP 7: Verifikasi status
 * ──────────────────────────
 * Frontend akan otomatis:
 * ✓ Redirect ke /profile/orders
 * ✓ Fetch payment status
 * ✓ Tunggu 5 detik...
 * ✓ Status seharusnya berubah menjadi "✓ Sudah Bayar"
 * 
 * Kalau masih pending:
 * - Klik tombol "↻ Refresh" untuk refresh manual
 * - Atau buka DevTools (F12) → Console
 * - Lihat error apa yang muncul
 * 
 * 
 * SETUP NGROK (Optional - untuk webhook real):
 * ──────────────────────────────────────────────
 * Kalau mau webhook notifikasi dari Midtrans benar-benar sampai:
 * 
 * 1. Download ngrok: https://ngrok.com/download
 * 2. Login/signup di https://ngrok.com
 * 3. Copy auth token dari dashboard
 * 4. Run: ngrok authtoken YOUR_TOKEN
 * 5. Run: ngrok http 3000
 * 6. Copy URL dari ngrok (misal: https://xxxx-yyyy-zzzz.ngrok.io)
 * 7. Pergi ke: https://dashboard.sandbox.midtrans.com/settings/vtweb
 * 8. Isi "URL notifikasi pembayaran":
 *    https://xxxx-yyyy-zzzz.ngrok.io/api/payments/notification
 * 9. Simpan
 * 
 * Sekarang webhook Midtrans akan sampai!
 * 
 * 
 * TROUBLESHOOTING:
 * ────────────────
 * 
 * Q: Status masih pending setelah klik refresh?
 * A: 1. Cek di DevTools (F12) console untuk error
 *    2. Cek backend logs - jalankan: npm start
 *       Harusnya ada logs: "[getPaymentByOrder] Called for order_id: xxx"
 *    3. Verifikasi di Midtrans:
 *       - Buka: https://dashboard.sandbox.midtrans.com/
 *       - Cari order_id kamu di "Transactions"
 *       - Lihat status disana (harusnya "Settlement")
 * 
 * Q: Logs tidak muncul di backend?
 * A: Backend tidak reload kode terbaru
 *    1. Stop backend (Ctrl+C)
 *    2. Hapus node_modules/: rm -r node_modules
 *    3. Reinstall: npm install
 *    4. Start: npm start
 * 
 * Q: Bagaimana kalau payment gagal di Midtrans?
 * A: Status akan otomatis terupdate ke "failed"
 *    - Frontend akan show badge merah: "❌ Pembayaran Gagal"
 *    - User bisa klik reservasi lagi dan retry
 * 
 * Q: Berapa lama timeout payment?
 * A: Di Midtrans sandbox: 15 menit setelah snap dibuka
 *    Setelah itu: status otomatis "expire" → "expired"
 * 
 */

// === KODE YANG SUDAH DIUPDATE ===

// Backend: freshwash-backend/controllers/paymentController.js
// Fungsi: getPaymentByOrder()
// 
// Logic:
// 1. Terima request: GET /api/payments/order/:order_id
// 2. Query database: SELECT * FROM payments WHERE order_id = ?
// 3. Jika status = "pending":
//    a. Query Midtrans: GET /v2/{order_id}/status
//    b. Jika transaction_status = "settlement" atau "capture":
//       - UPDATE payments: status = "paid", paid_at = now()
//       - Return updated payment (status = "paid")
//    c. Jika masih pending:
//       - Return payment (status = "pending")
// 4. Jika sudah paid/failed di DB:
//    - Return langsung tanpa query Midtrans


// Frontend: freshwash-frontend/src/pages/YourReservation.jsx
// Logic:
// 1. Saat component mount:
//    - Fetch reservations: GET /api/user/reservations
//    - For each reservation: GET /api/payments/order/:order_id
// 2. Setup auto-refresh interval: 5 detik
//    - Re-fetch payment status untuk semua order
// 3. Setiap response dari backend:
//    - Update local state dengan payment data terbaru
//    - UI otomatis render status terbaru
// 4. User bisa klik tombol "↻ Refresh" untuk refresh manual

console.log('✅ Payment sync integration ready!');
console.log('   - Backend: Midtrans API sync enabled');
console.log('   - Frontend: Auto-refresh every 5 seconds');
console.log('');
console.log('Next steps:');
console.log('   1. Make a reservation');
console.log('   2. Complete payment in Snap');
console.log('   3. Verify status updates automatically');
