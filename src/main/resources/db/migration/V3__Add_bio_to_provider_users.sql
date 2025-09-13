-- Add bio column to provider_users table
ALTER TABLE provider_users ADD COLUMN IF NOT EXISTS bio TEXT;
