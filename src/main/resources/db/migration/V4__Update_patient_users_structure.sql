-- Update patient_users table structure to match the Java entity

-- First, check if emergency_phone column exists and drop it if it does
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'emergency_phone'
    ) THEN
        ALTER TABLE patient_users DROP COLUMN emergency_phone;
    END IF;
END $$;

-- Add new columns if they don't exist
DO $$
BEGIN
    -- Add medical_history column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'medical_history'
    ) THEN
        ALTER TABLE patient_users ADD COLUMN medical_history TEXT;
    END IF;

    -- Add height column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'height'
    ) THEN
        ALTER TABLE patient_users ADD COLUMN height INTEGER;
    END IF;

    -- Add weight column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'weight'
    ) THEN
        ALTER TABLE patient_users ADD COLUMN weight INTEGER;
    END IF;

    -- Add occupation column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'occupation'
    ) THEN
        ALTER TABLE patient_users ADD COLUMN occupation VARCHAR(255);
    END IF;

    -- Add marital_status column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'marital_status'
    ) THEN
        ALTER TABLE patient_users ADD COLUMN marital_status VARCHAR(50);
    END IF;

    -- Add address column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'patient_users'
        AND column_name = 'address'
    ) THEN
        ALTER TABLE patient_users ADD COLUMN address TEXT;
    END IF;

    -- Update emergency_contact column type if needed
    EXECUTE 'ALTER TABLE patient_users ALTER COLUMN emergency_contact TYPE TEXT';
END $$;

-- Add comment explaining the changes
COMMENT ON TABLE patient_users IS 'Patient user profiles with extended medical information';
