// Type definition for patient profile data based on PatientProfileResponse
export interface PatientProfile {
  // Base user fields
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role?: string;
  is_active?: boolean;
  created_at?: string;
  
  // Patient-specific fields
  dateOfBirth?: string | null;
  age?: number | null;
  gender?: string | null;
  bloodType?: string | null;
  allergies?: string[];
  height?: number | string | null;
  weight?: number | string | null;
  occupation?: string | null;
  maritalStatus?: string | null;
  address?: string | null;
  
  // Complex fields
  emergencyContact?: {
    name: string;
    email?: string;
    phone: string;
  };
  
  medicalHistory?: {
    surgeries: string[];
    conditions: string[];
    medications: string[];
  };
  
  // From health_plans table (if linked)
  dietary_plan?: string | null;
  exercise_plan?: string | null;
  monitoring_schedule?: string | null;
  
  // Additional fields not in backend yet
  insurance_provider?: string | null;
  insurance_number?: string | null;
}
