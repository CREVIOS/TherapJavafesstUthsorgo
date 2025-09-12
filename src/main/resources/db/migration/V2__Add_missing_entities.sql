-- Add missing tables for new entities
-- Patient Medications Table
CREATE TABLE IF NOT EXISTS patient_medications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id),
    medication_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    frequency VARCHAR(100) NOT NULL,
    prescribed_by UUID NOT NULL REFERENCES users(id),
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    health_plan_id UUID,
    ai_safety_check JSONB,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_medications_patient_active ON patient_medications(patient_id, is_active);
-- Provider Weekly Schedules Table
CREATE TABLE IF NOT EXISTS provider_weekly_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES users(id),
    day_of_week VARCHAR(20) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_schedule_provider_active ON provider_weekly_schedules(provider_id, is_active);
-- Provider Unavailable Table
CREATE TABLE IF NOT EXISTS provider_unavailable (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES users(id),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_unavailable_provider_date ON provider_unavailable(provider_id, start_time, end_time);
-- Emergency Alerts Table
CREATE TABLE IF NOT EXISTS emergency_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id),
    urgency_level urgency_level NOT NULL,
    alert_type VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    severity_level INTEGER,
    alert_data JSONB,
    is_resolved BOOLEAN NOT NULL DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_emergency_patient_severity ON emergency_alerts(patient_id, severity_level);
CREATE INDEX IF NOT EXISTS idx_emergency_created ON emergency_alerts(created_at);
-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1,
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    channel VARCHAR(50),
    reference_id UUID,
    reference_type VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
-- Ensure columns exist when table already present
ALTER TABLE notifications
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id);
ALTER TABLE notifications
ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read);
-- Update Consultation Records Table (add missing columns with default values)
ALTER TABLE consultation_records
ADD COLUMN IF NOT EXISTS chief_complaint TEXT,
    ADD COLUMN IF NOT EXISTS history_present_illness TEXT,
    ADD COLUMN IF NOT EXISTS physical_examination TEXT,
    ADD COLUMN IF NOT EXISTS assessment TEXT,
    ADD COLUMN IF NOT EXISTS plan TEXT,
    ADD COLUMN IF NOT EXISTS prescription TEXT,
    ADD COLUMN IF NOT EXISTS follow_up_instructions TEXT,
    ADD COLUMN IF NOT EXISTS vital_signs JSONB,
    ADD COLUMN IF NOT EXISTS diagnostic_results JSONB,
    ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
    ADD COLUMN IF NOT EXISTS consultation_notes TEXT;
-- Add consultation_type with default value for existing records
DO $$ BEGIN -- First add the column as nullable
IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'consultation_records'
        AND column_name = 'consultation_type'
) THEN
ALTER TABLE consultation_records
ADD COLUMN consultation_type consultation_type;
-- Set default values for existing records
UPDATE consultation_records
SET consultation_type = 'VIDEO'
WHERE consultation_type IS NULL;
-- Now make it NOT NULL
ALTER TABLE consultation_records
ALTER COLUMN consultation_type
SET NOT NULL;
END IF;
END $$;
-- Add created_at with default value for existing records
DO $$ BEGIN -- First add the column as nullable with default
IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'consultation_records'
        AND column_name = 'created_at'
) THEN
ALTER TABLE consultation_records
ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT now();
-- Set created_at for existing records
UPDATE consultation_records
SET created_at = now()
WHERE created_at IS NULL;
-- Now make it NOT NULL and set default
ALTER TABLE consultation_records
ALTER COLUMN created_at
SET NOT NULL,
    ALTER COLUMN created_at
SET DEFAULT now();
END IF;
END $$;