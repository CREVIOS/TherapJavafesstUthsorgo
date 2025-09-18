import { PatientLayout } from "@/components/layout/patient-layout"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { PatientHealthPlans } from "@/components/patient/patient-health-plans"

export default function PatientHealthPlansPage() {
  return (
    <PatientLayout title="Health Plans" subtitle="View your personalized diet, exercise and monitoring plans">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/patient" className="text-green-600 hover:text-green-700">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium">Health Plans</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PatientHealthPlans />
    </PatientLayout>
  )
}


