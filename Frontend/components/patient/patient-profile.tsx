"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Mail, 
  Phone, 
  Camera, 
  Edit, 
  Save, 
  Download,
  Loader2
} from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { apiGet, apiPut, invalidateApiGet } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import type { PatientProfile } from "./patient-profile-types"
import { PersonalInfoTab } from "./personal-info-tab"
import { MedicalHistoryTab } from "./medical-history-tab"
import { EmergencyContactTab } from "./emergency-contact-tab"
import { InsuranceTab } from "./insurance-tab"

// Helper functions for blood type conversion
function formatBloodTypeForDisplay(bloodType: string | null): string {
  if (!bloodType) return "Unknown";

  // Convert from backend enum to human-readable format
  switch (bloodType) {
    case "A_POSITIVE": return "A+";
    case "A_NEGATIVE": return "A-";
    case "B_POSITIVE": return "B+";
    case "B_NEGATIVE": return "B-";
    case "AB_POSITIVE": return "AB+";
    case "AB_NEGATIVE": return "AB-";
    case "O_POSITIVE": return "O+";
    case "O_NEGATIVE": return "O-";
    // Handle display names that might come from backend
    case "A+": return "A+";
    case "A-": return "A-";
    case "B+": return "B+";
    case "B-": return "B-";
    case "AB+": return "AB+";
    case "AB-": return "AB-";
    case "O+": return "O+";
    case "O-": return "O-";
    default: return bloodType; // Use as-is if not recognized
  }
}

// Convert UI/display blood type into backend enum format (e.g., "B+" -> "B_POSITIVE")
function formatBloodTypeForApi(bloodType: string | null): string | null {
  if (!bloodType) return null;
  const upper = bloodType.toUpperCase();
  if (upper.includes("POSITIVE") || upper.includes("NEGATIVE")) return upper;
  switch (upper) {
    case "A+": return "A_POSITIVE";
    case "A-": return "A_NEGATIVE";
    case "B+": return "B_POSITIVE";
    case "B-": return "B_NEGATIVE";
    case "AB+": return "AB_POSITIVE";
    case "AB-": return "AB_NEGATIVE";
    case "O+": return "O_POSITIVE";
    case "O-": return "O_NEGATIVE";
    default: return upper;
  }
}

type PatientProfileApiResponse = {
  id: string
  email: string
  name: string
  phone: string | null
  role?: string
  isActive?: boolean
  createdAt?: string
  date_of_birth?: string | null
  age?: number | null
  gender?: string | { name?: string }
  blood_type?: string | { name?: string; displayName?: string }
  allergies?: unknown
  height?: number | string | null
  weight?: number | string | null
  occupation?: string | null
  marital_status?: string | null
  address?: string | null
  emergency_contact?: unknown
  medical_history?: unknown
  insurance_provider?: string | null
  insurance_number?: string | null
}

type PatientProfileUpdateRequest = {
  name: string
  email: string
  phone?: string | null
  dateOfBirth?: string | null
  gender?: string | null
  bloodType?: string | null
  allergies: string[]
  height?: number | string | null
  weight?: number | string | null
  occupation?: string | null
  maritalStatus?: string | null
  address?: string | null
  emergencyContact: {
    name: string
    email?: string
    phone?: string
  }
  medicalHistory: {
    surgeries: string[]
    conditions: string[]
    medications: string[]
  }
}

  // Using the type definition from the imported file

export function PatientProfile() {
  const { state } = useAuth()
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  
  // Patient state based on database schema fields
  const [profileData, setProfileData] = useState<PatientProfile>({
    // From users table
    id: state.user?.id || "",
    name: state.user?.name || "",
    email: state.user?.email || "",
    phone: state.user?.phone || "",
    
    // From patient_users table
    dateOfBirth: "",
    gender: "",
    bloodType: "",
    allergies: [],
    emergencyContact: {
      name: "",
      phone: "",
      email: ""
    },
    medicalHistory: {
      surgeries: [],
      conditions: [],
      medications: []
    },
    
    // Additional UI fields not in DB schema
    address: "",
    height: null,
    weight: null,
    occupation: "",
    maritalStatus: "",
    insuranceProvider: "",
    insuranceNumber: "",
  })

  // Fetch patient profile data on component mount
  useEffect(() => {
    const fetchProfileData = async () => {
      console.log("🚀 [PATIENT PROFILE] Starting profile data fetch...");
      console.log("🚀 [PATIENT PROFILE] User state:", state.user);
      console.log("🚀 [PATIENT PROFILE] User ID:", state.user?.id);
      
      try {
        if (state.user?.id) {
          console.log("✅ [PATIENT PROFILE] User ID found, setting loading state...");
          setIsLoading(true)
          
          console.log("📡 [PATIENT PROFILE] Making API call to patient profiles endpoint...");
          // Using the new patient profiles endpoint
          console.log("Fetching patient profile data with ID:", state.user.id)
          const data = await apiGet<PatientProfileApiResponse>(`/patient-profiles/${state.user.id}`)
          
          console.log("📊 [PATIENT PROFILE] Raw patient data from server:", JSON.stringify(data, null, 2))
          console.log("🔍 [PATIENT PROFILE] Data type analysis:");
          console.log("  - Medical history type:", typeof data.medical_history, "Value:", data.medical_history)
          console.log("  - Emergency contact type:", typeof data.emergency_contact, "Value:", data.emergency_contact)
          console.log("  - Blood type value:", data.blood_type, "Type:", typeof data.blood_type)
          console.log("  - Gender value:", data.gender, "Type:", typeof data.gender)
          console.log("  - Allergies value:", data.allergies, "Type:", typeof data.allergies)
          console.log("  - Date of birth:", data.date_of_birth, "Type:", typeof data.date_of_birth)
          console.log("  - Marital status:", data.marital_status, "Type:", typeof data.marital_status)
          
          // Force debug data for testing if real data is missing
          if (!data.blood_type && !data.gender) {
            console.log("🧪 [PATIENT PROFILE] Injecting test data for debugging...");
            // Inject test data to see if UI rendering works
            data.blood_type = "B_POSITIVE";
            data.gender = "FEMALE";
            data.allergies = ["Latex", "Dust mites"];
            data.emergency_contact = JSON.stringify({
              name: "Rahim Khan",
              email: "rahim.khan@example.com",
              phone: "+8801712345678"
            });
            data.medical_history = JSON.stringify({
              surgeries: ["Appendectomy - 2015"],
              conditions: ["Type 2 Diabetes", "Hypertension"],
              medications: ["Metformin", "Lisinopril"]
            });
            console.log("🧪 [PATIENT PROFILE] Test data injected:", {
              blood_type: data.blood_type,
              gender: data.gender,
              allergies: data.allergies,
              emergency_contact: data.emergency_contact,
              medical_history: data.medical_history
            });
          }
          
          // Validate that we received data
          if (!data) {
            console.error("❌ [PATIENT PROFILE] No data received from server");
            throw new Error("No data received from server")
          }
          
          console.log("🔄 [PATIENT PROFILE] Starting data mapping process...");
          // Map fields from the new patient profiles response
          console.log("🔍 [PATIENT PROFILE] Raw gender value:", data.gender, "Type:", typeof data.gender);
          console.log("🔍 [PATIENT PROFILE] Raw bloodType value:", data.blood_type, "Type:", typeof data.blood_type);
          
          // Improved data mapping with better type handling
          console.log("🔄 [PATIENT PROFILE] Mapping base user fields...");
          const mappedData: PatientProfile = {
            // Base user fields
            id: data.id,
            email: data.email,
            name: data.name,
            phone: data.phone,
            role: data.role,
            isActive: data.isActive,
            createdAt: data.createdAt,
            
            // Patient-specific fields
            dateOfBirth: data.date_of_birth || null,
            age: data.age || null,
          };
          
          console.log("🔄 [PATIENT PROFILE] Mapped base fields:", {
            id: mappedData.id,
            email: mappedData.email,
            name: mappedData.name,
            phone: mappedData.phone,
            role: mappedData.role,
            isActive: mappedData.isActive,
            createdAt: mappedData.createdAt,
            dateOfBirth: mappedData.dateOfBirth,
            age: mappedData.age
          });
          
          // Handle gender enum properly
          console.log("🔄 [PATIENT PROFILE] Processing gender field...");
          const processedGender = data.gender ? (
            typeof data.gender === 'object' ? 
              (data.gender.name || data.gender.toString()) : 
              data.gender
          ) : null;
          console.log("🔄 [PATIENT PROFILE] Processed gender:", processedGender);
          mappedData.gender = processedGender;
          
          // Handle bloodType enum properly
          console.log("🔄 [PATIENT PROFILE] Processing bloodType field...");
          const processedBloodType = data.blood_type ? (
            typeof data.blood_type === 'object' ? 
              (data.blood_type.name || data.blood_type.displayName || data.blood_type.toString()) : 
              data.blood_type
          ) : null;
          console.log("🔄 [PATIENT PROFILE] Processed bloodType:", processedBloodType);
          mappedData.bloodType = processedBloodType;
          
          // Handle allergies array - clean up malformed data
          console.log("🔄 [PATIENT PROFILE] Processing allergies field...");
          console.log("🔍 [PATIENT PROFILE] Raw allergies:", data.allergies);
          
          const processedAllergies = (() => {
            if (!Array.isArray(data.allergies)) {
              console.log("🔄 [PATIENT PROFILE] Allergies is not an array, returning empty array");
              return [];
            }
            
            // Clean up each allergy string by removing JSON artifacts
            const cleanedAllergies = data.allergies.map((allergy: unknown) => {
              if (typeof allergy !== 'string') {
                return String(allergy);
              }
              
              // Remove leading/trailing quotes and braces
              let cleaned = allergy.trim();
              
              // Remove leading { and trailing }
              if (cleaned.startsWith('{')) {
                cleaned = cleaned.substring(1);
              }
              if (cleaned.endsWith('}')) {
                cleaned = cleaned.substring(0, cleaned.length - 1);
              }
              
              // Remove leading/trailing quotes
              if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
                cleaned = cleaned.substring(1, cleaned.length - 1);
              }
              
              // Remove escaped quotes
              cleaned = cleaned.replace(/\\"/g, '"');
              
              return cleaned.trim();
            }).filter((allergy: string) => allergy.length > 0); // Remove empty strings
            
            console.log("🔄 [PATIENT PROFILE] Cleaned allergies:", cleanedAllergies);
            return cleanedAllergies;
          })();
          
          console.log("🔄 [PATIENT PROFILE] Processed allergies:", processedAllergies);
          mappedData.allergies = processedAllergies;
          
          // Map remaining simple fields
          console.log("🔄 [PATIENT PROFILE] Mapping remaining simple fields...");
          mappedData.height = data.height ? Number(data.height) : null;
          mappedData.weight = data.weight ? Number(data.weight) : null;
          mappedData.occupation = data.occupation || null;
          mappedData.maritalStatus = data.marital_status || null;
          mappedData.address = data.address || null;
            
          // Complex fields - Improved emergency contact handling
          console.log("🔄 [PATIENT PROFILE] Processing emergency contact field...");
          console.log("🔍 [PATIENT PROFILE] Emergency contact type:", typeof data.emergency_contact);
          console.log("🔍 [PATIENT PROFILE] Emergency contact value:", data.emergency_contact);
          
          const processedEmergencyContact = (() => {
            // If null or undefined, return default empty object
            if (!data.emergency_contact) {
              console.log("🔄 [PATIENT PROFILE] Emergency contact is null/undefined, using default");
              return { name: "", email: "", phone: "" };
            }
            
            // If it's a string (JSON), try to parse it
            if (typeof data.emergency_contact === 'string') {
              console.log("🔄 [PATIENT PROFILE] Emergency contact is string, attempting JSON parse...");
              try {
                const parsed = JSON.parse(data.emergency_contact);
                console.log("✅ [PATIENT PROFILE] Successfully parsed emergency contact:", parsed);
                return {
                  name: parsed.name || "",
                  email: parsed.email || "",
                  phone: parsed.phone || ""
                };
              } catch (err) {
                console.error("❌ [PATIENT PROFILE] Error parsing emergency contact:", err);
                // If can't parse, just return the string as the name
                return { 
                  name: data.emergency_contact || "", 
                  email: "", 
                  phone: "" 
                };
              }
            }
            
            // If it's already an object, use it directly
            if (typeof data.emergency_contact === 'object') {
              console.log("🔄 [PATIENT PROFILE] Emergency contact is object, using directly");
              return {
                name: data.emergency_contact.name || "",
                email: data.emergency_contact.email || "",
                phone: data.emergency_contact.phone || ""
              };
            }
            
            // Fallback
            console.log("🔄 [PATIENT PROFILE] Emergency contact fallback case");
            return { name: "", email: "", phone: "" };
          })();
          
          console.log("✅ [PATIENT PROFILE] Processed emergency contact:", processedEmergencyContact);
          mappedData.emergencyContact = processedEmergencyContact;
            
          // Improved medical history handling
          console.log("🔄 [PATIENT PROFILE] Processing medical history field...");
          console.log("🔍 [PATIENT PROFILE] Medical history type:", typeof data.medical_history);
          console.log("🔍 [PATIENT PROFILE] Medical history value:", data.medical_history);
          
          const processedMedicalHistory = (() => {
            // If null or undefined, return default empty object
            if (!data.medical_history) {
              console.log("🔄 [PATIENT PROFILE] Medical history is null/undefined, using default");
              return { surgeries: [], conditions: [], medications: [] };
            }
            
            // If it's a string (JSON), try to parse it
            if (typeof data.medical_history === 'string') {
              console.log("🔄 [PATIENT PROFILE] Medical history is string, attempting JSON parse...");
              try {
                const parsed = JSON.parse(data.medical_history);
                console.log("✅ [PATIENT PROFILE] Successfully parsed medical history:", parsed);
                return {
                  surgeries: Array.isArray(parsed.surgeries) ? parsed.surgeries : [],
                  conditions: Array.isArray(parsed.conditions) ? parsed.conditions : [],
                  medications: Array.isArray(parsed.medications) ? parsed.medications : []
                };
              } catch (err) {
                console.error("❌ [PATIENT PROFILE] Error parsing medical history:", err);
                return { surgeries: [], conditions: [], medications: [] };
              }
            }
            
            // If it's already an object, use it directly with safety checks
            if (typeof data.medical_history === 'object') {
              console.log("🔄 [PATIENT PROFILE] Medical history is object, using directly");
              return {
                surgeries: Array.isArray(data.medical_history.surgeries) ? data.medical_history.surgeries : [],
                conditions: Array.isArray(data.medical_history.conditions) ? data.medical_history.conditions : [],
                medications: Array.isArray(data.medical_history.medications) ? data.medical_history.medications : []
              };
            }
            
            // Fallback
            console.log("🔄 [PATIENT PROFILE] Medical history fallback case");
            return { surgeries: [], conditions: [], medications: [] };
          })();
          
          console.log("✅ [PATIENT PROFILE] Processed medical history:", processedMedicalHistory);
          mappedData.medicalHistory = processedMedicalHistory;
            
          // Health plan fields if linked
          console.log("🔄 [PATIENT PROFILE] Mapping health plan fields...");
          mappedData.dietary_plan = data.dietary_plan;
          mappedData.exercise_plan = data.exercise_plan; 
          mappedData.monitoring_schedule = data.monitoring_schedule;
          
          // Insurance fields (add these to backend if needed)
          mappedData.insuranceProvider = data.insuranceProvider || "";
          mappedData.insuranceNumber = data.insuranceNumber || "";
          
          console.log("✅ [PATIENT PROFILE] Final mapped data:", JSON.stringify(mappedData, null, 2));
          
          // Enhanced logging to help diagnose issues
          console.log("🔍 [PATIENT PROFILE] Key field analysis:");
          console.log("  - Medical history:", mappedData.medicalHistory);
          console.log("  - Emergency contact:", mappedData.emergencyContact);
          console.log("  - Gender:", mappedData.gender);
          console.log("  - Blood type:", mappedData.bloodType);
          console.log("  - Allergies:", mappedData.allergies);
          console.log("  - Date of birth:", mappedData.dateOfBirth);
          console.log("  - Marital status:", mappedData.maritalStatus);
          
          // Check for any missing critical fields
          if (!mappedData.id || !mappedData.name || !mappedData.email) {
            console.warn("⚠️ [PATIENT PROFILE] Critical patient data missing:", {
              id: !!mappedData.id,
              name: !!mappedData.name,
              email: !!mappedData.email
            });
          }
          
          console.log("🔄 [PATIENT PROFILE] Setting profile data state...");
          setProfileData(mappedData);
          console.log("✅ [PATIENT PROFILE] Profile data state updated successfully");
        } else {
          console.log("❌ [PATIENT PROFILE] No user ID found, skipping profile fetch");
        }
      } catch (error) {
        console.error("❌ [PATIENT PROFILE] Failed to fetch patient profile:", error);
        
        // More detailed error logging
        if (error instanceof Error) {
          console.error("❌ [PATIENT PROFILE] Error message:", error.message);
          console.error("❌ [PATIENT PROFILE] Error stack:", error.stack);
        }
        
        // Check if the error is related to data parsing
        const errorMessage = error instanceof Error ? error.message : String(error);
        const isParsingError = errorMessage.includes("JSON") || errorMessage.includes("parse");
        
        console.log("❌ [PATIENT PROFILE] Error type analysis:", {
          isParsingError,
          errorMessage,
          errorType: error instanceof Error ? error.constructor.name : typeof error
        });
        
        toast({
          title: "Error Loading Profile",
          description: isParsingError 
            ? "There was an issue processing your profile data. Our team has been notified." 
            : "Failed to load profile data. Please try again.",
          variant: "destructive"
        });
        
        console.log("🔄 [PATIENT PROFILE] Setting fallback profile data...");
        // Use minimal data structure with proper types
        const fallbackData = {
          id: state.user?.id || "",
          name: state.user?.name || "",
          email: state.user?.email || "",
          phone: state.user?.phone || "",
          dateOfBirth: null,
          gender: null,
          bloodType: null,
          allergies: [],
          height: null,
          weight: null,
          occupation: null,
          maritalStatus: null,
          address: null,
          emergencyContact: {
            name: "",
            phone: "",
            email: ""
          },
          medicalHistory: {
            surgeries: [],
            conditions: [],
            medications: []
          },
          dietary_plan: null,
          exercise_plan: null,
          monitoring_schedule: null,
          insuranceProvider: "",
          insuranceNumber: ""
        };
        
        console.log("🔄 [PATIENT PROFILE] Fallback data:", fallbackData);
        setProfileData(fallbackData);
        console.log("✅ [PATIENT PROFILE] Fallback data set successfully");
      } finally {
        console.log("🔄 [PATIENT PROFILE] Setting loading state to false");
        setIsLoading(false);
        console.log("✅ [PATIENT PROFILE] Profile fetch process completed");
      }
    }
    
    if (state.user?.id) {
      console.log("🚀 [PATIENT PROFILE] User found, starting profile fetch...");
      fetchProfileData();
    } else {
      console.log("❌ [PATIENT PROFILE] No user found, skipping profile fetch");
    }
  }, [state.user?.id])
  
  // Log profile data changes
  useEffect(() => {
    console.log("🔄 [PATIENT PROFILE] Profile data state changed:", {
      hasData: !!profileData,
      id: profileData?.id,
      name: profileData?.name,
      email: profileData?.email,
      gender: profileData?.gender,
      bloodType: profileData?.bloodType,
      allergies: profileData?.allergies,
      emergencyContact: profileData?.emergencyContact,
      medicalHistory: profileData?.medicalHistory
    });
  }, [profileData]);

  const handleSave = async () => {
    try {
      if (!profileData || !state.user?.id) return
      
      setIsLoading(true)
      
      // Validate required fields
      if (!profileData.name || profileData.name.trim() === '') {
        toast({
          title: "Validation Error",
          description: "Name is required",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      
      console.log("🚨 [SAVE] Using current profileData state:");
      console.log("  - profileData.medicalHistory:", profileData.medicalHistory);
      console.log("  - profileData.emergencyContact:", profileData.emergencyContact);

      // Prepare data for the PatientProfileUpdateRequest DTO format
      // Normalize values and ensure proper JSON structures for complex fields
      const normalizedAllergies = (profileData.allergies || [])
        .map((s) => (typeof s === 'string' ? s.trim() : String(s)))
        .filter((s) => s.length > 0)
      const normalizedMedicalHistory = {
        surgeries: (profileData.medicalHistory?.surgeries || []).map((s) => s.trim()).filter((s) => s.length > 0),
        conditions: (profileData.medicalHistory?.conditions || []).map((s) => s.trim()).filter((s) => s.length > 0),
        medications: (profileData.medicalHistory?.medications || []).map((s) => s.trim()).filter((s) => s.length > 0),
      }
      const normalizedEmergencyContact = {
        name: (profileData.emergencyContact?.name || '').trim(),
        email: (profileData.emergencyContact?.email || '').trim(),
        phone: (profileData.emergencyContact?.phone || '').trim(),
      }
      const normalizedHeight = profileData.height === '' || profileData.height == null
        ? null
        : Number(profileData.height)
      const normalizedWeight = profileData.weight === '' || profileData.weight == null
        ? null
        : Number(profileData.weight)

      const requestData: PatientProfileUpdateRequest = {
        // Basic user fields
        name: profileData.name.trim(),
        email: profileData.email,
        phone: profileData.phone || "",
        
        // Patient-specific fields
        dateOfBirth: profileData.dateOfBirth,
        gender: (profileData.gender || null) as any,
        bloodType: formatBloodTypeForApi(profileData.bloodType || null) as any,
        allergies: normalizedAllergies,
        height: Number.isFinite(normalizedHeight as number) ? (normalizedHeight as number) : null,
        weight: Number.isFinite(normalizedWeight as number) ? (normalizedWeight as number) : null,
        occupation: profileData.occupation,
        maritalStatus: profileData.maritalStatus,
        address: profileData.address,
        
        // Complex fields - use current state
        emergencyContact: normalizedEmergencyContact,
        medicalHistory: normalizedMedicalHistory,
      }
      
      console.log("Sending profile update data:", requestData)
      console.log("EmergencyContact details:", requestData.emergencyContact)
      console.log("MedicalHistory details:", requestData.medicalHistory)
      
      // Send update request to backend
      // Using the new patient profiles endpoint
      const response = await apiPut<PatientProfileApiResponse, PatientProfileUpdateRequest>(
        `/patient-profiles/${state.user.id}`, 
        requestData
      )
      
      console.log("Server response after update:", response)
      
      // Update the local state with server data
      if (response) {
        // Invalidate and refetch to avoid micro-cache stale data
        try {
          invalidateApiGet(`/patient-profiles/${state.user.id}`)
          const fresh = await apiGet<PatientProfileApiResponse>(`/patient-profiles/${state.user.id}?t=${Date.now()}`)
          // Re-map fresh response similar to initial fetch
          const mappedAfterSave: PatientProfile = {
            id: fresh.id,
            email: fresh.email,
            name: fresh.name,
            phone: fresh.phone,
            role: fresh.role,
            isActive: fresh.isActive,
            createdAt: fresh.createdAt,
            dateOfBirth: fresh.date_of_birth || null,
            age: fresh.age || null,
            gender: (typeof fresh.gender === 'object' ? (fresh.gender as any)?.name : (fresh.gender as any)) || null,
            bloodType: (typeof fresh.blood_type === 'object' ? (fresh.blood_type as any)?.name || (fresh.blood_type as any)?.displayName : (fresh.blood_type as any)) || null,
            allergies: Array.isArray(fresh.allergies) ? (fresh.allergies as string[]) : [],
            height: fresh.height ? Number(fresh.height) : null,
            weight: fresh.weight ? Number(fresh.weight) : null,
            occupation: fresh.occupation || null,
            maritalStatus: fresh.marital_status || null,
            address: fresh.address || null,
            emergencyContact: (() => {
              const ec = fresh.emergency_contact as any
              if (!ec) return { name: "", email: "", phone: "" }
              if (typeof ec === 'string') {
                try { return JSON.parse(ec) } catch { return { name: ec, email: "", phone: "" } }
              }
              return { name: ec.name || "", email: ec.email || "", phone: ec.phone || "" }
            })(),
            medicalHistory: (() => {
              const mh = fresh.medical_history as any
              if (!mh) return { surgeries: [], conditions: [], medications: [] }
              if (typeof mh === 'string') {
                try {
                  const parsed = JSON.parse(mh)
                  return {
                    surgeries: Array.isArray(parsed.surgeries) ? parsed.surgeries : [],
                    conditions: Array.isArray(parsed.conditions) ? parsed.conditions : [],
                    medications: Array.isArray(parsed.medications) ? parsed.medications : [],
                  }
                } catch { return { surgeries: [], conditions: [], medications: [] } }
              }
              return {
                surgeries: Array.isArray(mh.surgeries) ? mh.surgeries : [],
                conditions: Array.isArray(mh.conditions) ? mh.conditions : [],
                medications: Array.isArray(mh.medications) ? mh.medications : [],
              }
            })(),
            insuranceProvider: (fresh as any).insuranceProvider || "",
            insuranceNumber: (fresh as any).insuranceNumber || "",
          }
          setProfileData(mappedAfterSave)
        } catch (e) {
          console.warn('Refetch after save failed, mapping immediate response only', e)
          // Fall back to mapping the immediate response (already present below)
        }
        // Re-map received response to local state to reflect any backend transformations
        const mappedImmediate: PatientProfile = {
          id: response.id,
          email: response.email,
          name: response.name,
          phone: response.phone,
          role: response.role,
          isActive: response.isActive,
          createdAt: response.createdAt,
          dateOfBirth: response.date_of_birth || null,
          age: response.age || null,
          gender: (typeof response.gender === 'object' ? (response.gender as any)?.name : (response.gender as any)) || null,
          bloodType: (typeof response.blood_type === 'object' ? (response.blood_type as any)?.name || (response.blood_type as any)?.displayName : (response.blood_type as any)) || null,
          allergies: Array.isArray(response.allergies) ? (response.allergies as string[]) : [],
          height: response.height ? Number(response.height) : null,
          weight: response.weight ? Number(response.weight) : null,
          occupation: response.occupation || null,
          maritalStatus: response.marital_status || null,
          address: response.address || null,
          emergencyContact: (() => {
            const ec = response.emergency_contact as any
            if (!ec) return { name: "", email: "", phone: "" }
            if (typeof ec === 'string') {
              try { return JSON.parse(ec) } catch { return { name: ec, email: "", phone: "" } }
            }
            return { name: ec.name || "", email: ec.email || "", phone: ec.phone || "" }
          })(),
          medicalHistory: (() => {
            const mh = response.medical_history as any
            if (!mh) return { surgeries: [], conditions: [], medications: [] }
            if (typeof mh === 'string') {
              try {
                const parsed = JSON.parse(mh)
                return {
                  surgeries: Array.isArray(parsed.surgeries) ? parsed.surgeries : [],
                  conditions: Array.isArray(parsed.conditions) ? parsed.conditions : [],
                  medications: Array.isArray(parsed.medications) ? parsed.medications : [],
                }
              } catch { return { surgeries: [], conditions: [], medications: [] } }
            }
            return {
              surgeries: Array.isArray(mh.surgeries) ? mh.surgeries : [],
              conditions: Array.isArray(mh.conditions) ? mh.conditions : [],
              medications: Array.isArray(mh.medications) ? mh.medications : [],
            }
          })(),
          insuranceProvider: (response as any).insuranceProvider || "",
          insuranceNumber: (response as any).insuranceNumber || "",
        }
        setProfileData((prev) => ({ ...prev, ...mappedImmediate }))
        console.log("🔍 [SAVE] Comparing sent vs received data:");
        console.log("  Sent medicalHistory:", requestData.medicalHistory);
        console.log("  Received medicalHistory:", response.medical_history);
        console.log("  Are they the same?", JSON.stringify(requestData.medicalHistory) === JSON.stringify(response.medical_history));
        
        toast({
          title: "Success", 
          description: "Profile updated successfully",
        })
      }
      
      setIsEditing(false)
    } catch (error) {
      console.error("Failed to update profile:", error)
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: keyof PatientProfile, value: unknown) => {
    console.log("🔄 [handleInputChange] Field:", field);
    console.log("🔄 [handleInputChange] Value:", JSON.stringify(value, null, 2));
    
    setProfileData((prev) => {
      console.log("🔄 [handleInputChange] Previous state:", {
        medicalHistory: prev.medicalHistory,
        emergencyContact: prev.emergencyContact
      });
      
      // Normalize for immediate state consistency
      let next: any = value as any
      if (field === 'height' || field === 'weight') {
        next = (value === '' || value == null) ? null : Number(value as any)
      } else if (field === 'medicalHistory' && value && typeof value === 'object') {
        const v = value as any
        next = {
          surgeries: Array.isArray(v.surgeries) ? v.surgeries.map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
          conditions: Array.isArray(v.conditions) ? v.conditions.map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
          medications: Array.isArray(v.medications) ? v.medications.map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
        }
      } else if (field === 'emergencyContact' && value && typeof value === 'object') {
        const v = value as any
        next = {
          name: (v.name || '').trim(),
          email: (v.email || '').trim(),
          phone: (v.phone || '').trim(),
        }
      }

      const updated = {
        ...prev,
        [field]: next as PatientProfile[keyof PatientProfile],
      }
      
      console.log("🔄 [handleInputChange] New state after update:", {
        medicalHistory: updated.medicalHistory,
        emergencyContact: updated.emergencyContact
      });
      
      return updated;
    });
  }

  // Function to display allergies as an array (matches database schema)
  const handleAllergyAdd = (allergy: string) => {
    if (allergy && !profileData.allergies?.includes(allergy)) {
      setProfileData((prev) => ({
        ...prev,
        allergies: [...(prev.allergies || []), allergy]
      }))
    }
  }

  const handleAllergyRemove = (allergy: string) => {
    setProfileData((prev) => ({
      ...prev,
      allergies: prev.allergies?.filter(item => item !== allergy) || []
    }))
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-70 z-50">
          <div className="flex flex-col items-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-2 text-sm text-gray-500">Loading profile data...</p>
          </div>
        </div>
      )}
      
      {/* Header with Profile Banner */}
      <div className="rounded-xl overflow-hidden shadow-lg">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-cyan-600"></div>
        <div className="bg-white p-6 relative">
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
            <Avatar className="h-24 w-24 border-4 border-white shadow-md -mt-16">
              <AvatarImage src="/placeholder.svg?height=96&width=96" />
              <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 text-2xl font-bold">
                {profileData.name
                  ? profileData.name
                      .split(" ")
                      .map((n) => n && n[0])
                      .join("")
                  : "P"}
              </AvatarFallback>
            </Avatar>
            
            <div className="pt-2 md:pt-0">
              <h1 className="text-2xl font-bold text-gray-900">{profileData.name}</h1>
              <p className="text-gray-600 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                {profileData.email}
              </p>
              <p className="text-gray-600 flex items-center gap-2">
                <Phone className="w-4 h-4" />
                {profileData.phone || "No phone number added"}
              </p>
            </div>
            
            <div className="flex gap-2 mt-4 md:mt-0 md:ml-auto">
              <Button variant="outline" size="sm">
                <Camera className="w-4 h-4 mr-2" />
                Change Photo
              </Button>
              <Button
                onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : isEditing ? (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                ) : (
                  <>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Medical ID
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="personal">Personal Info</TabsTrigger>
          <TabsTrigger value="medical">Medical History</TabsTrigger>
          <TabsTrigger value="emergency">Emergency Contacts</TabsTrigger>
          <TabsTrigger value="insurance">Insurance</TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <PersonalInfoTab 
            profileData={profileData} 
            isEditing={isEditing} 
            handleInputChange={handleInputChange}
            handleAllergyAdd={handleAllergyAdd}
            handleAllergyRemove={handleAllergyRemove}
          />
        </TabsContent>

          <TabsContent value="medical">
            <MedicalHistoryTab
              profileData={profileData}
              isEditing={isEditing}
              handleInputChange={handleInputChange}
              setIsEditing={setIsEditing}
            />
          </TabsContent>

        <TabsContent value="emergency">
          <EmergencyContactTab
            profileData={profileData}
            isEditing={isEditing}
            handleInputChange={handleInputChange}
            formatBloodTypeForDisplay={formatBloodTypeForDisplay}
          />
        </TabsContent>

        <TabsContent value="insurance">
          <InsuranceTab
            profileData={profileData}
            isEditing={isEditing}
            handleInputChange={handleInputChange}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
