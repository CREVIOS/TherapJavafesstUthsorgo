"use client"

import { DoctorLayout } from "@/components/layout/doctor-layout"
import { DashboardOverview } from "@/components/dashboard/overview"
import { cn } from "@/lib/utils"

export default function DoctorDashboardPage() {
  return (
    <DoctorLayout>
      <div className={cn(
        "rounded-3xl",
        "border border-slate-200",
        "bg-white",
        "p-6 sm:p-8"
      )}>
        <DashboardOverview />
      </div>
    </DoctorLayout>
  )
}