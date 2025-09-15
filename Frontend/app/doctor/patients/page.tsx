"use client"

import { DoctorLayout } from "@/components/layout/doctor-layout"
import { PatientManagement } from "@/components/patients/patient-management"
import { cn } from "@/lib/utils"

export default function DoctorPatientsPage() {
  return (
    <DoctorLayout>
      <div className={cn(
        "relative rounded-3xl p-1.5",
        "bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10",
        "overflow-hidden shadow-lg"
      )}>
        <div className={cn(
          "absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,transparent,black)]",
          "pointer-events-none opacity-50"
        )} />
        
        
          <PatientManagement />
        
      </div>
    </DoctorLayout>
  )
}