-- Migration: Add name column to tasting_sessions
-- Run this if you have an existing database

ALTER TABLE tasting_sessions 
ADD COLUMN IF NOT EXISTS name VARCHAR(255);
