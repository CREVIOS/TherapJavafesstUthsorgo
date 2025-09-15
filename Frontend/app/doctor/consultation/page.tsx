import { Suspense } from "react"
import { DoctorLayout } from "@/components/layout/doctor-layout"
import { ConsultationInterface } from "@/components/consultation/consultation-interface"

export default function DoctorConsultationPage() {
  return (
    <DoctorLayout>
      <div className="p-6">
        <Suspense fallback={<div>Loading consultation...</div>}>
          <ConsultationInterface />
        </Suspense>
      </div>
    </DoctorLayout>
  )
}
