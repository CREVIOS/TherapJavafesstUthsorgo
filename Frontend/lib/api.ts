import { supabase } from "./supabaseClient"

const DEFAULT_BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1") as string

// Utility function to check if user needs to re-authenticate
function shouldRedirectToLogin(): boolean {
  if (typeof window === 'undefined') return false
  
  const storedUser = localStorage.getItem("uthsorgo_user")
  if (!storedUser) return false
  
  try {
    const user = JSON.parse(storedUser)
    // If we have a stored user but no Supabase session, they might need to re-login
    return true
  } catch {
    return false
  }
}

// Utility function to clear auth state when session is invalid
export function clearAuthState(): void {
  if (typeof window === 'undefined') return
  
  localStorage.removeItem("uthsorgo_user")
  document.cookie = "uthsorgo_user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
  
  // Also clear any Supabase session
  supabase.auth.signOut().catch(console.error)
  
  // Redirect to login
  if (typeof window !== 'undefined') {
    window.location.href = '/login'
  }
}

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
  // First try to get token from active Supabase session
  const { data } = await supabase.auth.getSession()
  let token = data?.session?.access_token
  
  // If no token from Supabase session, try to find it in localStorage
  if (!token) {
    token = findSupabaseAccessTokenFallback() || undefined
  }
  
  // If still no token, try to refresh the Supabase session
  if (!token) {
    try {
      const { data: refreshed } = await supabase.auth.refreshSession()
      token = refreshed?.session?.access_token
      
      // If refresh didn't work, make one final attempt to find in localStorage
      if (!token) {
        token = findSupabaseAccessTokenFallback() || undefined
      }
    } catch (error) {
      console.error("Failed to refresh Supabase session:", error)
    }
  }
  
  // If we still have no Supabase token, check if user is authenticated via custom auth
  if (!token) {
    try {
      // Check if user is logged in via custom auth system
      const storedUser = localStorage.getItem("uthsorgo_user")
      if (storedUser) {
        const user = JSON.parse(storedUser)
        console.log("User is authenticated via custom auth system, but no Supabase token available")
        
        // Try to get a fresh session by calling getSession again
        // This might help if the session was just created
        try {
          const { data: freshData } = await supabase.auth.getSession()
          if (freshData?.session?.access_token) {
            console.log("Found fresh Supabase session after retry")
            return freshData.session.access_token
          }
        } catch (retryError) {
          console.error("Retry getSession failed:", retryError)
        }
        
        // If we still don't have a token, this indicates a session issue
        // We'll log a warning but still allow the request to proceed
        // The backend should handle authentication properly
        console.warn("⚠️ Authentication token not available. File uploads and other authenticated operations will fail.")
        console.warn("Debug info:", { 
          hasSupabaseSession: !!data?.session, 
          hasCustomAuth: !!storedUser,
          customAuthUser: user?.email || 'unknown',
          sessionExpiry: data?.session?.expires_at ? new Date(data.session.expires_at * 1000).toISOString() : 'N/A',
          tokenSearchAttempted: true
        })
        
        // Return null to indicate no token available
        // The API layer will handle this gracefully
        return null
      }
    } catch (error) {
      console.error("Error checking custom auth:", error)
    }
  }
  
  return token || null
}

// Global micro-cache and in-flight deduplication for GET requests
// Helps reduce bursty identical requests across re-renders
const apiGetCache: Map<string, { timestamp: number; data: unknown }> = new Map()
const apiGetInflight: Map<string, Promise<unknown>> = new Map()
// Track first-call per logical key since page load to bypass TTL once
const firstLoadByKey: Set<string> = new Set()

// Allow components to invalidate micro-cache entries for a given path prefix
export function invalidateApiGet(pathPrefix: string): void {
  try {
    const prefix = `${pathPrefix}|`
    for (const key of Array.from(apiGetCache.keys())) {
      if (key === pathPrefix || key.startsWith(prefix)) {
        apiGetCache.delete(key)
      }
    }
  } catch {}
}

async function _apiGetNoCache<T>(path: string, skipAuth: boolean = false): Promise<T> {
  // IMPORTANT: Do NOT include '/api/v1/' in the path parameter
  // The backend context-path configuration handles this automatically
  console.log(`🔍 [API GET] Starting request to: ${path}`);
  console.log(`🔍 [API GET] Skip auth: ${skipAuth}`);
  
  // Skip token refresh for public endpoints if skipAuth is true
  const token = skipAuth ? null : await getAccessToken()
  
  console.log(`🔍 [API GET] Token status: ${token ? 'Present' : 'Missing'}`);
  
  if (!token && !skipAuth) {
    console.log("⚠️ [API GET] Warning: No valid token available for GET request")
    // Check if user is logged in via custom auth but has no Supabase session
    const storedUser = localStorage.getItem("uthsorgo_user")
    if (storedUser) {
      console.log("User appears to be logged in but has no valid session. This might indicate a session expiration.")
      // For now, we'll still attempt the request, but the backend should handle 401 responses
    }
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
    
    // If we still get 401 after retry, the user needs to re-authenticate
    if (res.status === 401) {
      console.error("🚨 [API GET] Authentication failed after retry. User needs to re-login.")
      const storedUser = localStorage.getItem("uthsorgo_user")
      if (storedUser) {
        console.log("User appears to be logged in but authentication is failing. This might indicate a session expiration.")
        
        // Check if this is a critical operation that requires authentication
        const isCriticalOperation = path.includes('/upload') || path.includes('/reports') || path.includes('/patients/') && path.includes('/medications')
        
        if (isCriticalOperation) {
          // For critical operations, we should suggest re-authentication
          console.warn("This is a critical operation that requires authentication. Please log out and log back in.")
        }
        
        // In a real app, you might want to redirect to login or show a modal
        // For now, we'll let the error propagate so the UI can handle it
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

export async function apiGet<T>(path: string, skipAuth: boolean = false): Promise<T> {
  const CACHE_TTL_MS = 5_000 // 5 seconds micro-cache
  const cacheKey = `${path}|skip:${skipAuth ? 1 : 0}`

  // Serve from cache if still fresh
  const cached = apiGetCache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data as T
  }

  // Deduplicate in-flight identical requests
  const existing = apiGetInflight.get(cacheKey)
  if (existing) {
    return (await existing) as T
  }

  const inflight = _apiGetNoCache<T>(path, skipAuth)
  apiGetInflight.set(cacheKey, inflight as unknown as Promise<unknown>)
  try {
    const result = await inflight
    // Cache only successful results
    apiGetCache.set(cacheKey, { timestamp: Date.now(), data: result as unknown })
    return result
  } finally {
    apiGetInflight.delete(cacheKey)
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
  consultationId?: string
}

// Cache + in-flight dedup for patient medications
const patientMedicationsCache: Map<string, { timestamp: number; data: MedicationResponse[] }> = new Map()
const patientMedicationsInflight: Map<string, Promise<MedicationResponse[]>> = new Map()

export async function listPatientMedications(patientId: string): Promise<MedicationResponse[]> {
  const cacheKey = String(patientId)
  const now = Date.now()
  const CACHE_TTL_MS = 120_000

  const cached = patientMedicationsCache.get(cacheKey)
  const firstKey = `first:medications:${cacheKey}`
  const isFirstCall = !firstLoadByKey.has(firstKey)
  if (!isFirstCall && cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  const inflightExisting = patientMedicationsInflight.get(cacheKey)
  if (inflightExisting) return await inflightExisting

  const inflightPromise = (async () => {
    const raw = await apiGet<any[]>(`/patients/${patientId}/medications`)
    const data: MedicationResponse[] = (raw || []).map((row: any) => ({
      id: String(row.id),
      medicationName: row.medication_name ?? row.medicationName,
      dosage: row.dosage,
      frequency: row.frequency,
      startDate: row.start_date ?? row.startDate,
      endDate: row.end_date ?? row.endDate ?? null,
      isActive: (typeof row.is_active === 'boolean' ? row.is_active : row.isActive) ?? true,
      notes: row.notes,
      prescribedBy: row.prescribed_by ?? row.prescribedBy,
      morningTime: row.morning_time ?? row.morningTime,
      afternoonTime: row.afternoon_time ?? row.afternoonTime,
      nightTime: row.night_time ?? row.nightTime,
      frequencyPerDay: row.frequency_per_day ?? row.frequencyPerDay,
      reminderEnabled: row.reminder_enabled ?? row.reminderEnabled,
      consultationId: row.consultation_id ?? row.consultationId,
    }))
    patientMedicationsCache.set(cacheKey, { timestamp: Date.now(), data })
    if (isFirstCall) firstLoadByKey.add(firstKey)
    return data
  })()

  patientMedicationsInflight.set(cacheKey, inflightPromise)
  try {
    return await inflightPromise
  } finally {
    patientMedicationsInflight.delete(cacheKey)
  }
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
  // Backend expects snake_case due to global SNAKE_CASE configuration
  const body: any = {
    medication_name: payload.medicationName,
    dosage: payload.dosage,
    frequency: payload.frequency,
    prescribed_by: payload.prescribedBy,
    consultation_id: payload.consultationId,
    start_date: payload.startDate,
    end_date: payload.endDate,
    notes: payload.notes,
    morning_time: payload.morningTime,
    afternoon_time: payload.afternoonTime,
    night_time: payload.nightTime,
    frequency_per_day: payload.frequencyPerDay,
    reminder_enabled: payload.reminderEnabled,
  }
  return apiPost<MedicationResponse, any>(`/patients/${patientId}/medications`, body)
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
  const body: any = {
    medication_name: payload.medicationName,
    dosage: payload.dosage,
    frequency: payload.frequency,
    start_date: payload.startDate,
    end_date: payload.endDate,
    is_active: payload.isActive,
    notes: payload.notes,
    morning_time: payload.morningTime,
    afternoon_time: payload.afternoonTime,
    night_time: payload.nightTime,
    frequency_per_day: payload.frequencyPerDay,
    reminder_enabled: payload.reminderEnabled,
  }
  return apiPut<MedicationResponse, any>(`/patients/${patientId}/medications/${medicationId}`, body)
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
  providerNotes?: string
  followUpRequired?: boolean
  nextAppointmentRecommended?: string
}

export async function getConsultationRecordByAppointment(appointmentId: string): Promise<ConsultationRecord | null> {
  const res = await apiGet<ConsultationRecord | null>(`/consultation-records/by-appointment/${appointmentId}`)
  return res as any
}

export async function createConsultationRecord(payload: Partial<ConsultationRecord> & { appointmentId: string }): Promise<ConsultationRecord> {
  // Backend uses SNAKE_CASE property naming strategy; send snake_case keys
  const body = {
    appointment_id: payload.appointmentId,
    consultation_notes: payload.consultationNotes,
    chief_complaint: payload.chiefComplaint,
    history_present_illness: payload.historyPresentIllness,
    physical_examination: payload.physicalExamination,
    assessment: payload.assessment,
    plan: payload.plan,
    prescription: payload.prescription,
    follow_up_instructions: payload.followUpInstructions,
    duration_minutes: payload.durationMinutes,
    vital_signs: payload.vitalSigns,
    diagnostic_results: payload.diagnosticResults,
  }
  return apiPost<ConsultationRecord, any>(`/consultation-records`, body)
}

export async function updateConsultationRecord(id: string, payload: Partial<ConsultationRecord>): Promise<ConsultationRecord> {
  // Convert known fields to snake_case for backend compatibility
  const body: any = {
    consultation_notes: (payload as any).consultationNotes,
    provider_notes: (payload as any).providerNotes,
    chief_complaint: (payload as any).chiefComplaint,
    history_present_illness: (payload as any).historyPresentIllness,
    physical_examination: (payload as any).physicalExamination,
    assessment: (payload as any).assessment,
    plan: (payload as any).plan,
    prescription: (payload as any).prescription,
    follow_up_instructions: (payload as any).followUpInstructions,
    duration_minutes: (payload as any).durationMinutes,
    vital_signs: (payload as any).vitalSigns,
    diagnostic_results: (payload as any).diagnosticResults,
    follow_up_required: (payload as any).followUpRequired,
    next_appointment_recommended: (payload as any).nextAppointmentRecommended,
  }
  // Remove undefined to keep PATCH minimal
  Object.keys(body).forEach((k) => body[k] === undefined && delete body[k])
  return apiPatch<ConsultationRecord, any>(`/consultation-records/${id}`, body)
}

// Consultation lifecycle helpers
export async function setConsultationStart(id: string, timestampIso: string): Promise<ConsultationRecord> {
  return apiPatch<ConsultationRecord, { timestamp: string }>(`/consultation-records/${id}/start`, { timestamp: timestampIso })
}

export async function setConsultationEnd(id: string, timestampIso: string): Promise<ConsultationRecord> {
  return apiPatch<ConsultationRecord, { timestamp: string }>(`/consultation-records/${id}/end`, { timestamp: timestampIso })
}

export async function updateConsultationFollowUp(id: string, payload: {
  followUpRequired?: boolean
  nextAppointmentRecommended?: string
  followUpInstructions?: string
}): Promise<ConsultationRecord> {
  return apiPatch<ConsultationRecord, any>(`/consultation-records/${id}/follow-up`, payload)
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

// Provider's active patients who have at least one COMPLETED appointment (latest only)
export type ProviderPatientLatestTuple = { patient_id: string; appointment_id: string }

export async function listProviderPatientsLatestCompleted(providerId: string): Promise<ProviderPatientLatestTuple[]> {
  return apiGet<ProviderPatientLatestTuple[]>(`/provider-patients/${providerId}/latest-completed`)
}

// Provider-facing patient rows for the table in doctor/patients
export type ProviderPatientRow = {
  patient_id: string
  patient_name: string
  age_years: number | null
  gender: string | null
  phone: string | null
  email: string
  last_visit_date: string | null
  last_visit_status: string | null
  active: boolean
}

export async function listProviderPatientRows(providerId: string): Promise<ProviderPatientRow[]> {
  return apiGet<ProviderPatientRow[]>(`/provider-patients/${providerId}/rows`)
}

// Patient consultation tests (via Backend)
export type ConsultationTestInfo = {
  consultation_id: string
  test_id?: string
  test_name: string | null
  test_code: string | null
  test_description: string | null
  result_summary: string | null
  abnormal_flags: any | null
}

const patientConsultationTestsCache: Map<string, { timestamp: number; data: ConsultationTestInfo[] }> = new Map()
const patientConsultationTestsInflight: Map<string, Promise<ConsultationTestInfo[]>> = new Map()

export async function listPatientConsultationTestsViaRPC(patientId: string): Promise<ConsultationTestInfo[]> {
  const cacheKey = String(patientId)
  const now = Date.now()
  const CACHE_TTL_MS = 120_000

  const cached = patientConsultationTestsCache.get(cacheKey)
  const firstKey = `first:rpc_cons_tests:${cacheKey}`
  const isFirstCall = !firstLoadByKey.has(firstKey)
  if (!isFirstCall && cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  const existing = patientConsultationTestsInflight.get(cacheKey)
  if (existing) return await existing

  const p = (async () => {
    console.log(`[ConsultationTests] Fetching from backend for patient`, patientId)
    // Call Backend endpoint which internally uses the RPC
    const data = await apiGet<unknown[]>(`/patients/${patientId}/consultation-tests`)
    console.log(`[ConsultationTests] Raw backend response:`, data)
    // Normalize keys to snake_case structure expected by UI code
    const arr = (Array.isArray(data) ? data : []).map((row: any) => ({
      consultation_id: row.consultation_id ?? row.consultationId ?? row.consultationid,
      test_id: row.test_id ?? row.testId ?? row.testid,
      test_name: row.test_name ?? row.testName ?? null,
      test_code: row.test_code ?? row.testCode ?? null,
      test_description: row.test_description ?? row.testDescription ?? null,
      result_summary: row.result_summary ?? row.resultSummary ?? null,
      abnormal_flags: row.abnormal_flags ?? row.abnormalFlags ?? null,
    })) as ConsultationTestInfo[]
    console.log(`[ConsultationTests] Normalized items:`, arr)
    patientConsultationTestsCache.set(cacheKey, { timestamp: Date.now(), data: arr })
    if (isFirstCall) firstLoadByKey.add(firstKey)
    return arr
  })()

  patientConsultationTestsInflight.set(cacheKey, p)
  try {
    return await p
  } finally {
    patientConsultationTestsInflight.delete(cacheKey)
  }
}

// Preferred alias
export async function listPatientConsultationTests(patientId: string): Promise<ConsultationTestInfo[]> {
  return listPatientConsultationTestsViaRPC(patientId)
}

// Patient-facing: list consultations for a patient
export type PatientConsultationLite = {
  id: string
  appointmentId?: string
  patientId: string
  providerId: string
  consultationType?: string
  chiefComplaint?: string
  historyPresentIllness?: string
  physicalExamination?: string
  assessment?: string
  plan?: string
  prescription?: string | null
  consultationNotes?: string | null
  followUpInstructions?: string | null
  createdAt?: string
  consultationStart?: string
  consultationEnd?: string
  transcript?: any
  transcriptSummary?: string | null
  providerNotes?: string | null
  followUpRequired?: boolean
  nextAppointmentRecommended?: string | null
  durationMinutes?: number | null
  vitalSigns?: Record<string, any> | undefined
  diagnosticResults?: Record<string, any> | undefined
}

export async function listPatientConsultations(patientId: string): Promise<PatientConsultationLite[]> {
  const CACHE_TTL_MS = 120_000
  const cacheKey = `consultations:${patientId}`
  ;(globalThis as any)._consultationsCache = (globalThis as any)._consultationsCache || new Map()
  ;(globalThis as any)._consultationsInflight = (globalThis as any)._consultationsInflight || new Map()
  const cache: Map<string, { timestamp: number; data: PatientConsultationLite[] }> = (globalThis as any)._consultationsCache
  const inflight: Map<string, Promise<PatientConsultationLite[]>> = (globalThis as any)._consultationsInflight

  const cached = cache.get(cacheKey)
  // First call after load bypasses TTL to ensure fresh data
  const firstKey = `first:${cacheKey}`
  const isFirstCall = !firstLoadByKey.has(firstKey)
  if (!isFirstCall && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }
  const existing = inflight.get(cacheKey)
  if (existing) return await existing

  const p = (async () => {
    const res = await apiGet<any[]>(`/consultation-records/by-patient/${patientId}`)
    const mapped = (res || []).map((c: any) => ({
      id: String(c.id),
      appointmentId: c.appointmentId || c.appointment_id || c.appointment?.id,
      patientId: c.patientId || c.patient_id || c.patient?.id,
      providerId: c.providerId || c.provider_id || c.provider?.id,
      consultationType: (c.consultationType || c.consultation_type || '').toString(),
      chiefComplaint: c.chiefComplaint || c.chief_complaint || undefined,
      historyPresentIllness: c.historyPresentIllness || c.history_present_illness || undefined,
      physicalExamination: c.physicalExamination || c.physical_examination || undefined,
      assessment: c.assessment || undefined,
      plan: c.plan || undefined,
      prescription: c.prescription ?? null,
      consultationNotes: (c.consultationNotes ?? c.consultation_notes) ?? null,
      followUpInstructions: c.followUpInstructions ?? c.follow_up_instructions ?? null,
      createdAt: c.createdAt || c.created_at,
      consultationStart: c.consultationStart || c.consultation_start,
      consultationEnd: c.consultationEnd || c.consultation_end,
      transcript: c.transcript,
      transcriptSummary: (c?.transcript?.summary ?? c?.transcript_summary) ?? null,
      providerNotes: c.providerNotes ?? c.provider_notes ?? null,
      followUpRequired: (typeof c.followUpRequired === 'boolean' ? c.followUpRequired : undefined) ?? (typeof c.follow_up_required === 'boolean' ? c.follow_up_required : undefined),
      nextAppointmentRecommended: c.nextAppointmentRecommended || c.next_appointment_recommended || null,
      durationMinutes: (typeof c.durationMinutes === 'number' ? c.durationMinutes : null) ?? (typeof c.duration_minutes === 'number' ? c.duration_minutes : null),
      vitalSigns: c.vitalSigns || c.vital_signs,
      diagnosticResults: c.diagnosticResults || c.diagnostic_results,
    }))
    cache.set(cacheKey, { timestamp: Date.now(), data: mapped })
    // Mark first call as completed
    if (isFirstCall) firstLoadByKey.add(firstKey)
    return mapped
  })()
  inflight.set(cacheKey, p)
  try {
    return await p
  } finally {
    inflight.delete(cacheKey)
  }
}

// Patient tests and reports (backend may add these soon; align names to DB)
// Patient tests response uses snake_case (matches backend schema)
export type PatientTest = {
  id: string
  patient_id?: string
  provider_id?: string | null
  appointment_id?: string | null
  consultation_id?: string | null
  test_category_id?: string | null
  test_name?: string | null
  test_code?: string | null
  sample_type?: string | null
  result_summary?: string | null
  abnormal_flags?: Record<string, any> | null
  created_at?: string | null
  updated_at?: string | null
}

// Lightweight cache and in-flight deduplication specifically for patient tests
// This reduces repeated hits to the backend (and DB pool) from rapid re-renders
const patientTestsCache: Map<string, { timestamp: number; data: PatientTest[] }> = new Map()
const patientTestsInflight: Map<string, Promise<PatientTest[]>> = new Map()

export async function listPatientTests(patientId: string): Promise<PatientTest[]> {
  try {
    const cacheKey = String(patientId)
    const now = Date.now()
    const CACHE_TTL_MS = 30_000 

    const cached = patientTestsCache.get(cacheKey)
    const firstKey = `first:tests:${cacheKey}`
    const isFirstCall = !firstLoadByKey.has(firstKey)
    if (!isFirstCall && cached && now - cached.timestamp < CACHE_TTL_MS) {
      return cached.data
    }

    const inflightExisting = patientTestsInflight.get(cacheKey)
    if (inflightExisting) {
      return await inflightExisting
    }

    const inflightPromise = (async () => {
      const data = await apiGet<PatientTest[]>(`/patients/${patientId}/tests`)
      patientTestsCache.set(cacheKey, { timestamp: Date.now(), data })
      if (isFirstCall) firstLoadByKey.add(firstKey)
      return data
    })()

    patientTestsInflight.set(cacheKey, inflightPromise)
    try {
      return await inflightPromise
    } finally {
      patientTestsInflight.delete(cacheKey)
    }
  } catch (e) {
    console.warn('listPatientTests fallback (endpoint missing?):', e)
    return []
  }
}

// Test categories search and patient test creation
export type TestCategory = {
  id: string
  name: string
  testCode?: string | null
  sampleType?: string | null
  description?: string | null
}

export async function searchTestCategories(q: string, limit: number = 20): Promise<TestCategory[]> {
  const params = new URLSearchParams({ q, limit: String(limit) })
  return apiGet<TestCategory[]>(`/patients/00000000-0000-0000-0000-000000000000/test-categories/search?${params.toString()}`)
}

export async function createPatientTest(patientId: string, payload: {
  providerId?: string | null
  appointmentId?: string | null
  consultationId?: string | null
  testCategoryId: string
  resultSummary?: string | null
  abnormalFlags?: Record<string, any> | null
}): Promise<any> {
  // Backend expects snake_case
  const body: any = {
    provider_id: payload.providerId || undefined,
    appointment_id: payload.appointmentId || undefined,
    consultation_id: payload.consultationId || undefined,
    test_category_id: payload.testCategoryId,
    result_summary: payload.resultSummary || undefined,
    abnormal_flags: payload.abnormalFlags || undefined,
  }
  return apiPost<any, any>(`/patients/${patientId}/tests`, body)
}

// Patient reports response uses snake_case (matches backend schema)
export type PatientReport = {
  id: string
  patient_id?: string
  uploaded_by?: string | null
  related_test_id?: string | null
  related_consultation_id?: string | null
  report_type?: string | null
  title?: string | null
  file_url: string
  file_name?: string | null
  file_type?: string | null
  file_size_bytes?: number | null
  checksum_sha256?: string | null
  tags?: string[] | null
  created_at?: string | null
  updated_at?: string | null
}

// Cache + in-flight dedup for patient reports
const patientReportsCache: Map<string, { timestamp: number; data: PatientReport[] }> = new Map()
const patientReportsInflight: Map<string, Promise<PatientReport[]>> = new Map()

export async function listPatientReports(patientId: string): Promise<PatientReport[]> {
  try {
    const cacheKey = String(patientId)
    const now = Date.now()
    const CACHE_TTL_MS = 120_000

    const cached = patientReportsCache.get(cacheKey)
    const firstKey = `first:reports:${cacheKey}`
    const isFirstCall = !firstLoadByKey.has(firstKey)
    if (!isFirstCall && cached && now - cached.timestamp < CACHE_TTL_MS) {
      return cached.data
    }

    const inflightExisting = patientReportsInflight.get(cacheKey)
    if (inflightExisting) return await inflightExisting

    const inflightPromise = (async () => {
      const data = await apiGet<PatientReport[]>(`/patients/${patientId}/reports`)
      patientReportsCache.set(cacheKey, { timestamp: Date.now(), data })
      if (isFirstCall) firstLoadByKey.add(firstKey)
      return data
    })()

    patientReportsInflight.set(cacheKey, inflightPromise)
    try {
      return await inflightPromise
    } finally {
      patientReportsInflight.delete(cacheKey)
    }
  } catch (e) {
    console.warn('listPatientReports fallback (endpoint missing?):', e)
    return []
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
  // Backend expects snake_case keys due to global SNAKE_CASE strategy
  const body = {
    patient_id: payload.patientId,
    plan_name: payload.planName,
    dietary_plan: payload.dietaryPlan,
    exercise_plan: payload.exercisePlan,
    monitoring_schedule: payload.monitoringSchedule,
    created_by: payload.createdBy,
    is_active: payload.isActive,
  }
  return apiPost<HealthPlan, any>(`/health-plans`, body)
}

export async function updateHealthPlan(id: string, payload: Partial<{
  planName: string
  dietaryPlan: Record<string, any>
  exercisePlan: Record<string, any>
  monitoringSchedule: Record<string, any>
  isActive: boolean
}>): Promise<HealthPlan> {
  // Convert to snake_case for backend
  const body: any = {
    plan_name: payload.planName,
    dietary_plan: payload.dietaryPlan,
    exercise_plan: payload.exercisePlan,
    monitoring_schedule: payload.monitoringSchedule,
    is_active: payload.isActive,
  }
  Object.keys(body).forEach((k) => body[k] === undefined && delete body[k])
  return apiPut<HealthPlan, any>(`/health-plans/${id}`, body)
}

export async function listActiveHealthPlans(patientId: string): Promise<HealthPlan[]> {
  // Use query param on the patient listing endpoint to filter active plans
  return apiGet<HealthPlan[]>(`/health-plans/patient/${patientId}?activeOnly=true`)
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
  medicationActive?: boolean
  daysOfWeek?: number[]
  createdAt?: string
  medication?: {
    id: string
    medicationName: string
    dosage: string
    frequency: string
    notes?: string
  }
}

export async function listMedicationReminders(patientId: string, startIso: string, endIso: string): Promise<MedicationReminder[]> {
  const params = new URLSearchParams({ start: startIso, end: endIso })
  // Backend route: /patients/{id}/medication-reminders?start=...&end=...
  const response = await apiGet<any[]>(`/patients/${patientId}/medication-reminders?${params.toString()}`)
  // Transform snake_case to camelCase
  return response.map(reminder => ({
    id: reminder.id,
    medicationId: reminder.medication_id || reminder.medicationId,
    patientId: reminder.patient_id || reminder.patientId,
    scheduledTime: reminder.scheduled_time || reminder.scheduledTime,
    timeOfDay: reminder.time_of_day || reminder.timeOfDay,
    reminderActive: (reminder.is_active !== undefined ? reminder.is_active : reminder.reminder_active) ?? reminder.reminderActive,
    medicationActive: reminder.medication_active !== undefined ? reminder.medication_active : reminder.medicationActive,
    daysOfWeek: reminder.days_of_week || reminder.daysOfWeek,
    createdAt: reminder.created_at || reminder.createdAt,
    medication: reminder.medication ? {
      id: reminder.medication.id,
      medicationName: reminder.medication.medication_name || reminder.medication.medicationName,
      dosage: reminder.medication.dosage,
      frequency: reminder.medication.frequency,
      notes: reminder.medication.notes
    } : undefined
  }))
}

export async function createMedicationReminder(patientId: string, payload: {
  medicationId: string
  scheduledTime: string
  timeOfDay: string
  reminderActive?: boolean
  daysOfWeek?: number[]
}): Promise<MedicationReminder> {
  console.log("API: Creating medication reminder", { patientId, payload })
  // Backend expects snake_case
  const body = {
    medication_id: payload.medicationId,
    scheduled_time: payload.scheduledTime,
    time_of_day: payload.timeOfDay,
    is_active: payload.reminderActive,
    days_of_week: payload.daysOfWeek || [1, 2, 3, 4, 5, 6, 7] // Default to all days
  }
  console.log("API: Sending body to backend:", body)
  try {
    const response = await apiPost<any, any>(`/patients/${patientId}/medication-reminders`, body)
    console.log("API: Backend response:", response)
    // Transform response to camelCase
    const transformed = {
      id: response.id,
      medicationId: response.medication_id || response.medicationId,
      patientId: response.patient_id || response.patientId,
      scheduledTime: response.scheduled_time || response.scheduledTime,
      timeOfDay: response.time_of_day || response.timeOfDay,
      reminderActive: (response.is_active !== undefined ? response.is_active : response.reminder_active) ?? response.reminderActive,
      medicationActive: response.medication_active !== undefined ? response.medication_active : response.medicationActive,
      daysOfWeek: response.days_of_week || response.daysOfWeek,
      createdAt: response.created_at || response.createdAt
    }
    console.log("API: Transformed response:", transformed)
    return transformed
  } catch (error) {
    console.error("API: Error creating reminder:", error)
    throw error
  }
}

export async function toggleMedicationReminder(patientId: string, reminderId: string, active: boolean): Promise<void> {
  await apiPatch<void, any>(`/patients/${patientId}/medication-reminders/${reminderId}`, { is_active: active })
}

export async function getTodaysMedicationSchedule(patientId: string): Promise<MedicationReminder[]> {
  // Backend route: /patients/{id}/medication-reminders/today
  const response = await apiGet<any[]>(`/patients/${patientId}/medication-reminders/today`)
  console.log('Raw API response for today\'s schedule:', response)
  
  // Transform snake_case to camelCase
  return response.map(reminder => ({
    id: reminder.id,
    medicationId: reminder.medication_id || reminder.medicationId,
    patientId: reminder.patient_id || reminder.patientId,
    scheduledTime: reminder.scheduled_time || reminder.scheduledTime,
    timeOfDay: reminder.time_of_day || reminder.timeOfDay,
    reminderActive: reminder.reminder_active !== undefined ? reminder.reminder_active : (reminder.is_active !== undefined ? reminder.is_active : true),
    medicationActive: reminder.medication_active !== undefined ? reminder.medication_active : reminder.medicationActive,
    daysOfWeek: reminder.days_of_week || reminder.daysOfWeek,
    createdAt: reminder.created_at || reminder.createdAt,
    medication: reminder.medication ? {
      id: reminder.medication.id,
      medicationName: reminder.medication.medication_name || reminder.medication.medicationName,
      dosage: reminder.medication.dosage,
      frequency: reminder.medication.frequency,
      notes: reminder.medication.notes
    } : undefined
  }))
}

export async function deleteMedicationReminder(patientId: string, reminderId: string): Promise<void> {
  await apiDelete(`/patients/${patientId}/medication-reminders/${reminderId}`)
}

export async function bulkDisableMedicationReminders(patientId: string, medicationId: string): Promise<number> {
  const res = await apiPost<number, any>(`/patients/${patientId}/medication-reminders/bulk-disable?medicationId=${encodeURIComponent(medicationId)}`)
  return res as unknown as number
}

export async function listRemindersByMedication(patientId: string, medicationId: string): Promise<MedicationReminder[]> {
  console.log("API: Fetching reminders for medication", { patientId, medicationId })
  try {
    const response = await apiGet<any[]>(`/patients/${patientId}/medication-reminders/by-medication?medicationId=${encodeURIComponent(medicationId)}`)
    console.log("API: Raw response from backend:", response)
    // Transform snake_case to camelCase
    const transformed = response.map(reminder => ({
      id: reminder.id,
      medicationId: reminder.medication_id || reminder.medicationId,
      patientId: reminder.patient_id || reminder.patientId,
      scheduledTime: reminder.scheduled_time || reminder.scheduledTime,
      timeOfDay: reminder.time_of_day || reminder.timeOfDay,
      reminderActive: reminder.reminder_active !== undefined ? reminder.reminder_active : reminder.reminderActive,
      medicationActive: reminder.medication_active !== undefined ? reminder.medication_active : reminder.medicationActive,
      daysOfWeek: reminder.days_of_week || reminder.daysOfWeek,
      createdAt: reminder.created_at || reminder.createdAt
    }))
    console.log("API: Transformed reminders:", transformed)
    return transformed
  } catch (error) {
    console.error("API: Error fetching reminders:", error)
    throw error
  }
}

// Medication Adherence Tracking API
export type MedicationTakenLog = {
  id: string
  reminderId: string
  patientId: string
  takenDate: string
  takenTime?: string | null
  wasTaken: boolean
  createdAt: string
  medication?: {
    id: string
    medicationName: string
    dosage: string
    frequency: string
  }
}

export type AdherenceStats = {
  patientId: string
  startDate: string
  endDate: string
  takenCount: number
  totalCount: number
  adherencePercentage: number
}

export async function markMedicationTaken(patientId: string, reminderId: string): Promise<void> {
  return apiPost<void, any>(`/patients/${patientId}/medication-reminders/${reminderId}/mark-taken`)
}

export async function markMedicationMissed(patientId: string, reminderId: string): Promise<void> {
  return apiPost<void, any>(`/patients/${patientId}/medication-reminders/${reminderId}/mark-missed`)
}

export async function getAdherenceStats(patientId: string, startDate?: string, endDate?: string): Promise<AdherenceStats> {
  const params = new URLSearchParams()
  if (startDate) params.append('startDate', startDate)
  if (endDate) params.append('endDate', endDate)
  
  const queryString = params.toString()
  const url = `/patients/${patientId}/medication-reminders/adherence${queryString ? `?${queryString}` : ''}`
  
  return apiGet<AdherenceStats>(url)
}

export async function getTodaysMedicationLog(patientId: string): Promise<MedicationTakenLog[]> {
  const response = await apiGet<any[]>(`/patients/${patientId}/medication-reminders/today-log`)
  return response.map(log => ({
    id: log.id,
    reminderId: log.reminder_id || log.reminderId || log.reminderID || log.id,
    patientId: log.patient_id || log.patientId,
    takenDate: log.taken_date || log.takenDate,
    takenTime: log.taken_time || log.takenTime,
    wasTaken: log.was_taken !== undefined ? log.was_taken : log.wasTaken,
    createdAt: log.created_at || log.createdAt,
    medication: log.medication ? {
      id: log.medication.id,
      medicationName: log.medication.medication_name || log.medication.medicationName,
      dosage: log.medication.dosage,
      frequency: log.medication.frequency
    } : undefined
  }))
}

export async function getMissedMedications(patientId: string): Promise<MedicationTakenLog[]> {
  const response = await apiGet<any[]>(`/patients/${patientId}/medication-reminders/missed`)
  return response.map(log => ({
    id: log.id,
    reminderId: log.reminder_id || log.reminderId || log.reminderID || log.id,
    patientId: log.patient_id || log.patientId,
    takenDate: log.taken_date || log.takenDate,
    takenTime: log.taken_time || log.takenTime,
    wasTaken: log.was_taken !== undefined ? log.was_taken : log.wasTaken,
    createdAt: log.created_at || log.createdAt,
    medication: log.medication ? {
      id: log.medication.id,
      medicationName: log.medication.medication_name || log.medication.medicationName,
      dosage: log.medication.dosage,
      frequency: log.medication.frequency
    } : undefined
  }))
}

// Notification history API
export type NotificationHistory = {
  id: string
  userId: string
  notificationId: string
  type: string
  title: string
  message: string
  deliveryMethod: string
  deliveryStatus: string
  sentAt: string
  deliveredAt?: string
  failedReason?: string
}

export async function getNotificationHistory(
  patientId: string, 
  startDate?: string, 
  endDate?: string
): Promise<NotificationHistory[]> {
  const params = new URLSearchParams()
  if (startDate) params.append('startDate', startDate)
  if (endDate) params.append('endDate', endDate)
  
  const response = await apiGet<any[]>(`/patients/${patientId}/medication-reminders/notification-history?${params.toString()}`)
  return response.map(notification => ({
    id: notification.id,
    userId: notification.user_id || notification.userId,
    notificationId: notification.notification_id || notification.notificationId,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    deliveryMethod: notification.delivery_method || notification.deliveryMethod,
    deliveryStatus: notification.delivery_status || notification.deliveryStatus,
    sentAt: notification.sent_at || notification.sentAt,
    deliveredAt: notification.delivered_at || notification.deliveredAt,
    failedReason: notification.failed_reason || notification.failedReason
  }))
}

// ========================================
// PROFILE IMAGE MANAGEMENT
// ========================================

// Upload a profile image for the current user (no authentication required)
export async function uploadProfileImage(file: File): Promise<{ profile_url: string }> {
  try {
    // Get user ID from stored user data instead of using authentication
    const storedUser = localStorage.getItem("uthsorgo_user")
    if (!storedUser) {
      throw new Error('User not found. Please log in again.')
    }
    
    const user = JSON.parse(storedUser)
    const userId = user.id || user.user_id
    
    if (!userId) {
      throw new Error('User ID not found. Please log in again.')
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('userId', userId) // Send user ID in form data

    // Make the request without authentication - backend should handle user identification via userId
    const response = await fetch(`${DEFAULT_BASE_URL}/users/profile/image`, {
      method: 'POST',
      body: formData,
      credentials: 'include' // Include cookies for better session handling
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Profile image upload failed: ${response.status} ${errorText}`)
    }

    const result = await response.json()
    // Backend returns full UserResponse; prefer snake_case key if present
    const profile_url = (result?.profile_url || result?.profileUrl) as string | undefined
    if (!profile_url) {
      // Fallback: try to fetch signed URL path for immediate use
      try {
        const response = await fetch(`${DEFAULT_BASE_URL}/users/profile/image/signed-url`, {
          method: 'GET',
          credentials: 'include'
        })
        if (response.ok) {
          const signed = await response.json()
          const url = signed?.urlPath ? `${DEFAULT_BASE_URL}${signed.urlPath}` : undefined
          if (url) return { profile_url: url }
        }
      } catch {}
      throw new Error('Upload succeeded but profile URL missing in response')
    }
    return { profile_url }
  } catch (error) {
    console.error('Error uploading profile image:', error)
    throw error
  }
}

// Get profile image URL for a specific user (public endpoint, no authentication required)
export async function getUserProfileImageUrl(userId: string): Promise<string | null> {
  try {
    // Make direct fetch request without authentication
    const response = await fetch(`${DEFAULT_BASE_URL}/users/${userId}/profile/image/url`, {
      method: 'GET',
      credentials: 'include'
    })
    
    if (!response.ok) {
      console.warn(`Failed to get profile image URL for user ${userId}: ${response.status}`)
      return null
    }
    
    const res = await response.json()
    return (res as any)?.profile_url ?? (res as any)?.profileUrl ?? null
  } catch (error) {
    console.warn(`Error getting profile image URL for user ${userId}:`, error)
    return null
  }
}

// Build public profile image URL
export function buildUserProfileImageUrl(userId: string, filenameOrFullUrl?: string | null): string | null {
  // If full URL was provided from DB, return it; else build proxy path that streams from storage
  if (filenameOrFullUrl && (/^https?:\/\//i).test(filenameOrFullUrl)) return filenameOrFullUrl
  if (!filenameOrFullUrl) return null
  const filename = filenameOrFullUrl.split('/').pop() || filenameOrFullUrl
  return `${DEFAULT_BASE_URL}/users/profile/image/file/${encodeURIComponent(filename)}?userId=${encodeURIComponent(userId)}`
}

// Update profile URL for current user
export async function setOwnProfileImageUrl(profile_url: string | null): Promise<{ profile_url?: string } & Record<string, any>> {
  const body: any = { profile_url }
  return apiPut(`/users/profile/image/url`, body)
}

// Clear profile image URL for current user
export async function clearOwnProfileImageUrl(): Promise<void> {
  return apiDelete(`/users/profile/image/url`)
}

// Admin: Set profile image URL for any user
export async function adminSetUserProfileImageUrl(userId: string, profile_url: string | null): Promise<{ profile_url?: string } & Record<string, any>> {
  const body: any = { profile_url }
  return apiPut(`/users/${userId}/profile/image/url`, body)
}

// Admin: Clear profile image URL for any user
export async function adminClearUserProfileImageUrl(userId: string): Promise<void> {
  return apiDelete(`/users/${userId}/profile/image/url`)
}

// ========================================
// PATIENT REPORT MANAGEMENT
// ========================================

// Upload a patient report (simple upload without AI analysis)
export async function uploadPatientReport(
  patientId: string,
  file: File,
  testId?: string,
  consultationId?: string,
  title?: string
): Promise<PatientReport> {
  try {
    const formData = new FormData()
    formData.append('file', file)
    if (testId) formData.append('testId', testId)
    if (consultationId) formData.append('consultationId', consultationId)
    if (title) formData.append('title', title)

    // Try to get token with enhanced fallback mechanisms
    const token = await getAccessToken()
    if (!token) {
      console.error('Failed to retrieve authentication token for patient report upload')
      
      // Try with a fresh session from supabase directly as a last resort
      try {
        const { data: freshSession } = await supabase.auth.getSession()
        const freshToken = freshSession?.session?.access_token
        if (freshToken) {
          // Use the fresh token
          const response = await fetch(`${DEFAULT_BASE_URL}/patients/${patientId}/reports`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${freshToken}` },
            body: formData,
            credentials: 'include'
          })
          
          if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Upload failed: ${response.status} ${errorText}`)
          }
          
          const report = await response.json()
          return report as PatientReport
        } else {
          throw new Error('No authentication token available - please try logging out and back in')
        }
      } catch (sessionError) {
        console.error('Session refresh attempt failed:', sessionError)
        throw new Error('No authentication token available - please try logging out and back in')
      }
    }

    // Make the request with the token - this is the simple upload without AI analysis
    const response = await fetch(`${DEFAULT_BASE_URL}/patients/${patientId}/reports`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData,
      credentials: 'include' // Include cookies for better session handling
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Upload failed: ${response.status} ${errorText}`)
    }

    const report = await response.json()
    return report as PatientReport
  } catch (error) {
    console.error('Error uploading patient report:', error)
    throw error
  }
}

// Delete a patient report
export async function deletePatientReport(patientId: string, reportId: string): Promise<void> {
  try {
    await apiDelete(`/patients/${patientId}/reports/${reportId}`)
  } catch (error) {
    console.error('Error deleting patient report:', error)
    throw error
  }
}

// Get a specific patient report
export async function getPatientReport(patientId: string, reportId: string): Promise<PatientReport> {
  return apiGet<PatientReport>(`/patients/${patientId}/reports/${reportId}`)
}

// AI Test Analysis Types
export type AITestAnalysis = {
  testName?: string
  summary?: string
  abnormalFindings?: string[]
  recommendations?: string[]
  requiresAttention?: boolean
  processedPages?: number
  testResults?: any[]
}

export type AnalysisResponse = {
  reportId: string
  testId: string
  file_url: string
  aiAnalysis: AITestAnalysis
  success: boolean
  message: string
}

// Upload and analyze a patient report with AI
export async function uploadAndAnalyzeTestReport(
  patientId: string,
  file: File,
  testId?: string,
  consultationId?: string,
  title?: string,
  testCategory?: string
): Promise<AnalysisResponse> {
  try {
    const formData = new FormData()
    formData.append('file', file)
    if (testId) formData.append('testId', testId)
    if (consultationId) formData.append('consultationId', consultationId)
    if (title) formData.append('title', title)
    if (testCategory) formData.append('testCategory', testCategory)

    // Try to get token with enhanced fallback mechanisms
    const token = await getAccessToken()
    if (!token) {
      console.error('Failed to retrieve authentication token for test report upload with AI analysis')
      
      // Try with a fresh session from supabase directly as a last resort
      try {
        const { data: freshSession } = await supabase.auth.getSession()
        const freshToken = freshSession?.session?.access_token
        if (freshToken) {
          // Use the fresh token
          const response = await fetch(`${DEFAULT_BASE_URL}/patients/${patientId}/reports/analyze`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${freshToken}` },
            body: formData,
            credentials: 'include'
          })
          
          if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`AI analysis failed: ${response.status} ${errorText}`)
          }
          
          const result = await response.json()
          return result as AnalysisResponse
        } else {
          throw new Error('No authentication token available - please try logging out and back in')
        }
      } catch (sessionError) {
        console.error('Session refresh attempt failed:', sessionError)
        throw new Error('No authentication token available - please try logging out and back in')
      }
    }

    // Make the request with the token - this endpoint includes AI analysis
    const response = await fetch(`${DEFAULT_BASE_URL}/patients/${patientId}/reports/analyze`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData,
      credentials: 'include' // Include cookies for better session handling
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`AI analysis failed: ${response.status} ${errorText}`)
    }

    const result = await response.json()
    return result as AnalysisResponse
  } catch (error) {
    console.error('Error uploading and analyzing test report:', error)
    throw error
  }
}

// AI: Flashcards generation
export type GeneratedFlashcard = {
  id: string
  question: string
  answer: string
  category: string
  difficulty: 'easy' | 'medium' | 'hard'
  tags: string[]
}

export async function generateAIFlashcards(params: {
  prompt: string
  category?: string
  difficulty?: 'easy' | 'medium' | 'hard'
  count?: number
}): Promise<GeneratedFlashcard[]> {
  // Proxy via Next.js rewrite to AI service
  const response = await fetch(`/ai/flashcards/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: params.prompt,
      category: params.category ?? 'General Medicine',
      difficulty: params.difficulty ?? 'medium',
      count: params.count ?? 1,
    }),
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`AI flashcards failed: ${response.status} ${text}`)
  }
  const data = await response.json()
  const cards = (data?.cards ?? []) as GeneratedFlashcard[]
  return cards
}

// Admin System Management API functions
export async function getEmergencyAlerts(page: number = 0, size: number = 50): Promise<any[]> {
  return apiGet<any[]>(`/admin/system/emergency-alerts?page=${page}&size=${size}`)
}

export async function getNotifications(page: number = 0, size: number = 50): Promise<any[]> {
  return apiGet<any[]>(`/admin/system/notifications?page=${page}&size=${size}`)
}

export async function getSystemHealth(): Promise<any> {
  return apiGet<any>("/admin/system/health")
}

export async function getSystemStatistics(): Promise<any> {
  return apiGet<any>("/admin/system/statistics")
}

export async function resolveEmergencyAlert(alertId: string, resolvedBy: string): Promise<any> {
  return apiPost<any, any>(`/admin/system/emergency-alerts/${alertId}/resolve?resolvedBy=${encodeURIComponent(resolvedBy)}`)
}

export async function markNotificationAsRead(notificationId: string): Promise<any> {
  return apiPost<any, any>(`/admin/system/notifications/${notificationId}/read`)
}

// Admin Profile Management API functions
export type AdminProfile = {
  id: string
  email: string
  name: string
  phone?: string | null
  role: string
  is_active: boolean
  profile_url?: string | null
  created_at: string
  updated_at: string
  access_level: string
  department?: string | null
  permissions?: Record<string, any> | null
  display_title: string
  is_super_admin: boolean
  can_manage_users: boolean
  can_view_reports: boolean
  can_manage_settings: boolean
  can_access_patient_data: boolean
  can_manage_providers: boolean
  is_profile_complete: boolean
}

export type AdminProfileUpdate = {
  name?: string
  phone?: string | null
  access_level?: string
  department?: string | null
  permissions?: Record<string, any> | null
}

export type AdminStatistics = {
  account_created: string
  last_updated: string
  access_level: string
  department?: string | null
  is_super_admin: boolean
  permissions_count: number
  profile_completion: number
  capabilities: {
    can_manage_users: boolean
    can_view_reports: boolean
    can_manage_settings: boolean
    can_access_patient_data: boolean
    can_manage_providers: boolean
  }
}

export async function getAdminProfile(): Promise<AdminProfile> {
  return apiGet<AdminProfile>("/admin/profile")
}

export async function updateAdminProfile(profileData: AdminProfileUpdate): Promise<{ success: boolean; message: string; profile: AdminProfile }> {
  return apiPut<{ success: boolean; message: string; profile: AdminProfile }, AdminProfileUpdate>("/admin/profile", profileData)
}

export async function updateAdminPermissions(permissions: Record<string, any>): Promise<{ success: boolean; message: string; permissions: Record<string, any> }> {
  return apiPut<{ success: boolean; message: string; permissions: Record<string, any> }, { permissions: Record<string, any> }>("/admin/profile/permissions", { permissions })
}

export async function getAdminStatistics(): Promise<AdminStatistics> {
  return apiGet<AdminStatistics>("/admin/profile/statistics")
}

// ========================================
// FILE UPLOAD UTILITIES
// ========================================

export type UploadProgress = {
  status: 'pending' | 'uploading' | 'processing' | 'retrying' | 'retry_pending' | 'completed' | 'failed'
  progress: number
  retries?: number
  error?: string
}

export interface UploadOptions {
  maxRetries?: number
  retryDelay?: number
  maxConcurrent?: number
  timeout?: number
}

export interface UploadItem {
  file: File
  id: string
  folderId?: string
}

export async function uploadFiles(
  items: UploadItem[],
  onProgress: (fileId: string, progress: UploadProgress) => void,
  options: UploadOptions = {}
): Promise<{ success: boolean; error?: string }> {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    maxConcurrent = 5,
    timeout = 60000
  } = options

  try {
    const token = await getAccessToken()
    if (!token) {
      throw new Error('No authentication token available')
    }

    // Process files with concurrency control
    const results = await Promise.allSettled(
      items.map(async (item) => {
        let retries = 0
        let lastError: Error | null = null

        while (retries <= maxRetries) {
          try {
            onProgress(item.id, { status: 'uploading', progress: 0, retries })

            const formData = new FormData()
            formData.append('file', item.file)
            if (item.folderId) {
              formData.append('folderId', item.folderId)
            }

            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), timeout)

            const response = await fetch(`${DEFAULT_BASE_URL}/files/upload`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`
              },
              body: formData,
              signal: controller.signal,
              credentials: 'include'
            })

            clearTimeout(timeoutId)

            if (!response.ok) {
              const errorText = await response.text()
              throw new Error(`Upload failed: ${response.status} ${errorText}`)
            }

            // Simulate progress updates
            for (let progress = 0; progress <= 100; progress += 20) {
              onProgress(item.id, { status: 'processing', progress, retries })
              await new Promise(resolve => setTimeout(resolve, 100))
            }

            onProgress(item.id, { status: 'completed', progress: 100, retries })
            return { success: true }

          } catch (error) {
            lastError = error instanceof Error ? error : new Error('Upload failed')
            retries++

            if (retries <= maxRetries) {
              onProgress(item.id, { status: 'retrying', progress: 0, retries, error: lastError.message })
              await new Promise(resolve => setTimeout(resolve, retryDelay))
            } else {
              onProgress(item.id, { status: 'failed', progress: 0, retries, error: lastError.message })
              throw lastError
            }
          }
        }

        throw lastError || new Error('Upload failed after all retries')
      })
    )

    const failedCount = results.filter(result => result.status === 'rejected').length
    const successCount = results.length - failedCount

    if (failedCount === 0) {
      return { success: true }
    } else if (successCount > 0) {
      return { success: false, error: `${failedCount} file(s) failed to upload` }
    } else {
      return { success: false, error: 'All files failed to upload' }
    }

  } catch (error) {
    console.error('Upload error:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Upload failed' 
    }
  }
}

