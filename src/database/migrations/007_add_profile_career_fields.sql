-- Migration: 007_add_profile_career_fields.sql
-- Adds structured career fields (bio, skills, educations, experiences) to users table

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS skills TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS educations JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS experiences JSONB DEFAULT '[]'::jsonb;
