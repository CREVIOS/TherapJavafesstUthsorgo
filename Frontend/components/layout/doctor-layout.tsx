"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { Header } from "@/components/layout/header"
import { Sidebar } from "@/components/layout/sidebar"
import { cn } from "@/lib/utils"

interface DoctorLayoutProps {
  children: React.ReactNode
}

export function DoctorLayout({ children }: DoctorLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()
  const isConsultationRoute = pathname?.startsWith("/doctor/consultation") || pathname?.startsWith("/consultation")

  return (
    <ProtectedRoute allowedRoles={["doctor"]}>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <Sidebar mobileOpen={sidebarOpen} onMobileClose={() => setSidebarOpen(false)} />
        <div className={cn(
          "transition-all duration-300 ease-in-out",
          // Use narrower padding when sidebar is forced-collapsed on consultation routes
          isConsultationRoute ? "md:pl-16" : "md:pl-64",
          "min-h-screen flex flex-col"
        )}>
          <Header onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 py-6 md:py-8 relative">
            {/* Background Pattern */}
            <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,transparent,black)] pointer-events-none" />
            
            {/* API Status Indicator
            <div className="absolute top-2 right-4">
              <ApiStatusIndicator />
            </div>
             */}
            {/* Content */}
            <div className="relative animate-fade-in">
              <div className="px-5 sm:px-6 lg:px-10 max-w-7xl mx-auto">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}