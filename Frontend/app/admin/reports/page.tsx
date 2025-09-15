import { ReportsManagement } from "@/components/reports/reports-management"
import { AdminLayout } from "@/components/layout/admin-layout"

export default function AdminReportsPage() {
  return (
    <AdminLayout 
      title="Reports & Analytics" 
      description="Monitor healthcare metrics and performance indicators"
    >
      <ReportsManagement />
    </AdminLayout>
  )
}


