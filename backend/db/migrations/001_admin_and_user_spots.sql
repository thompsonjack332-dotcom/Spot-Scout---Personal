-- Run this ONCE on a database that was created before admin accounts existed
-- (Azure Portal -> your MySQL server -> Connect -> Cloud Shell).
-- New databases get these from schema.sql and do not need it.

USE authdb;

-- 'user' or 'admin'. Promote an account with: npm run make-admin -- <username>
ALTER TABLE users
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';

-- Parking spots shared by users, reviewed by admins
CREATE TABLE IF NOT EXISTS user_spots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  price DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  hours VARCHAR(100) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reviewed_by INT NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  FOREIGN KEY (reviewed_by) REFERENCES users(id)
    ON DELETE SET NULL
);
