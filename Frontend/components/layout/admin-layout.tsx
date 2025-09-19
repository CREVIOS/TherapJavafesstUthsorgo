"use client"

import { useState, ReactNode } from "react"
import { AdminHeader } from "@/components/layout/admin-header"
import { AdminSidebar } from "@/components/layout/admin-sidebar"
import { useIsMobile } from "@/hooks/use-mobile"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { cn } from "@/lib/utils"
import { Home } from "lucide-react"

interface AdminLayoutProps {
  children: ReactNode
  title: string
  parentPath?: string
  parentLabel?: string
  description?: string
  className?: string
}

export function AdminLayout({ 
  children, 
  title, 
  parentPath, 
  parentLabel, 
  description,
  className 
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const isMobile = useIsMobile()
  
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
  }

  const handleSidebarCollapseChange = (collapsed: boolean) => {
    setSidebarCollapsed(collapsed)
  }

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <AdminSidebar 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
          onCollapseChange={handleSidebarCollapseChange}
        />
        
        {/* Mobile overlay for sidebar */}
        {isMobile && sidebarOpen && (
          <div 
            className="fixed inset-0 bg-gray-800/60 z-30 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        
        <div className={cn(
          "transition-all duration-300",
          isMobile ? 'pl-0' : sidebarCollapsed ? 'md:pl-16' : 'md:pl-64'
        )}>
          <AdminHeader 
            onMenuClick={toggleSidebar} 
            sidebarCollapsed={sidebarCollapsed}
          />
          <main className="py-4 sm:py-6">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
              {/* Page header with breadcrumbs */}
              <div className="mb-6">
                <Breadcrumb className="mb-2 overflow-x-auto flex-nowrap whitespace-nowrap pb-1 text-sm">
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="/admin" className="flex items-center gap-1 hover:text-blue-600 transition-colors">
                        <Home className="h-3.5 w-3.5" />
                        <span>Dashboard</span>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    {parentPath && parentLabel && (
                      <>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                          <BreadcrumbLink href={parentPath} className="hover:text-blue-600 transition-colors">{parentLabel}</BreadcrumbLink>
                        </BreadcrumbItem>
                      </>
                    )}
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{title}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
                
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
                    {description && (
                      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Main content */}
              <div 
                className={cn(
                  "animate-in fade-in slide-in-from-bottom-4 duration-500",
                  className
                )}
              >
                {children}
              </div>
            </div>
          </main>
          
          {/* Footer */}
          <footer className="mt-auto py-4 px-6 border-t border-gray-200/80">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
              <p className="text-xs text-muted-foreground">
                &copy; {new Date().getFullYear()} Uthsorgo Healthcare. All rights reserved.
              </p>
              <div className="flex items-center gap-4">
                <a href="#" className="text-xs text-muted-foreground hover:text-gray-900 transition-colors">
                  Privacy Policy
                </a>
                <a href="#" className="text-xs text-muted-foreground hover:text-gray-900 transition-colors">
                  Terms of Service
                </a>
                <a href="#" className="text-xs text-muted-foreground hover:text-gray-900 transition-colors">
                  Contact
                </a>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </ProtectedRoute>
  )
}
