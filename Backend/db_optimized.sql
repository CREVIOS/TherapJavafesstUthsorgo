-- Healthcare Platform Database Schema for Supabase
-- Streamlined and optimized for real-world usage

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Essential enums only
CREATE TYPE user_role AS ENUM ('PATIENT', 'PROVIDER', 'ADMIN');
CREATE TYPE urgency_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'EMERGENCY');
CREATE TYPE gender AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');
CREATE TYPE blood_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE appointment_status AS ENUM ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
CREATE TYPE input_type AS ENUM ('TEXT', 'IMAGE', 'VOICE');
CREATE TYPE notification_type AS ENUM ('APPOINTMENT_REMINDER', 'MEDICATION_REMINDER', 'EMERGENCY_ALERT', 'HEALTH_UPDATE', 'SYSTEM_NOTIFICATION');
CREATE TYPE consultation_type AS ENUM ('VIDEO', 'AUDIO', 'CHAT', 'EMERGENCY');
CREATE TYPE alert_status AS ENUM ('ACTIVE', 'NOTIFIED', 'RESOLVED');

-- ========================================
-- CORE USER MANAGEMENT
-- ========================================

-- Base users table (integrates with Supabase auth)
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, -- Links to Supabase auth system
    email VARCHAR(255) UNIQUE NOT NULL, -- User's email address for login
    name VARCHAR(255) NOT NULL, -- Full display name
    role user_role NOT NULL, -- System role determining permissions
    phone VARCHAR(20), -- Contact phone number
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- Account creation timestamp
    is_active BOOLEAN DEFAULT TRUE, -- Account status flag
    profile_url VARCHAR(255) -- User's profile picture
);

-- Patient profiles
CREATE TABLE patient_users (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- Links to base user record
    date_of_birth DATE, -- Patient's birth date for age calculations
    gender gender, -- Patient's gender identity
    blood_type blood_type, -- Blood type for emergency situations
    height INTEGER, -- Patient's height
    weight INTEGER, -- Patient's weight
    occupation VARCHAR(255), -- Patient's occupation
    marital_status VARCHAR(255), -- Patient's marital status
    address VARCHAR(255), -- Patient's address
    allergies TEXT[], -- Array of known allergies
    emergency_contact JSONB, -- Emergency contact person name, email and phone number
    medical_history JSONB -- Patient's medical history
);

-- Healthcare provider profiles  
CREATE TABLE provider_users (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- Links to base user record
    specialization VARCHAR(255) NOT NULL, -- Medical specialty (e.g., Cardiology, Pediatrics)
    license_number VARCHAR(100) UNIQUE NOT NULL, -- Professional medical license number
    location VARCHAR(255), -- Practice location or clinic address
    experience_years INTEGER, -- Years of medical practice experience
    is_verified BOOLEAN DEFAULT FALSE, -- Professional credentials verification status
    bio TEXT, -- Provider's bio,
    qualification TEXT -- Provider's qualification
);

-- System administrators
CREATE TABLE admin_users (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- Links to base user record
    access_level VARCHAR(50) NOT NULL, -- Admin privilege level (e.g., SUPER_ADMIN, MODERATOR)
    department VARCHAR(100) -- Administrative department (e.g., IT, Medical Affairs)
);

-- ========================================
-- SCHEDULING SYSTEM
-- ========================================

-- Doctor's regular weekly schedule
CREATE TABLE provider_weekly_schedule (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique schedule entry identifier
    provider_id UUID NOT NULL REFERENCES provider_users(user_id) ON DELETE CASCADE, -- Which provider this schedule belongs to
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7), -- Day (1=Monday, 7=Sunday)
    start_time TIME NOT NULL, -- Daily availability start time
    end_time TIME NOT NULL, -- Daily availability end time
    slot_duration_minutes INTEGER DEFAULT 30, -- Length of each appointment slot
    is_active BOOLEAN DEFAULT TRUE, -- Whether this schedule is currently active
    UNIQUE(provider_id, day_of_week, start_time, end_time)
);

-- When doctors are unavailable
CREATE TABLE provider_unavailable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique unavailability record identifier
    provider_id UUID NOT NULL REFERENCES provider_users(user_id) ON DELETE CASCADE, -- Which provider is unavailable
    unavailable_date DATE NOT NULL, -- Date of unavailability
    start_time TIME, -- Unavailable from this time (NULL = all day)
    end_time TIME, -- Unavailable until this time (NULL = all day)
    reason VARCHAR(100) -- Reason for unavailability (vacation, conference, etc.)
);

-- ========================================
-- HEALTH MANAGEMENT
-- ========================================

-- Personalized health plans (simplified)
CREATE TABLE health_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique health plan identifier
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE, -- Which patient this plan belongs to
    plan_name VARCHAR(100) NOT NULL, -- Descriptive name for the health plan
    dietary_plan JSONB, -- Nutritional guidelines and restrictions
    exercise_plan JSONB, -- Physical activity recommendations
    monitoring_schedule JSONB, -- Required health metric monitoring frequency
    created_by UUID REFERENCES provider_users(user_id), -- Provider who created this plan
    is_active BOOLEAN DEFAULT TRUE, -- Whether this plan is currently active
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- Plan creation timestamp
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() -- Last modification timestamp
);

-- Health metrics for real-time monitoring
CREATE TABLE health_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique metric entry identifier
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE, -- Which patient recorded this metric
    metric_type VARCHAR(50) NOT NULL, -- Type of measurement (blood_pressure, heart_rate, weight, etc.)
    value DECIMAL NOT NULL, -- Numeric value of the measurement
    unit VARCHAR(20), -- Unit of measurement (mmHg, bpm, kg, etc.)
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- When measurement was taken
    urgency_level urgency_level DEFAULT 'LOW' -- Alert level based on value ranges
);

-- ========================================
-- AI DIAGNOSTIC SYSTEM
-- ========================================

-- AI-powered diagnostic assessments
CREATE TABLE diagnostic_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique assessment identifier
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE, -- Which patient was assessed
    input_type input_type NOT NULL, -- How symptoms were input (text, image, voice)
    input_data JSONB, -- Original symptom data provided by patient
    ai_diagnosis JSONB, -- AI-generated diagnostic suggestions and probabilities
    confidence_score DECIMAL(5,4), -- AI confidence level (0.0000 to 1.0000)
    urgency_level urgency_level, -- Recommended urgency level for medical attention
    requires_immediate_attention BOOLEAN DEFAULT FALSE, -- Flag for emergency situations
    assessment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- When assessment was performed
    reviewed_by UUID REFERENCES provider_users(user_id) -- Provider who reviewed AI assessment
);

-- ========================================
-- MEDICATION MANAGEMENT
-- ========================================

-- Patient medications (simplified)
CREATE TABLE patient_medications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique medication record identifier
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE, -- Which patient is taking this medication
    medication_name VARCHAR(255) NOT NULL, -- Brand or generic name of medication
    dosage VARCHAR(100) NOT NULL, -- Amount per dose (e.g., "10mg", "2 tablets")
    frequency VARCHAR(100) NOT NULL, -- How often to take (e.g., "twice daily", "as needed")
    prescribed_by UUID NOT NULL REFERENCES provider_users(user_id), -- Prescribing provider
    start_date DATE, -- When patient should start taking medication
    end_date DATE, -- When to stop medication (NULL for ongoing)
    is_active BOOLEAN DEFAULT TRUE, -- Whether patient is currently taking this
    health_plan_id UUID REFERENCES health_plans(id), -- Associated health plan if any
    ai_safety_check JSONB, -- AI-generated drug interaction warnings
    notes TEXT, -- Additional instructions or notes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() -- When prescription was added
);

-- ========================================
-- APPOINTMENTS & TELEMEDICINE
-- ========================================

-- Appointment system (simplified)
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique appointment identifier
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE, -- Which patient has appointment
    provider_id UUID NOT NULL REFERENCES provider_users(user_id) ON DELETE CASCADE, -- Which provider patient is seeing
    appointment_date DATE NOT NULL, -- Date of appointment
    start_time TIME NOT NULL, -- Appointment start time
    duration_minutes INTEGER DEFAULT 30, -- Length of appointment in minutes
    consultation_type consultation_type DEFAULT 'VIDEO', -- How consultation will be conducted
    status appointment_status DEFAULT 'SCHEDULED', -- Current appointment status
    urgency_level urgency_level DEFAULT 'LOW', -- Priority level of appointment
    notes TEXT, -- Additional notes about appointment purpose
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() -- When appointment was booked
);

-- Telemedicine consultation records (simplified)
CREATE TABLE consultation_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique consultation record identifier
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE, -- Which appointment this records
    consultation_start TIMESTAMP WITH TIME ZONE, -- Actual start time of consultation
    consultation_end TIMESTAMP WITH TIME ZONE, -- Actual end time of consultation
    transcript JSONB, -- Conversation transcript or summary
    provider_notes TEXT, -- Provider's notes from consultation
    follow_up_required BOOLEAN DEFAULT FALSE, -- Whether follow-up appointment is needed
    next_appointment_recommended DATE -- Suggested date for next appointment
);

-- ========================================
-- EMERGENCY & NOTIFICATION SYSTEM
-- ========================================

-- Emergency alerts (simplified)
CREATE TABLE emergency_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique alert identifier
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE, -- Which patient triggered alert
    alert_type VARCHAR(50) NOT NULL, -- Type of emergency (vital_signs, fall_detection, etc.)
    severity urgency_level NOT NULL, -- How severe the emergency is
    trigger_data JSONB, -- Data that triggered the alert (sensor readings, etc.)
    status alert_status DEFAULT 'ACTIVE', -- Current status of alert response
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- When alert was triggered
    resolved_at TIMESTAMP WITH TIME ZONE -- When alert was resolved (NULL if still active)
);

-- Unified notification system (simplified)
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Unique notification identifier
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- Who should receive this notification
    message TEXT NOT NULL, -- Notification content/message
    notification_type notification_type, -- Category of notification
    urgency_level urgency_level DEFAULT 'LOW', -- Priority level for delivery
    is_read BOOLEAN DEFAULT FALSE, -- Whether recipient has read notification
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(), -- When notification was sent
    related_alert_id UUID REFERENCES emergency_alerts(id), -- Link to emergency alert if applicable
    related_appointment_id UUID REFERENCES appointments(id) -- Link to appointment if applicable
);

-- ========================================
-- ESSENTIAL INDEXES ONLY
-- ========================================

-- Core user lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role) WHERE is_active = TRUE;

-- Provider lookups (most important)
CREATE INDEX idx_provider_specialization ON provider_users(specialization) WHERE is_verified = TRUE;

-- Scheduling indexes (critical for performance)
CREATE INDEX idx_provider_schedule_active ON provider_weekly_schedule(provider_id, day_of_week) WHERE is_active = TRUE;
CREATE INDEX idx_provider_unavailable_date ON provider_unavailable(provider_id, unavailable_date);

-- Appointment indexes (prevent conflicts)
CREATE UNIQUE INDEX idx_appointments_provider_slot ON appointments(provider_id, appointment_date, start_time) 
WHERE status NOT IN ('CANCELLED', 'NO_SHOW');

CREATE INDEX idx_appointments_patient_recent ON appointments(patient_id, appointment_date DESC, status);

-- Health monitoring (time-series, most recent first)
CREATE INDEX idx_health_metrics_patient_recent ON health_metrics(patient_id, timestamp DESC);

-- AI diagnostics (urgent cases)
CREATE INDEX idx_diagnostic_patient_date ON diagnostic_assessments(patient_id, assessment_date DESC);

-- Active medications (frequently queried)
CREATE INDEX idx_medications_patient_active ON patient_medications(patient_id) WHERE is_active = TRUE;

-- Emergency alerts (unresolved)
CREATE INDEX idx_emergency_active ON emergency_alerts(patient_id, severity, created_at DESC) WHERE status != 'RESOLVED';

-- Unread notifications
CREATE INDEX idx_notifications_unread ON notifications(recipient_id, sent_at DESC) WHERE is_read = FALSE;

-- ========================================
-- ESSENTIAL TRIGGERS & FUNCTIONS
-- ========================================

-- Update timestamp trigger (only for health plans that change frequently)
CREATE OR REPLACE FUNCTION update_updated_at_column() 
RETURNS TRIGGER AS $$
BEGIN 
    NEW.updated_at = NOW(); 
    RETURN NEW; 
END; 
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_health_plans_updated_at 
    BEFORE UPDATE ON health_plans 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Prevent appointment conflicts (essential)
CREATE OR REPLACE FUNCTION prevent_appointment_conflicts()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM appointments 
        WHERE provider_id = NEW.provider_id 
        AND appointment_date = NEW.appointment_date
        AND status NOT IN ('CANCELLED', 'NO_SHOW')
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::UUID)
        AND (
            (NEW.start_time, NEW.start_time + NEW.duration_minutes * INTERVAL '1 minute')
            OVERLAPS
            (start_time, start_time + duration_minutes * INTERVAL '1 minute')
        )
    ) THEN
        RAISE EXCEPTION 'Appointment slot conflicts with existing booking';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_appointment_conflicts
    BEFORE INSERT OR UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION prevent_appointment_conflicts();

-- ========================================
-- ESSENTIAL UTILITY FUNCTIONS
-- ========================================

-- Generate available time slots for a provider on a specific date
CREATE OR REPLACE FUNCTION get_available_slots(
    provider_uuid UUID, 
    target_date DATE
) RETURNS TABLE(
    slot_time TIME,
    slot_end TIME,
    duration_minutes INTEGER
) AS $$
DECLARE
    day_num INTEGER;
    schedule_row RECORD;
    current_slot TIME;
BEGIN
    -- Get day of week (1=Monday, 7=Sunday)
    day_num := EXTRACT(ISODOW FROM target_date);
    
    -- Get provider's schedule for this day
    FOR schedule_row IN 
        SELECT start_time, end_time, slot_duration_minutes
        FROM provider_weekly_schedule 
        WHERE provider_id = provider_uuid 
        AND day_of_week = day_num 
        AND is_active = TRUE
    LOOP
        -- Generate time slots
        current_slot := schedule_row.start_time;
        
        WHILE current_slot + (schedule_row.slot_duration_minutes * INTERVAL '1 minute') <= schedule_row.end_time LOOP
            -- Check if slot is available
            IF NOT EXISTS (
                -- Check unavailable periods
                SELECT 1 FROM provider_unavailable 
                WHERE provider_id = provider_uuid 
                AND unavailable_date = target_date
                AND (
                    (start_time IS NULL) -- All day unavailable
                    OR (
                        current_slot >= COALESCE(start_time, '00:00'::TIME) 
                        AND current_slot < COALESCE(end_time, '23:59'::TIME)
                    )
                )
            ) AND NOT EXISTS (
                -- Check existing appointments
                SELECT 1 FROM appointments 
                WHERE provider_id = provider_uuid 
                AND appointment_date = target_date
                AND status NOT IN ('CANCELLED', 'NO_SHOW')
                AND start_time = current_slot
            ) THEN
                -- Return available slot
                slot_time := current_slot;
                slot_end := current_slot + (schedule_row.slot_duration_minutes * INTERVAL '1 minute');
                duration_minutes := schedule_row.slot_duration_minutes;
                RETURN NEXT;
            END IF;
            
            -- Move to next slot
            current_slot := current_slot + (schedule_row.slot_duration_minutes * INTERVAL '1 minute');
        END LOOP;
    END LOOP;
    
    RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get patient emergency info (simplified)
CREATE OR REPLACE FUNCTION get_patient_emergency_info(patient_uuid UUID)
RETURNS JSONB AS $$
DECLARE
    emergency_info JSONB;
BEGIN
    SELECT jsonb_build_object(
        'name', u.name,
        'phone', u.phone,
        'emergency_contact', pu.emergency_contact,
        'emergency_phone', pu.emergency_phone,
        'blood_type', pu.blood_type,
        'allergies', pu.allergies,
        'active_medications', (
            SELECT COALESCE(jsonb_agg(
                jsonb_build_object(
                    'name', medication_name, 
                    'dosage', dosage
                )
            ), '[]'::jsonb)
            FROM patient_medications 
            WHERE patient_id = patient_uuid AND is_active = true
        )
    ) INTO emergency_info
    FROM users u
    JOIN patient_users pu ON u.id = pu.user_id
    WHERE u.id = patient_uuid;
    
    RETURN emergency_info;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;