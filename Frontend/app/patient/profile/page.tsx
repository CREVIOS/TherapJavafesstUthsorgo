"use client"

import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientProfile } from "@/components/patient/patient-profile"

export default function PatientProfilePage() {
  return (
    <PatientLayout 
      title="Your Profile" 
      subtitle="View and update your personal information"
    >
      <PatientProfile />
    </PatientLayout>
  )
}
