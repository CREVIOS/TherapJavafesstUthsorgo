-- Updated Healthcare Platform Schema (based on attached ER diagram)
-- For Supabase / PostgreSQL

-- -----------------------------
-- Enable extensions
-- -----------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";  -- enables uuid_generate_v4() for default UUID values

-- -----------------------------
-- ENUMS / TYPES
-- -----------------------------
CREATE TYPE user_role AS ENUM ('PATIENT', 'PROVIDER', 'ADMIN');                       -- role for all users
CREATE TYPE urgency_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'EMERGENCY'); -- urgency flag for alerts/metrics
CREATE TYPE gender AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');          -- patient gender
CREATE TYPE blood_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');    -- blood group
CREATE TYPE appointment_status AS ENUM (
    'SCHEDULED','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW'
); -- appointment lifecycle
CREATE TYPE input_type AS ENUM ('TEXT', 'IMAGE', 'VOICE');                            -- diagnostic input medium
CREATE TYPE notification_type AS ENUM (
    'APPOINTMENT_REMINDER','MEDICATION_REMINDER','EMERGENCY_ALERT',
    'HEALTH_UPDATE','SYSTEM_NOTIFICATION'
); -- notification categories
CREATE TYPE consultation_type AS ENUM ('VIDEO','AUDIO','CHAT','EMERGENCY');           -- telemedicine type
CREATE TYPE alert_status AS ENUM ('ACTIVE','NOTIFIED','RESOLVED');                    -- emergency alert workflow

-- Keep only essential states and kinds
CREATE TYPE test_status AS ENUM ('ORDERED','COMPLETED','CANCELLED');
CREATE TYPE result_status AS ENUM ('PRELIMINARY','FINAL');
CREATE TYPE report_type AS ENUM ('LAB','DOCUMENT');

-- -----------------------------
-- Flyway history (diagram shows this meta table)
-- -----------------------------
CREATE TABLE IF NOT EXISTS flyway_schema_history (
    installed_rank INTEGER,                     -- sequential rank of migration
    version VARCHAR,                            -- migration version
    description VARCHAR,                        -- migration description
    type VARCHAR,                               -- type of migration (sql/java)
    script VARCHAR,                             -- script name
    checksum INTEGER,                           -- checksum for integrity
    installed_by VARCHAR,                       -- user who installed
    installed_on TIMESTAMP WITH TIME ZONE,      -- install timestamp
    execution_time INTEGER,                     -- time (ms)
    success BOOLEAN                             -- success flag
);

-- -----------------------------
-- CORE USER MANAGEMENT
-- -----------------------------
CREATE TABLE users (                                     -- base user table, integrates with Supabase auth
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, -- same ID as auth.users
    email VARCHAR(255) UNIQUE NOT NULL,                  -- login email
    name VARCHAR(255) NOT NULL,                          -- full name
    role user_role NOT NULL,                             -- PATIENT/PROVIDER/ADMIN
    phone VARCHAR(20),                                   -- optional phone
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),   -- creation time
    is_active BOOLEAN DEFAULT TRUE,                      -- active status
    profile_url VARCHAR(255),                            -- profile picture url
    fcm_token TEXT,                                      -- push token for mobile -- newly added
    push_notifications_enabled BOOLEAN DEFAULT TRUE,     -- allow push -- newly added
    email_notifications_enabled BOOLEAN DEFAULT TRUE,    -- allow email -- newly added
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()    -- last update
);

CREATE TABLE admin_users (                               -- extra data for admins
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- FK to users
    access_level VARCHAR(50) NOT NULL,                   -- e.g. super, limited
    department VARCHAR(100),                             -- dept if any
    permissions JSONB                                    -- arbitrary rights
);

CREATE TABLE patient_users (                             -- patient profile
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, -- same ID as users
    date_of_birth DATE,                                  -- dob
    gender gender,                                       -- gender enum
    blood_type blood_type,                               -- blood group
    height INTEGER,                                      -- height (cm)
    weight INTEGER,                                      -- weight (kg)
    occupation VARCHAR(255),                             -- job
    marital_status VARCHAR(255),                         -- status
    address VARCHAR(255),                                -- home address
    allergies TEXT[],                                    -- list of allergies
    emergency_contact JSONB,                             -- emergency contact info -- newly added
    emergency_phone VARCHAR(50),                         -- alt phone -- newly added
    medical_history JSONB,                               -- past history
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),   -- when created
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()    -- when updated
);

CREATE TABLE provider_users (                            -- provider profile
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    specialization VARCHAR(255) NOT NULL,                -- e.g., cardiology
    license_number VARCHAR(100) UNIQUE NOT NULL,         -- license id
    location VARCHAR(255),                               -- clinic/hospital
    experience_years INTEGER,                            -- yrs of exp
    is_verified BOOLEAN DEFAULT FALSE,                   -- if license verified
    availability JSONB,                                  -- availability schedule -- newly added
    qualifications TEXT,                                 -- qualifications
    bio TEXT,                                            -- about doctor
    is_active BOOLEAN DEFAULT TRUE                       -- currently active
);


-- -----------------------------
-- SCHEDULING SYSTEM
-- -----------------------------
CREATE TABLE provider_weekly_schedule (                 -- recurring weekly slots for a provider
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),     -- unique row id
    provider_id UUID NOT NULL REFERENCES provider_users(user_id) ON DELETE CASCADE, -- FK to provider
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7), -- 1=Mon ... 7=Sun
    start_time TIME NOT NULL,                           -- slot start
    end_time TIME NOT NULL,                             -- slot end
    slot_duration_minutes INTEGER DEFAULT 30,           -- step size
    is_active BOOLEAN DEFAULT TRUE,                     -- is this slot active
    UNIQUE(provider_id, day_of_week, start_time, end_time) -- avoid duplicates
);

CREATE TABLE provider_unavailable (                     -- one-off unavailability
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES provider_users(user_id) ON DELETE CASCADE,
    unavailable_date DATE NOT NULL,                     -- date blocked
    start_time TIME,                                    -- NULL = full day
    end_time TIME,                                      -- NULL = full day
    reason VARCHAR(255)                                 -- optional reason
);

-- -----------------------------
-- HEALTH MANAGEMENT
-- -----------------------------
CREATE TABLE health_plans (                             -- diet/exercise plan for a patient
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    plan_name VARCHAR(150) NOT NULL,                    -- plan label
    dietary_plan JSONB,                                 -- diet details
    exercise_plan JSONB,                                -- exercise details
    monitoring_schedule JSONB,                          -- schedule for vitals
    created_by UUID REFERENCES provider_users(user_id), -- who created
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE health_metrics (                           -- records of vitals
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    metric_type VARCHAR(100) NOT NULL,                  -- e.g., BP, glucose
    value NUMERIC NOT NULL,                             -- measurement
    unit VARCHAR(20),                                   -- unit (mmHg, mg/dL)
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),   -- taken at
    urgency_level urgency_level DEFAULT 'LOW'           -- flagged urgency
);

-- -----------------------------
-- DIAGNOSTIC / AI SYSTEM
-- -----------------------------
CREATE TABLE diagnostic_assessments (                   -- AI diagnostic results
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    input_type input_type NOT NULL,                     -- TEXT / IMAGE / VOICE
    input_data JSONB,                                   -- raw input data
    ai_diagnosis JSONB,                                 -- AI output
    confidence_score DECIMAL(5,4),                      -- 0–1.0000
    urgency_level urgency_level,                        -- flagged urgency
    requires_immediate_attention BOOLEAN DEFAULT FALSE, -- highlight for staff -- newly added
    assessment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_by UUID REFERENCES provider_users(user_id) -- optional reviewer
);

-- -----------------------------
-- MEDICATION MANAGEMENT
-- -----------------------------
CREATE TABLE patient_medications (                      -- medications for a patient
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    medication_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    frequency VARCHAR(100),
    prescribed_by UUID REFERENCES provider_users(user_id),
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    health_plan_id UUID REFERENCES health_plans(id),    -- link to plan
    ai_safety_check JSONB,                              -- AI drug-safety output -- newly added
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Reminder details (from diagram)
    morning_time TIME,                                  -- optional morning dose -- newly added
    afternoon_time TIME,                                -- afternoon dose -- newly added
    night_time TIME,                                    -- night dose -- newly added
    time_of_day VARCHAR(50),                            -- free-form e.g., "before meals"
    frequency_per_day INTEGER,                          -- number of doses/day
    reminder_enabled BOOLEAN DEFAULT FALSE,             -- enable reminders
    consultation_id UUID REFERENCES consultation_records(id) -- tie to consult -- newly added
);

CREATE TABLE medication_reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    medication_id UUID NOT NULL REFERENCES patient_medications(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    scheduled_time TIME,                                -- time to remind
    time_of_day VARCHAR(50),                            -- e.g., morning
    reminder_active BOOLEAN DEFAULT TRUE,               -- is active
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    medication_active BOOLEAN DEFAULT TRUE,
    days_of_week INTEGER[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6,7] CHECK (
        array_length(days_of_week, 1) > 0
    ) -- Array: [1,2,3,4,5,6,7]=daily, [1,3,5]=Mon/Wed/Fri, etc. Must be 1-7.
);


CREATE TABLE medication_taken_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reminder_id UUID NOT NULL REFERENCES medication_reminders(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    
    taken_date DATE NOT NULL,           -- which day
    taken_time TIME,                    -- what time (if taken)
    was_taken BOOLEAN NOT NULL,         -- true = taken, false = missed
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(reminder_id, taken_date)     -- one record per reminder per day
);

-- -----------------------------
-- APPOINTMENTS & TELEMEDICINE
-- -----------------------------
CREATE TABLE appointments (                             -- bookings
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES provider_users(user_id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,                     -- date
    start_time TIME NOT NULL,                           -- start
    duration_minutes INTEGER DEFAULT 30,                -- planned duration
    end_time TIME,                                      -- explicit end -- newly added
    consultation_type consultation_type DEFAULT 'VIDEO',
    status appointment_status DEFAULT 'SCHEDULED',
    urgency_level urgency_level DEFAULT 'LOW',
    notes TEXT,
    video_room TEXT,                                    -- room link
    reminder_sent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_appointments_provider_slot
    ON appointments(provider_id, appointment_date, start_time)
    WHERE status NOT IN ('CANCELLED','NO_SHOW');        -- avoid double booking

CREATE TABLE consultation_records (                     -- full consultation notes
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    consultation_start TIMESTAMP WITH TIME ZONE,
    consultation_end TIMESTAMP WITH TIME ZONE,
    transcript JSONB,                                   -- speech->text
    provider_notes TEXT,
    follow_up_required BOOLEAN DEFAULT FALSE,
    next_appointment_recommended DATE,
    assessment TEXT,
    chief_complaint TEXT,
    consultation_notes TEXT,
    diagnostic_results JSONB,
    duration_minutes INTEGER,
    follow_up_instructions TEXT,
    history_present_illness TEXT,
    physical_examination TEXT,
    plan TEXT,
    prescription TEXT,
    vital_signs JSONB,                                  -- HR/BP etc -- newly added
    consultation_type consultation_type,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    patient_id UUID REFERENCES patient_users(user_id),
    provider_id UUID REFERENCES provider_users(user_id)
);

-- -----------------------------
-- LAB TESTS & REPORTS (Simplified)
-- -----------------------------
-- Test Categories Table
CREATE TABLE test_categories (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name character varying(100) NOT NULL,
  test_code character varying(50) NULL,
  sample_type character varying(50) NULL,
  description text NULL,
  is_active boolean NULL DEFAULT true,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT test_categories_pkey PRIMARY KEY (id),
  CONSTRAINT test_categories_name_key UNIQUE (name)
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_test_categories_active 
ON public.test_categories USING btree (name) TABLESPACE pg_default
WHERE (is_active = true);

CREATE TRIGGER update_test_categories_updated_at BEFORE UPDATE
ON test_categories FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Patient Tests Table
CREATE TABLE patient_tests (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  patient_id uuid NOT NULL,
  provider_id uuid NULL,
  appointment_id uuid NULL,
  consultation_id uuid NULL,
  test_category_id uuid NULL,
  result_summary text NULL,
  abnormal_flags jsonb NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT patient_tests_pkey PRIMARY KEY (id),
  CONSTRAINT patient_tests_test_category_id_fkey FOREIGN KEY (test_category_id) 
    REFERENCES test_categories (id) ON DELETE SET NULL
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_patient_tests_by_patient 
ON public.patient_tests USING btree (patient_id, created_at DESC) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_patient_tests_by_consultation 
ON public.patient_tests USING btree (consultation_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_patient_tests_by_category 
ON public.patient_tests USING btree (test_category_id) TABLESPACE pg_default;

CREATE TRIGGER update_patient_tests_updated_at BEFORE UPDATE
ON patient_tests FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Patient Reports Table
CREATE TABLE patient_reports (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  patient_id uuid NOT NULL,
  uploaded_by uuid NULL,
  related_test_id uuid NULL,
  related_consultation_id uuid NULL,
  report_type public.report_type NULL DEFAULT 'DOCUMENT'::report_type,
  title character varying(255) NULL,
  file_url text NOT NULL,
  file_name character varying(255) NULL,
  file_type character varying(100) NULL,
  file_size_bytes bigint NULL,
  checksum_sha256 character(64) NULL,
  tags text[] NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT patient_reports_pkey PRIMARY KEY (id),
  CONSTRAINT patient_reports_related_test_id_fkey FOREIGN KEY (related_test_id) 
    REFERENCES patient_tests (id) ON DELETE SET NULL,
  CONSTRAINT patient_reports_file_size_bytes_check CHECK ((file_size_bytes >= 0))
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_patient_reports_by_patient 
ON public.patient_reports USING btree (patient_id, created_at DESC, report_type) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_patient_reports_by_test 
ON public.patient_reports USING btree (related_test_id) TABLESPACE pg_default;

CREATE TRIGGER update_patient_reports_updated_at BEFORE UPDATE
ON patient_reports FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Create the report_type enum if it doesn't exist
DO $$ BEGIN
    CREATE TYPE public.report_type AS ENUM ('DOCUMENT', 'LAB_RESULT', 'IMAGING', 'PRESCRIPTION');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- -----------------------------
-- EMERGENCY & NOTIFICATIONS
-- -----------------------------
CREATE TABLE emergency_alerts (                         -- SOS alerts
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patient_users(user_id) ON DELETE CASCADE,
    alert_type VARCHAR(100) NOT NULL,                   -- fall, seizure...
    severity urgency_level NOT NULL,                    -- urgency enum
    trigger_data JSONB,                                 -- raw trigger info
    status alert_status DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES provider_users(user_id),
    alert_data JSONB,
    severity_level INTEGER                              -- numeric scale -- newly added
);

CREATE TABLE notifications (                            -- messages to users
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    notification_type notification_type,
    urgency_level urgency_level DEFAULT 'LOW',
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    delivered_at TIMESTAMP WITH TIME ZONE,
    related_alert_id UUID REFERENCES emergency_alerts(id),
    related_appointment_id UUID REFERENCES appointments(id),
    channel VARCHAR(100),                               -- SMS/email/push -- newly added
    metadata JSONB,                                     -- extra data -- newly added
    read_at TIMESTAMP WITH TIME ZONE,
    reference_id UUID,
    reference_type VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE notifications_delivery_log (               -- audit of delivery
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    notification_id UUID REFERENCES notifications(id),
    type VARCHAR(100),                                  -- push, sms...
    title VARCHAR(255),
    message TEXT,
    delivery_method VARCHAR(100),
    delivery_status VARCHAR(100),
    provider_response JSONB,
    reference_id UUID,
    reference_type VARCHAR(100),
    retry_count INTEGER DEFAULT 0,
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    failed_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------
-- INDEXES
-- -----------------------------

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role) WHERE is_active = TRUE;
CREATE INDEX idx_provider_specialization
    ON provider_users(specialization) WHERE is_verified = TRUE;
CREATE INDEX idx_provider_schedule_active
    ON provider_weekly_schedule(provider_id, day_of_week)
    WHERE is_active = TRUE;
CREATE INDEX idx_provider_unavailable_date
    ON provider_unavailable(provider_id, unavailable_date);
CREATE INDEX idx_appointments_patient_recent
    ON appointments(patient_id, appointment_date DESC, status);
CREATE INDEX idx_health_metrics_patient_recent
    ON health_metrics(patient_id, timestamp DESC);
CREATE INDEX idx_diagnostic_patient_date
    ON diagnostic_assessments(patient_id, assessment_date DESC);
CREATE INDEX idx_medications_patient_active
    ON patient_medications(patient_id) WHERE is_active = TRUE;
CREATE INDEX idx_emergency_active
    ON emergency_alerts(patient_id, severity, created_at DESC)
    WHERE status != 'RESOLVED';
CREATE INDEX idx_notifications_unread
    ON notifications(recipient_id, sent_at DESC) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_recipient
    ON notifications(recipient_id);
CREATE INDEX idx_consultations_by_appointment
    ON consultation_records(appointment_id);

-- Simplified Lab & Reports indexes
CREATE INDEX idx_test_categories_active
    ON test_categories(name) WHERE is_active = TRUE;
CREATE INDEX idx_patient_tests_recent
    ON patient_tests(patient_id, ordered_at DESC, status);
CREATE INDEX idx_patient_tests_by_consultation
    ON patient_tests(consultation_id);
CREATE INDEX idx_patient_reports_recent
    ON patient_reports(patient_id, created_at DESC, report_type);
CREATE INDEX idx_patient_reports_related
    ON patient_reports(related_test_id, related_consultation_id);

-- -----------------------------
-- TRIGGERS & FUNCTIONS
-- -----------------------------
-- Simple index
CREATE INDEX idx_taken_log_patient_date ON medication_taken_log(patient_id, taken_date DESC);

-- -----------------------------
-- SIMPLE FUNCTIONS
-- -----------------------------

-- 1. Daily job - create today's records (run at midnight)
CREATE OR REPLACE FUNCTION create_todays_reminders()
RETURNS INTEGER AS $$
DECLARE
    count INTEGER;
    today_dow INTEGER;
BEGIN
    -- Convert Sunday=0 to Sunday=7
    today_dow := CASE EXTRACT(DOW FROM CURRENT_DATE)
        WHEN 0 THEN 7 
        ELSE EXTRACT(DOW FROM CURRENT_DATE)::INTEGER
    END;
    
    INSERT INTO medication_taken_log (reminder_id, patient_id, taken_date, was_taken)
    SELECT 
        mr.id,
        mr.patient_id,
        CURRENT_DATE,
        false  -- default to not taken
    FROM medication_reminders mr
    JOIN patient_medications pm ON mr.medication_id = pm.id
    WHERE mr.reminder_active = true 
      AND mr.medication_active = true
      AND pm.is_active = true
      AND today_dow = ANY(mr.days_of_week)
      AND NOT EXISTS (
          SELECT 1 FROM medication_taken_log mtl 
          WHERE mtl.reminder_id = mr.id AND mtl.taken_date = CURRENT_DATE
      );
    
    GET DIAGNOSTICS count = ROW_COUNT;
    RETURN count;
END;
$$ LANGUAGE plpgsql;

-- 2. Mark medication as taken
CREATE OR REPLACE FUNCTION mark_taken(p_reminder_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE medication_taken_log 
    SET was_taken = true, taken_time = CURRENT_TIME
    WHERE reminder_id = p_reminder_id 
      AND taken_date = CURRENT_DATE;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- 3. Cleanup old records (keep 7 days)
CREATE OR REPLACE FUNCTION cleanup_old_logs()
RETURNS INTEGER AS $$
DECLARE
    count INTEGER;
BEGIN
    DELETE FROM medication_taken_log 
    WHERE taken_date < CURRENT_DATE - INTERVAL '7 days';
    
    GET DIAGNOSTICS count = ROW_COUNT;
    RETURN count;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------
-- SIMPLE QUERIES
-- -----------------------------

-- Get today's schedule for a patient
CREATE VIEW todays_medications AS
SELECT 
    mtl.id,
    mtl.reminder_id,
    pm.medication_name,
    pm.dosage,
    mr.scheduled_time,
    mr.time_of_day,
    mtl.was_taken,
    mtl.taken_time
FROM medication_taken_log mtl
JOIN medication_reminders mr ON mtl.reminder_id = mr.id
JOIN patient_medications pm ON mr.medication_id = pm.id
WHERE mtl.taken_date = CURRENT_DATE
ORDER BY mr.scheduled_time;

-- Get adherence percentage for last 7 days
CREATE OR REPLACE FUNCTION get_adherence_percent(p_patient_id UUID)
RETURNS NUMERIC AS $$
DECLARE
    total INTEGER;
    taken INTEGER;
BEGIN
    SELECT 
        COUNT(*),
        COUNT(CASE WHEN was_taken THEN 1 END)
    INTO total, taken
    FROM medication_taken_log
    WHERE patient_id = p_patient_id
      AND taken_date >= CURRENT_DATE - INTERVAL '7 days';
    
    IF total = 0 THEN RETURN 0; END IF;
    
    RETURN ROUND((taken * 100.0 / total), 1);
END;
$$ LANGUAGE plpgsql;



-- Maintains updated_at for health_plans
CREATE OR REPLACE FUNCTION update_updated_at_column()   -- updates timestamp before update
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_health_plans_updated_at
    BEFORE UPDATE ON health_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Keep updated_at fresh for simplified lab tables
CREATE TRIGGER update_test_categories_updated_at
    BEFORE UPDATE ON test_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patient_tests_updated_at
    BEFORE UPDATE ON patient_tests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patient_reports_updated_at
    BEFORE UPDATE ON patient_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Prevents overlapping appointments
CREATE OR REPLACE FUNCTION prevent_appointment_conflicts()
RETURNS TRIGGER AS $$
DECLARE
    new_start TIME := NEW.start_time;
    new_end TIME := COALESCE(
        NEW.end_time,
        NEW.start_time + (NEW.duration_minutes || ' minutes')::interval
    )::time;
BEGIN
    IF EXISTS (
        SELECT 1 FROM appointments a
        WHERE a.provider_id = NEW.provider_id
          AND a.appointment_date = NEW.appointment_date
          AND a.status NOT IN ('CANCELLED','NO_SHOW')
          AND a.id != COALESCE(NEW.id,a.id)
          AND (
             (new_start,new_end)
             OVERLAPS
             (COALESCE(a.start_time,a.start_time),
              COALESCE(a.end_time,
                       (a.start_time + (a.duration_minutes || ' minutes')::interval)::time))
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

-- Generates free slots for provider/date
CREATE OR REPLACE FUNCTION get_available_slots(
    provider_uuid UUID,
    target_date DATE
) RETURNS TABLE(slot_time TIME, slot_end TIME, duration_minutes INTEGER)
AS $$
DECLARE
    day_num INTEGER;
    schedule_row RECORD;
    current_slot TIME;
    candidate_end TIME;
BEGIN
    day_num := EXTRACT(ISODOW FROM target_date);
    FOR schedule_row IN
        SELECT start_time,end_time,slot_duration_minutes
        FROM provider_weekly_schedule
        WHERE provider_id = provider_uuid
          AND day_of_week = day_num
          AND is_active = TRUE
    LOOP
        current_slot := schedule_row.start_time;
        WHILE current_slot + (schedule_row.slot_duration_minutes * INTERVAL '1 minute')
              <= schedule_row.end_time LOOP

            candidate_end := (current_slot + (schedule_row.slot_duration_minutes * INTERVAL '1 minute'))::time;

            -- skip if provider is unavailable
            IF NOT EXISTS (
                SELECT 1 FROM provider_unavailable pu
                WHERE pu.provider_id = provider_uuid
                  AND pu.unavailable_date = target_date
                  AND (
                      (pu.start_time IS NULL AND pu.end_time IS NULL) OR
                      ((current_slot, candidate_end)
                       OVERLAPS
                       (COALESCE(pu.start_time,'00:00'::time), COALESCE(pu.end_time,'23:59'::time)))
                  )
            )
            AND NOT EXISTS (
                SELECT 1 FROM appointments a
                WHERE a.provider_id = provider_uuid
                  AND a.appointment_date = target_date
                  AND a.status NOT IN ('CANCELLED','NO_SHOW')
                  AND ((current_slot, candidate_end)
                       OVERLAPS
                       (a.start_time,
                        COALESCE(a.end_time,
                                 (a.start_time + (a.duration_minutes || ' minutes')::interval)::time)))
            ) THEN
                slot_time := current_slot;
                slot_end := candidate_end;
                duration_minutes := schedule_row.slot_duration_minutes;
                RETURN NEXT;
            END IF;

            current_slot := current_slot + (schedule_row.slot_duration_minutes * INTERVAL '1 minute');
        END LOOP;
    END LOOP;
    RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Returns emergency profile for patient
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
            SELECT COALESCE(
                jsonb_agg(jsonb_build_object('name',medication_name,'dosage',dosage)),
                '[]'::jsonb)
            FROM patient_medications pm
            WHERE pm.patient_id = patient_uuid AND pm.is_active = true
        )
    )
    INTO emergency_info
    FROM users u
    JOIN patient_users pu ON u.id = pu.user_id
    WHERE u.id = patient_uuid;

    RETURN emergency_info;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;



-- Returns test info per consultation for a patient
CREATE OR REPLACE FUNCTION get_patient_consultation_tests(patient_uuid UUID)
RETURNS TABLE(
    consultation_id UUID,
    test_id UUID,
    test_name VARCHAR(100),
    test_code VARCHAR(50),
    test_description TEXT,
    result_summary TEXT,
    abnormal_flags JSONB
)
AS $$
BEGIN
    RETURN QUERY
    SELECT
        pt.consultation_id,
        pt.id AS test_id,
        tc.name AS test_name,
        tc.test_code AS test_code,
        tc.description AS test_description,
        pt.result_summary,
        pt.abnormal_flags
    FROM patient_tests pt
    LEFT JOIN test_categories tc ON tc.id = pt.test_category_id
    WHERE pt.patient_id = patient_uuid
      AND pt.consultation_id IS NOT NULL
    ORDER BY pt.consultation_id, pt.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;




-- -----------------------------
-- Misc consistency / constraints
-- -----------------------------
ALTER TABLE patient_medications
    ADD CONSTRAINT patient_medication_dates
        CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date);
