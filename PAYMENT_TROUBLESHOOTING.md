# Payment Integration Troubleshooting Guide

## Issue 1: Status Pembayaran Tidak Tampil di Halaman Reservasi
✅ **Sudah diperbaiki** — halaman `YourReservation.jsx` sekarang:
- Fetch payment status untuk setiap order
- Menampilkan badge status (Sudah Bayar / Menunggu Pembayaran / Gagal / Kadaluarsa)
- Tampilkan Transaction ID dari Midtrans

## Issue 2: Status Pembayaran Tetap `pending` Setelah Sukses

### Penyebab:
- **Sandbox Midtrans tidak mengirim notifikasi ke localhost** (harus pakai ngrok)
- **Frontend belum verify status** setelah Snap popup tutup
- **Manual testing butuh trigger notifikasi** dari server

### Solusi untuk Development:

#### Opsi A: Gunakan Script Manual Verification
Setelah Anda selesai pembayaran di Snap, jalankan:
```powershell
cd "d:\freshwash-master-main\freshwash-master-main\freshwash-master-main\freshwash-backend"
node manual-payment-verification.js "FW-20251129-1000-1" paid
```
Ganti `FW-20251129-1000-1` dengan Order ID Anda (tampil di UI atau DevTools console).

#### Opsi B: Setup ngrok untuk Real Webhook
1. Install ngrok:
   ```powershell
   npm install -g ngrok
   ```

2. Jalankan ngrok:
   ```powershell
   ngrok http 3000
   ```
   Output akan seperti: `https://xyz123.ngrok.io`

3. Di Midtrans Dashboard (sandbox):
   - Masuk ke Settings/Configuration
   - Set Notification URL menjadi: `https://xyz123.ngrok.io/api/payments/notification`
   - Save

4. Sekarang Midtrans akan send webhook real ke backend Anda

#### Opsi C: Frontend Auto-Verify (Sudah Diterapkan)
Setelah Snap popup menutup, frontend otomatis verify status ke backend.
Jika pembayaran sukses, status akan berubah menjadi `paid`.

### Testing Checklist:

1. **Backend running?**
   ```powershell
   cd freshwash-backend
   node app.js  # Should show: Server running on http://localhost:3000
   ```

2. **Frontend running?**
   ```powershell
   cd freshwash-frontend
   npm run dev  # Should show: Local: http://localhost:5175
   ```

3. **Buat reservasi baru:**
   - Login ke UI
   - Isi form reservasi
   - Klik "Konfirmasi Reservasi & Bayar"
   - Lihat popup Snap

4. **Gunakan test card Midtrans:**
   - Card Number: `4811 1111 1111 1114`
   - CVV: `123`
   - Exp: `12/25`
   - Nama: `TESTUSER`

5. **Proses pembayaran:**
   - Klik "Bayar" di Snap
   - Pilih metode (Bank Transfer / Credit Card / dll)
   - Selesaikan pembayaran

6. **Verify hasil:**
   - Lihat di `/profile/orders` — status harus `✓ Sudah Bayar`
   - Atau gunakan script: `node manual-payment-verification.js <ORDER_ID>`

### Database Query untuk Debugging:
```sql
-- Lihat semua payment
SELECT id, order_id, status, amount, provider_transaction_id, paid_at 
FROM payments 
ORDER BY created_at DESC 
LIMIT 10;

-- Lihat specific order
SELECT * FROM payments WHERE order_id = 'FW-20251129-1000-1';
```

### Debug Log Console:
- Buka browser DevTools (F12)
- Console tab → lihat pesan `🔄 Membuat transaksi pembayaran...`
- Jika error ada di sini

### Common Issues:

| Problem | Solution |
|---------|----------|
| Snap popup tidak muncul | Pastikan snap.js di-load (index.html) & window.snap ada |
| 400/404 di payment create | Pastikan backend running & endpoint `/api/payments/create` ada |
| Status tetap pending | Gunakan script manual verification atau setup ngrok |
| CORS error | Backend sudah punya `cors()` middleware |

---

**Untuk production**: Setup proper webhook URL di Midtrans Dashboard production account.
