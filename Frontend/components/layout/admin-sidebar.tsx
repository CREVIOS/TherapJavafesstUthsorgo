"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/contexts/auth-context"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  LayoutDashboard,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X,
  Home,
  BarChart3,
  BriefcaseMedical,
  Building2,
} from "lucide-react"
import { useIsMobile } from "@/hooks/use-mobile"
import { Badge } from "@/components/ui/badge"

const adminNavigation = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Reports", href: "/admin/reports", icon: BarChart3, badge: "New" },
  { name: "Providers", href: "/admin/providers", icon: BriefcaseMedical },
  { name: "Test Categories", href: "/admin/test-categories", icon: Building2 },
  { name: "Users", href: "/admin/users", icon: Users },
  // { name: "System", href: "/admin/system", icon: Settings },
]

export function AdminSidebar({ 
  isOpen = true, 
  onClose, 
  onCollapseChange 
}: { 
  isOpen?: boolean; 
  onClose?: () => void;
  onCollapseChange?: (collapsed: boolean) => void;
}) {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const { state, logout } = useAuth()
  const isMobile = useIsMobile()
  
  // Auto-collapse sidebar on small screens
  useEffect(() => {
    if (isMobile) {
      setCollapsed(true)
    }
  }, [isMobile])

  // Notify parent of collapse state changes
  useEffect(() => {
    onCollapseChange?.(collapsed)
  }, [collapsed, onCollapseChange])

  if (!state.user || state.user.role !== "admin") {
    return null
  }

  // Get user initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const userInitials = state.user.name ? getInitials(state.user.name) : "AD";

  return (
    <div
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-gradient-to-b from-white to-gray-50 border-r border-gray-200 transition-all duration-300",
        collapsed ? "w-16" : "w-64",
        isMobile && !isOpen && "translate-x-[-100%]",
        isMobile && "shadow-xl",
        "shadow-[rgba(0,0,0,0.08)_0px_4px_12px]"
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200/80 bg-white">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-md bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">U</span>
              </div>
              <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                Uthsorgo Admin
              </span>
            </div>
          )}
          {collapsed && (
            <div className="h-7 w-7 mx-auto rounded-md bg-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">U</span>
            </div>
          )}
          {isMobile ? (
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 hover:bg-gray-100">
              <X className="h-4 w-4" />
            </Button>
          ) : (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setCollapsed(!collapsed)} 
              className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          )}
        </div>

        {!collapsed && (
          <div className="p-4 border-b border-gray-200/80">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-gray-200">
                <AvatarImage src={state.user.avatar} />
                <AvatarFallback className="bg-blue-100 text-blue-800">{userInitials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{state.user.name}</p>
                <p className="text-xs text-muted-foreground truncate">{state.user.email}</p>
              </div>
            </div>
          </div>
        )}

        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="space-y-1.5">
            <TooltipProvider delayDuration={0}>
              <Link href="/" onClick={isMobile ? onClose : undefined}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full justify-start gap-3 h-10 transition-all duration-200 text-gray-500",
                        collapsed && "justify-center px-0",
                        "hover:bg-gray-100/80 hover:text-gray-900"
                      )}
                    >
                      <Home className="h-4 w-4 flex-shrink-0" />
                      {!collapsed && <span className="font-medium text-sm">Home</span>}
                    </Button>
                  </TooltipTrigger>
                  {collapsed && <TooltipContent side="right">Home</TooltipContent>}
                </Tooltip>
              </Link>

              <div className="my-2 px-3">
                <div className="h-px bg-gray-200" />
              </div>

              {adminNavigation.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link key={item.name} href={item.href} onClick={isMobile ? onClose : undefined}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant={isActive ? "default" : "ghost"}
                          className={cn(
                            "w-full justify-start gap-3 h-10 transition-all duration-200",
                            collapsed && "justify-center px-0",
                            isActive && "bg-blue-600 text-white shadow-md hover:bg-blue-700",
                            !isActive && "hover:bg-gray-100/80 text-gray-700 hover:text-gray-900",
                          )}
                        >
                          <item.icon className="h-4 w-4 flex-shrink-0" />
                          {!collapsed && (
                            <div className="flex items-center justify-between w-full">
                              <span className="font-medium text-sm">{item.name}</span>
                              {item.badge && (
                                <Badge variant="outline" className="ml-auto text-[10px] h-5 bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200">
                                  {item.badge}
                                </Badge>
                              )}
                            </div>
                          )}
                        </Button>
                      </TooltipTrigger>
                      {collapsed && (
                        <TooltipContent side="right">
                          {item.name}
                          {item.badge && (
                            <Badge variant="outline" className="ml-2 text-[10px] h-5 bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200">
                              {item.badge}
                            </Badge>
                          )}
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </Link>
                )
              })}
            </TooltipProvider>
          </nav>
        </ScrollArea>

        <div className="p-3 border-t border-gray-200/80 bg-white/50">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  onClick={logout}
                  className={cn(
                    "w-full justify-start gap-3 h-10 text-red-600 hover:text-red-700 hover:bg-red-50/70 transition-all",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <LogOut className="h-4 w-4 flex-shrink-0" />
                  {!collapsed && <span className="font-medium text-sm">Logout</span>}
                </Button>
              </TooltipTrigger>
              {collapsed && <TooltipContent side="right">Logout</TooltipContent>}
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  )
}


