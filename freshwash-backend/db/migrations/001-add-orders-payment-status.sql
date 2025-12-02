-- Migration: Add payment_status column to orders
-- Run this SQL in your MySQL database to add a separate payment_status column to orders table.

ALTER TABLE `orders`
  ADD COLUMN `payment_status` ENUM('pending','paid','failed','expired') DEFAULT 'pending' AFTER `status`;

-- Optionally, backfill existing orders based on payments table
-- Update orders.payment_status to the latest payments.status for each order_code
-- Note: Run this if you trust your payments table to reflect actual statuses

-- UPDATE orders o
-- LEFT JOIN (
--    SELECT order_id, status FROM payments ORDER BY created_at DESC
-- ) p ON p.order_id = o.order_code
-- SET o.payment_status = p.status
-- WHERE p.order_id IS NOT NULL;
