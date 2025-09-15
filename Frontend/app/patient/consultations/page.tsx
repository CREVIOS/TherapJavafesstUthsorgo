"use client"

import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientConsultations } from "@/components/patient/patient-consultations"

export default function PatientConsultationsPage() {
  return (
    <PatientLayout 
      title="Your Consultations" 
      subtitle="View and manage your medical consultations"
    >
      <PatientConsultations />
    </PatientLayout>
  )
}
