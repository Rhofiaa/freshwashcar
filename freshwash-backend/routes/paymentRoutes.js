// routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middlewares/auth');
const adminMiddleware = require('../middlewares/admin');

router.post('/create', authMiddleware, paymentController.createSnapToken);
router.post('/notification', require('../controllers/paymentNotification').handleNotification);

// simple health check for payments router
router.get('/health', (req, res) => res.json({ status: 'payments OK' }));

// User endpoints
router.get('/user', authMiddleware, paymentController.getUserPayments);
router.get('/order/:order_id', authMiddleware, paymentController.getPaymentByOrder);
router.post('/verify/:order_id', authMiddleware, paymentController.verifyPaymentStatus);

// Admin endpoint
router.get('/', adminMiddleware, paymentController.getAllPayments);

module.exports = router;