"use client"

import { PatientLayout } from "@/components/layout/patient-layout"
import { AppointmentBooking } from "@/components/patient/appointment-booking"

export default function PatientAppointmentsPage() {
  return (
    <PatientLayout 
      title="Manage Appointments" 
      subtitle="Book, reschedule or cancel your consultations"
    >
      <AppointmentBooking />
    </PatientLayout>
  )
}
