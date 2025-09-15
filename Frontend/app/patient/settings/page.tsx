"use client"

import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientSettings } from "@/components/patient/patient-settings"

export default function PatientSettingsPage() {
  return (
    <PatientLayout 
      title="Account Settings" 
      subtitle="Manage your preferences and account options"
    >
      <PatientSettings />
    </PatientLayout>
  )
}
