"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Heart, 
  AlertTriangle, 
  Plus,
  UserCircle,
  AlertCircle,
  Droplets,
} from "lucide-react"
import { PatientProfile } from "./patient-profile-types"

interface MedicalHistoryTabProps {
  profileData: PatientProfile;
}

export function MedicalHistoryTab({ 
  profileData
}: MedicalHistoryTabProps) {
  
  // Enhanced debug logging
  console.log("🎨 [MEDICAL HISTORY TAB] Rendering with data:");
  console.log("  - profileData:", !!profileData);
  console.log("  - medicalHistory:", profileData.medicalHistory);
  console.log("  - conditions:", profileData.medicalHistory?.conditions);
  console.log("  - surgeries:", profileData.medicalHistory?.surgeries);
  console.log("  - medications:", profileData.medicalHistory?.medications);
  
  // Ensure we have valid arrays for rendering
  const conditions = Array.isArray(profileData.medicalHistory?.conditions) ? profileData.medicalHistory.conditions : [];
  const surgeries = Array.isArray(profileData.medicalHistory?.surgeries) ? profileData.medicalHistory.surgeries : [];
  const medications = Array.isArray(profileData.medicalHistory?.medications) ? profileData.medicalHistory.medications : [];
  
  console.log("🎨 [MEDICAL HISTORY TAB] Processed arrays:", {
    conditions: conditions.length,
    surgeries: surgeries.length,
    medications: medications.length
  });
  return (
    <div className="space-y-6">
      {/* Medical Conditions */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-600" />
            Medical Conditions
          </CardTitle>
          <CardDescription>Your past and current medical conditions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {conditions.map((condition, index) => (
              <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{condition}</h3>
                  </div>
                </div>
              </div>
            ))}
            {conditions.length === 0 && (
              <div className="p-4 border border-dashed rounded-lg text-center">
                <p className="text-muted-foreground">No medical conditions recorded</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Surgeries History */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-purple-600" />
            Surgical History
          </CardTitle>
          <CardDescription>Past surgeries and procedures</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {surgeries.map((surgery, index) => (
              <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{surgery}</h3>
                  </div>
                </div>
              </div>
            ))}
            {surgeries.length === 0 && (
              <div className="p-4 border border-dashed rounded-lg text-center">
                <p className="text-muted-foreground">No surgical history recorded</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Medications */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-blue-600" />
            Current Medications
          </CardTitle>
          <CardDescription>Prescription medications you are currently taking</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {medications.map((medication, index) => (
              <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{medication}</h3>
                  </div>
                </div>
              </div>
            ))}
            {medications.length === 0 && (
              <div className="p-4 border border-dashed rounded-lg text-center">
                <p className="text-muted-foreground">No medications recorded</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Allergies */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            Allergies & Reactions
          </CardTitle>
          <CardDescription>Known allergies and adverse reactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {profileData.allergies && profileData.allergies.length > 0 ? (
              profileData.allergies.map((allergy, index) => (
                <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{allergy}</h3>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 border border-dashed rounded-lg text-center">
                <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">No allergies recorded</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
