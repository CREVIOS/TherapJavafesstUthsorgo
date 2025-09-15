"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Card } from "@/components/ui/card"
import {
  Home,
  Calendar,
  Pill,
  MessageSquare,
  Brain,
  ChevronLeft,
  ChevronRight,
  User,
} from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useIsMobile } from "@/hooks/use-mobile"
import { ScrollArea } from "@/components/ui/scroll-area"

const navigation = [
  { name: "Dashboard", href: "/patient", icon: Home },
  { name: "Appointments", href: "/patient/appointments", icon: Calendar, badge: "2" },
  { name: "Medications", href: "/patient/medications", icon: Pill },
  { name: "Consultations", href: "/patient/consultations", icon: MessageSquare },
  { name: "AI Analysis", href: "/patient/ai-analysis", icon: Brain },
]

interface PatientSidebarProps {
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
}

export function PatientSidebar({ collapsed = false, onCollapsedChange }: PatientSidebarProps) {
  const pathname = usePathname()
  const { state, logout } = useAuth()
  const isMobile = useIsMobile()

  // Handle collapse toggle
  const toggleCollapsed = () => {
    if (onCollapsedChange) {
      onCollapsedChange(!collapsed)
    }
  }

  return (
    <div
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-gradient-to-b from-white to-gray-50 border-r border-gray-200 transition-all duration-300",
        isMobile ? "w-full" : collapsed ? "w-16" : "w-64",
        "shadow-[rgba(0,0,0,0.08)_0px_4px_12px]"
      )}
    >
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200/80 bg-white">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-md bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">U</span>
              </div>
              <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                Uthsorgo Patient
              </span>
            </div>
          )}
          {collapsed && (
            <div className="h-7 w-7 mx-auto rounded-md bg-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">U</span>
            </div>
          )}
          {!isMobile && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleCollapsed} 
              className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          )}
        </div>

        {/* User Profile */}
        {!collapsed && (
          <div className="p-4 border-b border-gray-200/80">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-gray-200">
                <AvatarImage src="" />
                <AvatarFallback className="bg-blue-100 text-blue-800">
                  {state.user?.name
                    ?.split(" ")
                    .map((n) => n[0])
                    .join("") || "P"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{state.user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">Patient</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="space-y-1.5">
            <TooltipProvider delayDuration={0}>
              {navigation.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link key={item.name} href={item.href}>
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

      </div>
    </div>
  )
}
