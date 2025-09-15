import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientDashboard } from "@/components/patient/patient-dashboard"

export default function PatientDashboardPage() {
  return (
    <PatientLayout 
      title="Welcome to your Dashboard" 
      subtitle="Track your health progress and manage appointments"
    >
      <PatientDashboard />
    </PatientLayout>
  )
}
