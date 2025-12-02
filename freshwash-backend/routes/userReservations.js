const express = require("express");
const router = express.Router();
const db = require("../config/db");
const authMiddleware = require("../middlewares/auth");

router.get("/reservations", authMiddleware, async (req, res) => {
  const userId = req.user.id;
  console.log('[userReservations] ========== FETCH RESERVATIONS ==========');
  console.log('[userReservations] userId:', userId);
  try {
    const query = `SELECT o.order_id AS id, o.order_code, o.plate_number, o.order_date, o.time_order, o.final_price, o.status AS order_status, s.name AS service_name, COALESCE(o.payment_status, p.status) AS payment_status
       FROM orders o
       JOIN services s ON o.service_id = s.service_id
       LEFT JOIN payments p ON p.order_id = o.order_code
       WHERE o.user_id = ? AND o.status != 'dibatalkan' AND (o.status IN ('pending', 'scheduled', 'dalam_antrian', 'sedang_dicuci', 'pencucian_selesai', 'selesai') OR p.status = 'paid' OR o.payment_status = 'paid')
       ORDER BY o.order_date ASC, o.time_order ASC`;
    
    console.log('[userReservations] Executing query...');
    const [rows] = await db.execute(query, [userId]);

    console.log(`[userReservations] ✅ Rows returned: ${rows.length}`);
    rows.forEach((r, i) => {
      console.log(`[userReservations] Row ${i}: order_id=${r.order_id}, order_code=${r.order_code}, status=${r.status}`);
    });
    const formatted = rows.map((row) => {
      const orderDateStr = row.order_date instanceof Date ? row.order_date.toISOString().split("T")[0] : row.order_date;

      const timeOrderStr = typeof row.time_order === "string" ? row.time_order : row.time_order.toString().slice(0, 5);

        return {
        id: row.id,
        plateNumber: row.plate_number,
        date: `${orderDateStr} ${timeOrderStr}`,
        servicePackage: row.service_name,
        final_price: row.final_price,
        status: row.order_status,
        // Use order_code from DB if available to guarantee match with payment.order_id
        orderId: row.order_code || `FW-${orderDateStr.replace(/-/g, "")}-${timeOrderStr.replace(":", "")}-${row.id}`,
        payment_status: row.payment_status || null,
      };
    });

    res.json(formatted);
  } catch (err) {
    console.error("Gagal mengambil data reservasi:", err);
    const payload = { message: "Server error" };
    if (process.env.NODE_ENV !== 'production') payload.error = err.message || String(err);
    res.status(500).json(payload);
  }
});

// DEBUG: Return raw orders rows for the user (only for non-production). Use to inspect DB rows and payment mapping.
router.get('/reservations/debug', authMiddleware, async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ message: 'Not allowed in production' });
  }
  const userId = req.user.id;
  try {
    const [rows] = await db.execute(`
      SELECT o.*, p.status AS payment_row_status, p.provider_transaction_id
      FROM orders o
      LEFT JOIN payments p ON p.order_id = o.order_code
      WHERE o.user_id = ?
      ORDER BY o.order_date DESC, o.time_order DESC
    `, [userId]);
    return res.json(rows);
  } catch (err) {
    console.error('[userReservations/debug] Error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.delete("/reservations/:id", authMiddleware, async (req, res) => {
  const userId = req.user.id;
  const orderId = req.params.id;
  console.log(`[DELETE /reservations/:id] Attempting to cancel reservation. orderId: ${orderId}, userId: ${userId}`);
  
  try {
    const [check] = await db.execute("SELECT * FROM orders WHERE order_id = ? AND user_id = ?", [orderId, userId]);
    console.log(`[DELETE /reservations/:id] Check result:`, check);
    
    if (check.length === 0) {
      console.log(`[DELETE /reservations/:id] ❌ Reservasi tidak ditemukan`);
      return res.status(404).json({ message: "Reservasi tidak ditemukan atau bukan milik Anda." });
    }

    const [result] = await db.execute("UPDATE orders SET status = ? WHERE order_id = ?", ["dibatalkan", orderId]);
    console.log(`[DELETE /reservations/:id] ✅ Update result:`, result);
    console.log(`[DELETE /reservations/:id] Changed rows:`, result.changedRows);
    
    res.json({ message: "Reservasi berhasil dibatalkan." });
  } catch (err) {
    console.error("❌ Gagal membatalkan reservasi:", err);
    res.status(500).json({ message: "Gagal membatalkan reservasi." });
  }
});

router.post("/reservations/:id/review", authMiddleware, async (req, res) => {
  const userId = req.user.id;
  const orderId = req.params.id;
  const { rating, comment } = req.body;

  try {
    const [orderRows] = await db.execute("SELECT service_id FROM orders WHERE order_id = ? AND user_id = ?", [
      orderId,
      userId,
    ]);

    if (orderRows.length === 0) {
      return res.status(404).json({ message: "Reservasi tidak ditemukan." });
    }

    const serviceId = orderRows[0].service_id;

    await db.execute("INSERT INTO reviews (user_id, order_id, service_id, rating, comment) VALUES (?, ?, ?, ?, ?)", [
      userId,
      orderId,
      serviceId,
      rating,
      comment,
    ]);

    res.json({ message: "Review berhasil disimpan." });
  } catch (err) {
    console.error("Gagal menyimpan review:", err);
    res.status(500).json({ message: "Gagal menyimpan review." });
  }
});

module.exports = router;
