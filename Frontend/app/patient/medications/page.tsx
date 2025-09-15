import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientMedications } from "@/components/patient/patient-medications"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

export default function PatientMedicationsPage() {
  return (
    <PatientLayout 
      title="Your Medications" 
      subtitle="Track and manage your prescriptions and medication schedule"
    >
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/patient" className="text-green-600 hover:text-green-700">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium">Medications</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PatientMedications />
    </PatientLayout>
  )
}
