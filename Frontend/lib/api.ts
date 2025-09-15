import { supabase } from "./supabaseClient"

// IMPORTANT: DO NOT include "/api/v1" in path parameters
// The backend server already adds the context path automatically
const DEFAULT_BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1") as string

function findSupabaseAccessTokenFallback(): string | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
        const raw = localStorage.getItem(key)
        if (!raw) continue
        try {
          const parsed = JSON.parse(raw)
          const access = parsed?.access_token || parsed?.currentSession?.access_token || parsed?.session?.access_token
          if (typeof access === "string" && access.length > 0) return access
        } catch {}
      }
    }
  } catch {}
  return null
}

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  let token = data?.session?.access_token || findSupabaseAccessTokenFallback()
  if (!token) {
    try {
      const { data: refreshed } = await supabase.auth.refreshSession()
      token = refreshed?.session?.access_token || findSupabaseAccessTokenFallback()
    } catch {}
  }
  return token || null
}

export async function apiGet<T>(path: string, skipAuth: boolean = false): Promise<T> {
  // IMPORTANT: Do NOT include '/api/v1/' in the path parameter
  // The backend context-path configuration handles this automatically
  console.log(`🔍 [API GET] Starting request to: ${path}`);
  console.log(`🔍 [API GET] Skip auth: ${skipAuth}`);
  
  // Skip token refresh for public endpoints if skipAuth is true
  const token = skipAuth ? null : await getAccessToken()
  
  console.log(`🔍 [API GET] Token status: ${token ? 'Present' : 'Missing'}`);
  
  if (!token && !skipAuth) {
    console.log("⚠️ [API GET] Warning: No valid token available for GET request")
    // For GET requests, we might still allow the request to proceed without a token
    // as some endpoints might be public
  }

  const doFetch = async () => {
    try {
      const fullUrl = `${DEFAULT_BASE_URL}${path}`;
      console.log(`🌐 [API GET] Full URL: ${fullUrl}`);
      
      // Ensure we're sending the token properly if available
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      }
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
        console.log(`🔑 [API GET] Authorization header added (token length: ${token.length})`);
      } else {
        console.log(`🔓 [API GET] No authorization header (public endpoint)`);
      }
      
      console.log(`📤 [API GET] Request headers:`, headers);
      
      const response = await fetch(fullUrl, {
        headers,
        credentials: "include",
      });
      
      console.log(`📡 [API GET] Response received - Status: ${response.status} ${response.statusText}`);
      console.log(`📡 [API GET] Response headers:`, Object.fromEntries(response.headers.entries()));
      
      return response;
    } catch (error) {
      console.error(`❌ [API GET] Network error fetching ${path}:`, error)
      throw new Error(`Network error: ${error instanceof Error ? error.message : 'Connection failed'} (URL: ${DEFAULT_BASE_URL}${path})`)
    }
  }

  try {
    let res = await doFetch()
    if (res.status === 401 && token) {
      console.log("🔄 [API GET] 401 response, trying one more time with a fresh token...")
      // We already tried with a refreshed token, but let's try one more time
      const freshToken = await getAccessToken()
      if (freshToken) {
        console.log("🔄 [API GET] Got a fresh token, retrying request")
        res = await fetch(`${DEFAULT_BASE_URL}${path}`, {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${freshToken}`
          },
          credentials: "include",
        })
        console.log(`🔄 [API GET] Retry response - Status: ${res.status} ${res.statusText}`);
      }
    }
    
    if (res.status === 204) {
      console.log(`ℹ️ [API GET] No Content (204) for ${path}`)
      return undefined as unknown as T
    }
    if (!res.ok) {
      const text = await res.text()
      console.error(`❌ [API GET] Request failed - Status: ${res.status}, Body: ${text}`);
      throw new Error(`GET ${path} failed: ${res.status} ${text}`)
    }
    
    console.log(`✅ [API GET] Request successful, parsing JSON response...`);
    // Some endpoints may return empty body (e.g., 204 or empty 200)
    const textBody = await res.text();
    if (!textBody) {
      console.log(`ℹ️ [API GET] Empty body for ${path}`)
      return undefined as unknown as T
    }
    const jsonData = JSON.parse(textBody)
    console.log(`✅ [API GET] Parsed JSON data:`, JSON.stringify(jsonData, null, 2));
    return jsonData as T
  } catch (error) {
    console.error(`❌ [API GET] API error in apiGet(${path}):`, error)
    throw error
  }
}


// Types for appointment data - matching the actual API response format
export interface AppointmentWithPatient {
  id: string
  patient_id: string // API returns snake_case
  patient_name: string // API returns snake_case
  provider_id: string // API returns snake_case
  appointment_date: string // API returns snake_case
  start_time: string // API returns as string format "HH:MM:SS"
  duration_minutes: number // API returns snake_case
  consultation_type: 'VIDEO' | 'AUDIO' | 'CHAT' | 'EMERGENCY' | 'PERSON' // API returns snake_case
  status: 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'
  urgency_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'EMERGENCY' // API returns snake_case
  notes?: string
  video_room?: string
}

// API function to fetch appointments for a provider
export async function getProviderAppointments(providerId: string): Promise<AppointmentWithPatient[]> {
  try {
    console.log('API: Fetching appointments for provider:', providerId)
    const result = await apiGet<AppointmentWithPatient[]>(`/appointments/provider/${providerId}/all`)
    console.log('API: Successfully fetched appointments:', result)
    return result
  } catch (error) {
    console.error('API: Error fetching appointments:', error)
    throw error
  }
}

// Types for schedule management
export interface WeeklySchedule {
  id: string
  providerId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes: number
  isActive: boolean
  dayOfWeekAsJava: number
}

export interface Unavailability {
  id: string
  providerId: string
  unavailableDate: string
  startTime: string | null
  endTime: string | null
  reason: string | null
}

export interface WeeklyScheduleRequest {
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDurationMinutes?: number
}

export interface WeeklyScheduleBulkRequest {
  schedules: WeeklyScheduleRequest[]
}

export interface UnavailabilityRequest {
  unavailableDate: string
  startTime?: string | null
  endTime?: string | null
  reason?: string | null
}

// API functions for schedule management
export async function getProviderSchedules(providerId: string): Promise<WeeklySchedule[]> {
  try {
    console.log('API: Fetching schedules for provider:', providerId)
    const result = await apiGet<any[]>(`/providers/${providerId}/schedules`)
    console.log('API: Successfully fetched schedules:', result)
    // Transform from snake_case to camelCase
    const transformedResult = result.map(schedule => ({
      id: schedule.id,
      providerId: schedule.provider_id,
      dayOfWeek: schedule.day_of_week,
      startTime: schedule.start_time,
      endTime: schedule.end_time,
      slotDurationMinutes: schedule.slot_duration_minutes,
      isActive: schedule.is_active,
      dayOfWeekAsJava: schedule.day_of_week_as_java || schedule.day_of_week
    }))
    return transformedResult
  } catch (error) {
    console.error('API: Error fetching schedules:', error)
    throw error
  }
}

// Public API function for getting provider schedules (for patients)
export async function getProviderSchedulesPublic(providerId: string): Promise<WeeklySchedule[]> {
  try {
    console.log('API: Fetching public schedules for provider:', providerId)
    const result = await apiGet<any[]>(`/providers/${providerId}/schedules/public`)
    console.log('API: Successfully fetched public schedules:', result)
    // Transform from snake_case to camelCase
    const transformedResult = result.map(schedule => ({
      id: schedule.id,
      providerId: schedule.provider_id,
      dayOfWeek: schedule.day_of_week,
      startTime: schedule.start_time,
      endTime: schedule.end_time,
      slotDurationMinutes: schedule.slot_duration_minutes,
      isActive: schedule.is_active,
      dayOfWeekAsJava: schedule.day_of_week_as_java || schedule.day_of_week
    }))
    return transformedResult
  } catch (error) {
    console.error('API: Error fetching public schedules:', error)
    throw error
  }
}

export async function getProviderUnavailability(providerId: string): Promise<Unavailability[]> {
  try {
    console.log('API: Fetching unavailability for provider:', providerId)
    const result = await apiGet<any[]>(`/providers/${providerId}/unavailable`)
    console.log('API: Successfully fetched unavailability:', result)
    // Transform from snake_case to camelCase
    const transformedResult = result.map(item => ({
      id: item.id,
      providerId: item.provider_id,
      unavailableDate: item.unavailable_date,
      startTime: item.start_time,
      endTime: item.end_time,
      reason: item.reason
    }))
    return transformedResult
  } catch (error) {
    console.error('API: Error fetching unavailability:', error)
    throw error
  }
}

export async function createWeeklySchedule(providerId: string, schedule: WeeklyScheduleRequest): Promise<void> {
  try {
    console.log('API: Creating weekly schedule for provider:', providerId, schedule)
    await apiPost(`/providers/${providerId}/schedules`, schedule)
    console.log('API: Successfully created weekly schedule')
  } catch (error) {
    console.error('API: Error creating weekly schedule:', error)
    throw error
  }
}

export async function bulkUpdateWeeklySchedule(providerId: string, schedules: WeeklyScheduleRequest[]): Promise<WeeklySchedule[]> {
  try {
    console.log('API: Bulk updating weekly schedules for provider:', providerId, schedules)
    // Ensure time strings have seconds component to match backend expectations
    const formattedSchedules = schedules.map(schedule => ({
      ...schedule,
      startTime: schedule.startTime.includes(':00') ? schedule.startTime : `${schedule.startTime}:00`,
      endTime: schedule.endTime.includes(':00') ? schedule.endTime : `${schedule.endTime}:00`
    }))
    
    const data = await apiPut<WeeklySchedule[], WeeklyScheduleBulkRequest>(
      `/providers/${providerId}/schedules/bulk`,
      { schedules: formattedSchedules }
    )
    console.log('API: Successfully updated weekly schedules')
    return data.map(schedule => ({
      id: schedule.id,
      providerId: schedule.providerId,
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      slotDurationMinutes: schedule.slotDurationMinutes,
      isActive: schedule.isActive,
      dayOfWeekAsJava: schedule.dayOfWeekAsJava || schedule.dayOfWeek
    }))
  } catch (error) {
    console.error('API: Error bulk updating weekly schedules:', error)
    throw error
  }
}

export async function createUnavailability(providerId: string, unavailability: UnavailabilityRequest): Promise<void> {
  try {
    console.log('API: Creating unavailability for provider:', providerId, unavailability)
    await apiPost(`/providers/${providerId}/unavailable`, unavailability)
    console.log('API: Successfully created unavailability')
  } catch (error) {
    console.error('API: Error creating unavailability:', error)
    throw error
  }
}


export async function apiPost<T, B = unknown>(path: string, body?: B): Promise<T> {
  let token = await getAccessToken()

  const doFetch = async () =>
    fetch(`${DEFAULT_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  let res = await doFetch()
  if (res.status === 401) {
    token = await getAccessToken()
    res = await doFetch()
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`POST ${path} failed: ${res.status} ${text}`)
  }
  // Some endpoints may return no body
  try {
    return (await res.json()) as T
  } catch {
    return undefined as unknown as T
  }
}

export async function apiDelete(path: string): Promise<void> {
  let token = await getAccessToken()

  const doFetch = async () =>
    fetch(`${DEFAULT_BASE_URL}${path}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: "include",
    })

  let res = await doFetch()
  if (res.status === 401) {
    token = await getAccessToken()
    res = await doFetch()
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`DELETE ${path} failed: ${res.status} ${text}`)
  }
}

export async function apiPatch<T, B = unknown>(path: string, body?: B): Promise<T> {
  let token = await getAccessToken()

  const doFetch = async () =>
    fetch(`${DEFAULT_BASE_URL}${path}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  let res = await doFetch()
  if (res.status === 401) {
    token = await getAccessToken()
    res = await doFetch()
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`PATCH ${path} failed: ${res.status} ${text}`)
  }
  return (await res.json()) as T
}

export async function apiPut<T, B = unknown>(path: string, body?: B): Promise<T> {
  let token = await getAccessToken()

  const doFetch = async () =>
    fetch(`${DEFAULT_BASE_URL}${path}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  let res = await doFetch()
  if (res.status === 401) {
    token = await getAccessToken()
    res = await doFetch()
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`PUT ${path} failed: ${res.status} ${text}`)
  }
  return (await res.json()) as T
}

// Medications API helpers
export type MedicationResponse = {
  id: string
  medicationName: string
  dosage: string
  frequency: string
  startDate?: string
  endDate?: string | null
  isActive: boolean
  notes?: string
  prescribedBy?: string
  morningTime?: string
  afternoonTime?: string
  nightTime?: string
  frequencyPerDay?: number
  reminderEnabled?: boolean
}

export async function listPatientMedications(patientId: string): Promise<MedicationResponse[]> {
  return apiGet<MedicationResponse[]>(`/patients/${patientId}/medications`)
}

export async function createPatientMedication(patientId: string, payload: {
  medicationName: string
  dosage: string
  frequency: string
  prescribedBy: string
  consultationId?: string
  startDate?: string
  endDate?: string | null
  notes?: string
  morningTime?: string
  afternoonTime?: string
  nightTime?: string
  frequencyPerDay?: number
  reminderEnabled?: boolean
}): Promise<MedicationResponse> {
  return apiPost<MedicationResponse, any>(`/patients/${patientId}/medications`, payload)
}

export async function updatePatientMedication(patientId: string, medicationId: string, payload: Partial<{
  medicationName: string
  dosage: string
  frequency: string
  startDate: string
  endDate: string | null
  isActive: boolean
  notes: string
  morningTime: string
  afternoonTime: string
  nightTime: string
  frequencyPerDay: number
  reminderEnabled: boolean
}>): Promise<MedicationResponse> {
  return apiPut<MedicationResponse, any>(`/patients/${patientId}/medications/${medicationId}`, payload)
}

export async function discontinuePatientMedication(patientId: string, medicationId: string): Promise<void> {
  return apiPost<void, any>(`/patients/${patientId}/medications/${medicationId}/discontinue`)
}

// Medication search (AI proxy)
export type MedSearchItem = {
  brand_name: string
  generic_name: string
  type: string
  strength: string
  manufacturer?: string
  package_container?: string
  package_size?: string
  unit_price?: string
  generic?: {
    name: string
    monograph_url?: string
    drug_class?: string
    indication?: string
    details?: Record<string, string>
  }
}

export async function searchMeds(query: string, limit: number = 20): Promise<{ query: string, count: number, items: MedSearchItem[] }> {
  return apiGet<{ query: string, count: number, items: MedSearchItem[] }>(`/medications/search/query?q=${encodeURIComponent(query)}&limit=${limit}`, true)
}

export async function medsByAlpha(letter: string, limit: number = 100): Promise<{ query: string, count: number, items: MedSearchItem[] }> {
  return apiGet<{ query: string, count: number, items: MedSearchItem[] }>(`/medications/search/alpha?letter=${encodeURIComponent(letter)}&limit=${limit}`, true)
}

export async function medsAlphabet(perLetterLimit: number = 100): Promise<{ buckets: { letter: string, count: number, items: MedSearchItem[] }[] }> {
  return apiGet<{ buckets: { letter: string, count: number, items: MedSearchItem[] }[] }>(`/medications/search/alphabet?per_letter_limit=${perLetterLimit}`, true)
}

// User notification preferences and FCM token
export async function updateFcmToken(fcmToken: string): Promise<void> {
  return apiPut<void, any>(`/users/profile/fcm-token`, { fcmToken })
}

export async function updateNotificationPreferences(prefs: { pushNotificationsEnabled?: boolean; emailNotificationsEnabled?: boolean; }): Promise<void> {
  return apiPut<void, any>(`/users/profile/notification-preferences`, prefs)
}

// Appointment actions (doctor)
export async function confirmAppointment(appointmentId: string): Promise<void> {
  return apiPost<void, any>(`/appointments/${appointmentId}/confirm`)
}

export async function cancelAppointment(appointmentId: string): Promise<void> {
  return apiPost<void, any>(`/appointments/${appointmentId}/cancel`)
}

// Consultation records API helpers
export type ConsultationRecord = {
  id: string
  appointmentId: string
  consultationType: 'VIDEO'|'AUDIO'|'CHAT'|'EMERGENCY'|'PERSON'
  consultationNotes?: string
  chiefComplaint?: string
  historyPresentIllness?: string
  physicalExamination?: string
  assessment?: string
  plan?: string
  prescription?: string
  followUpInstructions?: string
  durationMinutes?: number
  vitalSigns?: Record<string, any>
  diagnosticResults?: Record<string, any>
}

export async function getConsultationRecordByAppointment(appointmentId: string): Promise<ConsultationRecord | null> {
  const res = await apiGet<ConsultationRecord | null>(`/consultation-records/by-appointment/${appointmentId}`)
  return res as any
}

export async function createConsultationRecord(payload: Partial<ConsultationRecord> & { appointmentId: string }): Promise<ConsultationRecord> {
  return apiPost<ConsultationRecord, any>(`/consultation-records`, {
    appointmentId: payload.appointmentId,
    consultationType: payload.consultationType,
    consultationNotes: payload.consultationNotes,
    chiefComplaint: payload.chiefComplaint,
    historyPresentIllness: payload.historyPresentIllness,
    physicalExamination: payload.physicalExamination,
    assessment: payload.assessment,
    plan: payload.plan,
    prescription: payload.prescription,
    followUpInstructions: payload.followUpInstructions,
    durationMinutes: payload.durationMinutes,
    vitalSigns: payload.vitalSigns,
    diagnosticResults: payload.diagnosticResults,
  })
}

export async function updateConsultationRecord(id: string, payload: Partial<ConsultationRecord>): Promise<ConsultationRecord> {
  return apiPatch<ConsultationRecord, any>(`/consultation-records/${id}`, payload)
}

// Enhanced consultation data for prescription generation
export interface CompleteConsultationData {
  // Consultation Record
  consultation: ConsultationRecord & {
    consultationStart?: string
    consultationEnd?: string
    transcript?: any
    providerNotes?: string
    followUpRequired?: boolean
    nextAppointmentRecommended?: string
    createdAt?: string
    patientId: string
    providerId: string
  }

  // Appointment Details
  appointment: AppointmentWithPatient & {
    endTime?: string
    createdAt?: string
    videoRoom?: string
  }

  // Patient Information
  patient: {
    id: string
    userId: string
    firstName: string
    lastName: string
    email: string
    phoneNumber?: string
    dateOfBirth?: string
    gender?: string
    address?: string
    emergencyContact?: {
      name: string
      relationship: string
      phoneNumber: string
    }
    medicalHistory?: any
    allergies?: string[]
    currentMedications?: Array<{
      id: string
      medicationName: string
      dosage: string
      frequency: string
      startDate?: string
      endDate?: string
      isActive: boolean
      notes?: string
    }>
  }

  // Provider Information
  provider: {
    id: string
    userId: string
    firstName: string
    lastName: string
    email: string
    phoneNumber?: string
    specialization: string
    licenseNumber: string
    qualifications?: string[]
    hospitalAffiliation?: {
      name: string
      address: string
      phoneNumber: string
    }
  }
}

export async function getCompleteConsultationData(consultationId: string): Promise<CompleteConsultationData> {
  try {
    console.log('API: Fetching complete consultation data for:', consultationId)
    const result = await apiGet<CompleteConsultationData>(`/consultation-records/${consultationId}/complete`)
    console.log('API: Successfully fetched complete consultation data:', result)
    return result
  } catch (error) {
    console.error('API: Error fetching complete consultation data:', error)
    throw error
  }
}

export async function getCompleteConsultationByAppointment(appointmentId: string): Promise<CompleteConsultationData | null> {
  try {
    console.log('API: Fetching complete consultation data by appointment:', appointmentId)
    const result = await apiGet<CompleteConsultationData | null>(`/consultation-records/by-appointment/${appointmentId}/complete`)
    console.log('API: Successfully fetched complete consultation data by appointment:', result)
    return result
  } catch (error) {
    console.error('API: Error fetching complete consultation data by appointment:', error)
    throw error
  }
}

export type HealthPlan = {
  id: string
  patient_id: string
  plan_name: string
  dietary_plan?: Record<string, any> | null
  exercise_plan?: Record<string, any> | null
  monitoring_schedule?: Record<string, any> | null
  created_by?: string | null
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export async function listHealthPlans(patientId: string, activeOnly = false): Promise<HealthPlan[]> {
  return apiGet<HealthPlan[]>(`/health-plans/patient/${patientId}?activeOnly=${activeOnly ? 'true' : 'false'}`)
}

export async function createHealthPlan(payload: {
  patientId: string
  planName: string
  dietaryPlan?: Record<string, any>
  exercisePlan?: Record<string, any>
  monitoringSchedule?: Record<string, any>
  createdBy?: string
  isActive?: boolean
}): Promise<HealthPlan> {
  return apiPost<HealthPlan, any>(`/health-plans`, payload)
}

export async function updateHealthPlan(id: string, payload: Partial<{
  planName: string
  dietaryPlan: Record<string, any>
  exercisePlan: Record<string, any>
  monitoringSchedule: Record<string, any>
  isActive: boolean
}>): Promise<HealthPlan> {
  return apiPut<HealthPlan, any>(`/health-plans/${id}`, payload)
}

export async function deleteHealthPlan(id: string): Promise<void> {
  return apiDelete(`/health-plans/${id}`)
}


// Medication reminders API
export type MedicationReminder = {
  id: string
  medicationId: string
  patientId: string
  scheduledTime: string
  timeOfDay: string
  reminderActive: boolean
  createdAt?: string
}

export async function listMedicationReminders(patientId: string, startIso: string, endIso: string): Promise<MedicationReminder[]> {
  const params = new URLSearchParams({ start: startIso, end: endIso })
  // Backend route: /patients/{id}/medication-reminders?start=...&end=...
  return apiGet<MedicationReminder[]>(`/patients/${patientId}/medication-reminders?${params.toString()}`)
}

export async function createMedicationReminder(patientId: string, payload: {
  medicationId: string
  scheduledTime: string
  timeOfDay: string
  reminderActive?: boolean
}): Promise<MedicationReminder> {
  // Note: backend may not implement POST yet; this aligns to expected path
  return apiPost<MedicationReminder, any>(`/patients/${patientId}/medication-reminders`, payload)
}

export async function toggleMedicationReminder(patientId: string, reminderId: string, active: boolean): Promise<void> {
  await apiPatch<void, any>(`/patients/${patientId}/medication-reminders/${reminderId}`, { reminderActive: active })
}

export async function deleteMedicationReminder(patientId: string, reminderId: string): Promise<void> {
  await apiDelete(`/patients/${patientId}/medication-reminders/${reminderId}`)
}

export async function bulkDisableMedicationReminders(patientId: string, medicationId: string): Promise<number> {
  const res = await apiPost<number, any>(`/patients/${patientId}/medication-reminders/bulk-disable?medicationId=${encodeURIComponent(medicationId)}`)
  return res as unknown as number
}

export async function listRemindersByMedication(patientId: string, medicationId: string) {
  return apiGet<MedicationReminder[]>(`/patients/${patientId}/medication-reminders/by-medication?medicationId=${encodeURIComponent(medicationId)}`)
}

