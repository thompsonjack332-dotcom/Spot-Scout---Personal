-- Run this ONCE on a database that already has the user_spots table
-- (i.e. 001_admin_and_user_spots.sql was run). New databases get these
-- from schema.sql and do not need it.
--
-- In Azure Cloud Shell, paste ONE statement at a time and make sure each
-- ends with a semicolon before pressing Enter.

USE authdb;

-- Why the automatic checks or user reports sent a spot to the admin queue
ALTER TABLE user_spots ADD COLUMN flag_reason VARCHAR(500) NULL;

-- Users reporting a shared spot; enough reports hide it until an admin reviews it
CREATE TABLE IF NOT EXISTS spot_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  spot_id INT NOT NULL,
  user_id INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (spot_id) REFERENCES user_spots(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (spot_id, user_id)
);
