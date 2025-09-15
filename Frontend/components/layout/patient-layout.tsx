"use client"

import { useState, useEffect } from "react"
import { PatientSidebar } from "@/components/patient/patient-sidebar"
import { PatientHeader } from "@/components/patient/patient-header"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"
import { useIsMobile } from "@/hooks/use-mobile"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { usePathname } from "next/navigation"

interface PatientLayoutProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
}

export function PatientLayout({ children, title, subtitle }: PatientLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const isMobile = useIsMobile()
  const pathname = usePathname()

  // Handle transitions and animations
  useEffect(() => {
    if (!isMobile) {
      setSidebarOpen(false)
    }
    
    // Set loaded state after a brief delay for animations
    const timer = setTimeout(() => {
      setIsLoaded(true)
    }, 100)
    
    return () => clearTimeout(timer)
  }, [isMobile])
  
  // Auto-collapse sidebar for profile and settings pages
  useEffect(() => {
    if (pathname.includes('/patient/profile') || pathname.includes('/patient/settings')) {
      setCollapsed(true)
    }
  }, [pathname])
  

  return (
    <ProtectedRoute allowedRoles={["patient"]}>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        {/* Mobile Sidebar (Sheet) */}
        {isMobile && (
          <AnimatePresence>
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetContent 
                side="left" 
                className="p-0 w-[290px] border-r border-gray-200 shadow-md"
              >
                <PatientSidebar />
              </SheetContent>
            </Sheet>
          </AnimatePresence>
        )}

        {/* Fixed Sidebar */}
        {!isMobile && <PatientSidebar collapsed={collapsed} onCollapsedChange={setCollapsed} />}

        {/* Main Content Area with Header */}
        <div className={cn(
          "transition-all duration-300 ease-in-out",
          "md:ml-64",
          collapsed && !isMobile && "md:ml-16",
          "min-h-screen flex flex-col"
        )}>
          {/* Header - Outside of scroll container */}
          <PatientHeader>
            {isMobile && (
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setSidebarOpen(true)}
                className="mr-2 h-9 w-9 rounded-lg hover:bg-gray-100"
              >
                <Menu className="h-5 w-5 text-gray-700" />
              </Button>
            )}
          </PatientHeader>
          
          {/* Scrollable Content Area */}
          <main className="flex-1 py-6 relative">
              {/* Background Pattern */}
              <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,transparent,black)] pointer-events-none" />
              
              {/* Content */}
              <motion.div 
                initial={{ y: 15, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className={cn(
                  "mx-auto px-4 sm:px-6 lg:px-10 transition-all duration-500 w-full relative",
                  "max-w-7xl",
                  isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
                )}
              >
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  {children}
                </div>
              </motion.div>
            </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
