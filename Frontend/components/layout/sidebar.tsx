"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAuth } from "@/contexts/auth-context"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  LayoutDashboard,
  Calendar,
  Users,
  Brain,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  X,
} from "lucide-react"

const doctorNavigation = [
  { name: "Dashboard", href: "/doctor", icon: LayoutDashboard },
  { name: "Appointments", href: "/doctor/appointments", icon: Calendar },
  { name: "Patients", href: "/doctor/patients", icon: Users },
  { name: "Studies", href: "/doctor/study", icon: Brain },
]

interface SidebarProps {
  mobileOpen?: boolean
  onMobileClose?: () => void
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps = {}) {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const { state, logout } = useAuth()
  const isMobile = useIsMobile()
  const isConsultationRoute = pathname?.startsWith("/doctor/consultation") || pathname?.startsWith("/consultation")
  
  useEffect(() => {
    if (isMobile && mobileOpen && onMobileClose) {
      onMobileClose()
    }
  }, [pathname, isMobile, mobileOpen, onMobileClose])

  // Force collapsed on consultation routes (desktop)
  useEffect(() => {
    if (!isMobile && isConsultationRoute && !collapsed) {
      setCollapsed(true)
    }
  }, [isMobile, isConsultationRoute, collapsed])

  if (!state.user || state.user.role !== "doctor") {
    return null
  }
  
  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-white to-slate-50">
      {/* Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200/80 bg-white">
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-md">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Uthsorgo
            </span>
          </div>
        )}
        {isMobile ? (
          <Button variant="ghost" size="sm" onClick={onMobileClose} className="h-8 w-8 p-0">
            <X className="h-4 w-4" />
          </Button>
        ) : (
          !isConsultationRoute ? (
            <Button variant="ghost" size="sm" onClick={() => setCollapsed(!collapsed)} className="h-8 w-8 p-0">
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          ) : (
            <div className="h-8 w-8" />
          )
        )}
      </div>

      {/* User Info */}
      {(!collapsed || isMobile) && (
        <div className="p-4 border-b border-slate-200/80 bg-white/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center shadow-sm">
              <span className="bg-gradient-to-br from-blue-600 to-indigo-600 bg-clip-text text-transparent font-semibold text-sm">
                {state.user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </span>
            </div>
            <div>
              <p className="font-medium text-slate-900">{state.user.name}</p>
              <p className="text-sm text-slate-500 capitalize">{state.user.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-2">
          {doctorNavigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive ? "default" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3 h-11 transition-all duration-200",
                    collapsed && !isMobile && "justify-center px-0",
                    isActive && "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md hover:shadow-lg",
                    !isActive && "hover:bg-slate-100 text-slate-700",
                  )}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  {(!collapsed || isMobile) && <span className="font-medium">{item.name}</span>}
                </Button>
              </Link>
            )
          })}
        </nav>
      </ScrollArea>
    </div>
  )
  
  // For mobile, use a Sheet component
  if (isMobile) {
    return (
      <Sheet open={mobileOpen} onOpenChange={onMobileClose}>
        <SheetContent side="left" className="p-0 w-[280px] bg-white shadow-2xl">
          {sidebarContent}
        </SheetContent>
      </Sheet>
    )
  }
  
  // For desktop, use the fixed sidebar
  return (
    <div
      className={cn(
        "fixed left-0 top-0 z-40 h-screen border-r border-slate-200/80 transition-all duration-300 shadow-lg hidden md:block",
        "bg-white backdrop-blur-sm",
        collapsed ? "w-16" : "w-64",
      )}
    >
      {sidebarContent}
    </div>
  )
}