-- Creates the authdb database and the users table.
-- Run it once: Azure Portal -> your MySQL server -> Connect -> Cloud Shell (Step 5).

CREATE DATABASE IF NOT EXISTS authdb;
USE authdb;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,   -- bcrypt hash, never the plaintext password
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);