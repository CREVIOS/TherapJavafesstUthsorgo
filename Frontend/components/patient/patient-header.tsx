"use client"

import { useState } from "react"
import { Bell, User, LogOut, FileText, Settings as SettingsIcon, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useAuth } from "@/contexts/auth-context"
import { useIsMobile } from "@/hooks/use-mobile"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

interface PatientHeaderProps {
  children?: React.ReactNode
}

export function PatientHeader({ children }: PatientHeaderProps) {
  const { state, logout } = useAuth()
  const isMobile = useIsMobile()
  const [isSearchFocused, setIsSearchFocused] = useState(false)

  return (
    <header className={cn(
      "sticky top-0 z-30 w-full border-b transition-all duration-200",
      "bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60",
      "border-slate-200/80 shadow-sm"
    )}>
      <div className="flex h-16 items-center px-4 sm:px-6">
        <div className="flex items-center gap-4">
          {children}
        </div>

        <div className="flex-1 flex items-center justify-center px-2 sm:px-4 md:px-6">
          {state.user?.role !== "doctor" && (
            <div
              className={cn(
                "w-full relative",
                isMobile ? "max-w-[200px] sm:max-w-xs" : "max-w-md"
              )}
            >
              <Search
                className={cn(
                  "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
                  isSearchFocused ? "text-blue-500" : "text-slate-400"
                )}
              />
              <Input
                type="search"
                placeholder="Search health records"
                className="pl-9 h-9 bg-white/80 backdrop-blur border-slate-200 focus-visible:ring-blue-500"
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <TooltipProvider>
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="relative h-9 w-9 p-0 rounded-full hover:bg-slate-100"
                    >
                      <Bell className="h-5 w-5" />
                      <Badge
                        variant="destructive"
                        className={cn(
                          "absolute -top-1 -right-1 h-5 w-5 rounded-full p-0",
                          "flex items-center justify-center text-xs",
                          "animate-pulse bg-red-500"
                        )}
                      >
                        2
                      </Badge>
                      <span className="sr-only">Notifications</span>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>Notifications</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-[320px] sm:w-96">
                <div className="flex items-center justify-between p-2">
                  <DropdownMenuLabel className="text-base font-semibold">Notifications</DropdownMenuLabel>
                  <Button variant="ghost" size="sm" className="text-xs h-7 hover:bg-slate-100">
                    Mark all as read
                  </Button>
                </div>
                <DropdownMenuSeparator />
                <div className="max-h-[300px] overflow-auto">
                  <DropdownMenuItem className="flex flex-col items-start p-3 cursor-pointer hover:bg-slate-50">
                    <div className="flex items-center gap-2 w-full">
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                      <span className="font-medium text-sm">Appointment Reminder</span>
                      <Badge variant="secondary" className="ml-auto text-[10px] h-5 bg-blue-50 text-blue-700 border-blue-200">
                        New
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Your appointment is scheduled for today. Please arrive 15 minutes early to complete registration.</p>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </TooltipProvider>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className={cn(
                "flex items-center gap-2 hover:bg-slate-100 rounded-full pr-2 pl-1 h-9",
                "transition-all duration-200"
              )}>
                <Avatar className="h-7 w-7 border border-slate-200 ring-2 ring-slate-100">
                  <AvatarImage src="/placeholder.svg?height=32&width=32" />
                  <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 text-xs">
                    {state.user?.name
                      ?.split(" ")
                      .map((n) => n[0])
                      .join("") || "P"}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:inline max-w-[100px] truncate text-sm font-medium">
                  {state.user?.name}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex flex-col space-y-1 p-2">
                <p className="text-sm font-medium leading-none">{state.user?.name}</p>
                <p className="text-xs leading-none text-slate-500">{state.user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                <User className="h-4 w-4" />
                <Link href="/patient/profile" className="flex-1">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                <FileText className="h-4 w-4" />
                <span className="flex-1">Medical Records</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                <SettingsIcon className="h-4 w-4" />
                <Link href="/patient/settings" className="flex-1">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={logout} 
                className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4 mr-2" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
