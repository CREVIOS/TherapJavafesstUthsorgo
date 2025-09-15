"use client"

import { DoctorLayout } from "@/components/layout/doctor-layout"
import { AppointmentManagement } from "@/components/appointments/appointment-management"
import { cn } from "@/lib/utils"

export default function DoctorAppointmentsPage() {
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
        
        <div className={cn(
          "relative rounded-[calc(1.5rem-6px)]",
          "bg-white/90 backdrop-blur-md shadow-sm",
          "p-6 sm:p-8",
          "transition-all duration-300 hover:shadow-md"
        )}>
          <AppointmentManagement />
        </div>
      </div>
    </DoctorLayout>
  )
}