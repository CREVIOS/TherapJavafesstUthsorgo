import { Suspense } from "react"
import { DoctorLayout } from "@/components/layout/doctor-layout"

export default function DoctorConsultationPage() {
  return (
    <DoctorLayout>
      <div className="p-6">
        <Suspense fallback={<div>Loading consultation...</div>}>
          </Suspense>
      </div>
    </DoctorLayout>
  )
}
