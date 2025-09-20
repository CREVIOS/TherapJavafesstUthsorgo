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
    -- Notification and messaging fields
    fcm_token TEXT, -- Latest FCM device token for push notifications
    push_notifications_enabled BOOLEAN DEFAULT TRUE,
    email_notifications_enabled BOOLEAN DEFAULT TRUE
);

-- Patient profiles
CREATE TABLE patient_users (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- Links to base user record
    date_of_birth DATE, -- Patient's birth date for age calculations
    gender gender, -- Patient's gender identity
    blood_type blood_type, -- Blood type for emergency situations
    allergies TEXT[], -- Array of known allergies
    emergency_contact VARCHAR(255), -- Emergency contact person name
    emergency_phone VARCHAR(20) -- Emergency contact phone number
);

-- Healthcare provider profiles  
CREATE TABLE provider_users (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- Links to base user record
    specialization VARCHAR(255) NOT NULL, -- Medical specialty (e.g., Cardiology, Pediatrics)
    license_number VARCHAR(100) UNIQUE NOT NULL, -- Professional medical license number
    location VARCHAR(255), -- Practice location or clinic address
    experience_years INTEGER, -- Years of medical practice experience
    is_verified BOOLEAN DEFAULT FALSE -- Professional credentials verification status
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
-- Indexes for users table
-- ========================================
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role) WHERE (is_active = TRUE);
CREATE INDEX IF NOT EXISTS idx_users_fcm_token ON users (fcm_token) WHERE (fcm_token IS NOT NULL);
CREATE INDEX IF NOT EXISTS idx_users_notifications_enabled ON users (id) WHERE ((push_notifications_enabled = TRUE) OR (email_notifications_enabled = TRUE));

-- ==== Requested DDL additions ====

CREATE TABLE IF NOT EXISTS public.consultation_records (
  id uuid not null default uuid_generate_v4 (),
  appointment_id uuid not null,
  consultation_start timestamp with time zone null,
  consultation_end timestamp with time zone null,
  transcript jsonb null,
  provider_notes text null,
  follow_up_required boolean null default false,
  next_appointment_recommended date null,
  assessment text null,
  chief_complaint text null,
  consultation_notes text null,
  diagnostic_results jsonb null,
  duration_minutes integer null,
  follow_up_instructions text null,
  history_present_illness text null,
  physical_examination text null,
  plan text null,
  prescription text null,
  vital_signs jsonb null,
  created_at timestamp with time zone not null default now(),
  patient_id uuid not null,
  provider_id uuid not null,
  previous_consultation_id uuid null,
  is_follow_up boolean null default false,
  constraint consultation_records_pkey primary key (id),
  constraint consultation_records_appointment_id_fkey foreign KEY (appointment_id) references appointments (id) on delete CASCADE,
  constraint consultation_records_patient_id_fkey foreign KEY (patient_id) references patient_users (user_id) on delete CASCADE,
  constraint consultation_records_previous_consultation_id_fkey foreign KEY (previous_consultation_id) references consultation_records (id),
  constraint consultation_records_provider_id_fkey foreign KEY (provider_id) references provider_users (user_id) on delete CASCADE,
  constraint chk_follow_up_requires_previous check (((is_follow_up is false) or (previous_consultation_id is not null)))
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_consultation_appointment ON public.consultation_records USING btree (appointment_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_consultation_patient ON public.consultation_records USING btree (patient_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_consultation_provider ON public.consultation_records USING btree (provider_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_consultations_patient_provider_recent ON public.consultation_records USING btree (patient_id, provider_id, consultation_start desc) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_consultations_followup_chain ON public.consultation_records USING btree (previous_consultation_id) TABLESPACE pg_default;

-- Extend appointments table per request (ensure columns exist)
ALTER TABLE IF EXISTS public.appointments
  ADD COLUMN IF NOT EXISTS video_room text null,
  ADD COLUMN IF NOT EXISTS end_time time without time zone null,
  ADD COLUMN IF NOT EXISTS reminder_sent boolean null default false,
  ADD COLUMN IF NOT EXISTS related_consultation_id uuid null;

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_provider_slot ON public.appointments USING btree (provider_id, appointment_date, start_time) TABLESPACE pg_default
WHERE (status <> ALL (ARRAY['CANCELLED'::appointment_status,'NO_SHOW'::appointment_status]));

CREATE INDEX IF NOT EXISTS idx_appointments_patient_recent ON public.appointments USING btree (patient_id, appointment_date desc, status) TABLESPACE pg_default;
