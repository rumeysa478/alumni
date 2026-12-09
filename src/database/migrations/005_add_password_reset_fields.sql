-- Migration: 005_add_password_reset_fields.sql
-- Adds reset_password_token and reset_password_expires to users table

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS reset_password_token VARCHAR(255),
  ADD COLUMN IF NOT EXISTS reset_password_expires TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_password_token);
