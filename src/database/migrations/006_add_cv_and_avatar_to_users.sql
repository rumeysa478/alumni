-- Migration: 006_add_cv_and_avatar_to_users.sql
-- Adds cv_url and avatar_url columns to users table for Cloudinary PDF/Image storage

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS cv_url VARCHAR(500),
  ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500);
