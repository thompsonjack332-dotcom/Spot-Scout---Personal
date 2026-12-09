-- Creates the authdb database and the users table.
-- Run it once: Azure Portal -> your MySQL server -> Connect -> Cloud Shell (Step 5).

CREATE DATABASE IF NOT EXISTS authdb;
USE authdb;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,   -- bcrypt hash, never the plaintext password
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  name VARCHAR(100),                     -- set on the profile page (PATCH /auth/profile)
  phone VARCHAR(20),                     -- set on the profile page (PATCH /auth/profile)
  role VARCHAR(20) NOT NULL DEFAULT 'user' -- 'user' or 'admin' (set with: npm run make-admin -- <username>)
);


-- =====================================================
-- Parking Spots
-- Stores parking locations displayed on the map.
-- =====================================================

CREATE TABLE IF NOT EXISTS spots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address VARCHAR(255),
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  total_spaces INT DEFAULT 0,
  available_spaces INT DEFAULT 0,
  hourly_rate DECIMAL(8, 2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- User Spots
-- Parking spots shared by users (POST /api/spots).
-- Admins review them at /api/admin/spots: approve real
-- spots, delete fake ones or ones with abusive text.
-- =====================================================

CREATE TABLE IF NOT EXISTS user_spots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  price DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  hours VARCHAR(100) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',  -- 'pending' (hidden, needs an admin) or 'approved'
  flag_reason VARCHAR(500) NULL,                  -- why the automatic checks or user reports flagged it
  reviewed_by INT NULL,                           -- NULL on an approved spot = approved automatically
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  FOREIGN KEY (reviewed_by) REFERENCES users(id)
    ON DELETE SET NULL
);

-- =====================================================
-- Spot Reports
-- Users reporting a shared spot (POST /api/spots/:id/report).
-- Enough reports hide the spot until an admin reviews it.
-- =====================================================

CREATE TABLE IF NOT EXISTS spot_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  spot_id INT NOT NULL,
  user_id INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (spot_id) REFERENCES user_spots(id)
    ON DELETE CASCADE,

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  UNIQUE (spot_id, user_id)   -- one report per user per spot
);

-- =====================================================
-- Saved Spots
-- Stores parking spots bookmarked by users.
-- =====================================================

CREATE TABLE IF NOT EXISTS saved_spots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  spot_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  FOREIGN KEY (spot_id) REFERENCES spots(id)
    ON DELETE CASCADE,

  UNIQUE (user_id, spot_id)
);

-- =====================================================
-- Reports
-- Stores user-submitted parking reports.
-- =====================================================

CREATE TABLE IF NOT EXISTS reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  spot_id INT NOT NULL,
  report_type VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  FOREIGN KEY (spot_id) REFERENCES spots(id)
    ON DELETE CASCADE
);

-- =====================================================
-- Preferences
-- Stores individual user parking preferences.
-- =====================================================

-- Create a table to store each user's parking preferences.
CREATE TABLE IF NOT EXISTS preferences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  preferred_max_rate DECIMAL(8, 2),
  max_walk_time INT NOT NULL DEFAULT 0,
  permit_type VARCHAR(20) NOT NULL DEFAULT 'standard',
  favorite_lot_ids JSON NULL,
  notifications_enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);
-- =====================================================
-- Saved Locations
-- Account-specific bookmarks for official and user spots.
-- =====================================================

CREATE TABLE IF NOT EXISTS saved_locations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  spot_key VARCHAR(191) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY unique_saved_location (user_id, spot_key),

  FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);