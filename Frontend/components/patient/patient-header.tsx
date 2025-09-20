"use client"

import { Bell, Search, Menu, LogOut, Settings, HelpCircle, UserCircle, ChevronDown } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuShortcut,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { useMedical } from "@/contexts/medical-context"
import { useAuth } from "@/contexts/auth-context"
import { useIsMobile } from "@/hooks/use-mobile"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface PatientHeaderProps {
  children?: React.ReactNode
  onMenuClick?: () => void
  hideSearch?: boolean
}

export function PatientHeader({ children, onMenuClick, hideSearch }: PatientHeaderProps) {
  const { state } = useMedical()
  const { state: authState, logout } = useAuth()
  const isMobile = useIsMobile()
  const unreadAlerts = state.alerts.filter((alert) => !alert.read).length

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const userInitials = authState.user?.name ? getInitials(authState.user.name) : "P";

  return (
    <header className="sticky top-0 z-30 w-full border-b bg-white border-gray-200">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Left Side - Mobile Menu */}
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            className="md:hidden h-9 w-9" 
            onClick={onMenuClick}
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
          {children}
        </div>

        {/* Center - Search */}
        <div className="flex-1 flex items-center justify-center px-4">
          {!hideSearch && authState.user?.role !== "doctor" && (
            <div className={cn(
              "w-full relative",
              isMobile ? 'max-w-[200px]' : 'max-w-md'
            )}>
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder={isMobile ? "Search..." : "Search patients, medications, conditions..."}
                className="pl-10 bg-gray-50 border-gray-200 rounded-lg placeholder:text-gray-400"
              />
            </div>
          )}
        </div>

        {/* Right Side - User Profile */}
        <div className="flex items-center gap-3">
          {/* Notification Bell */}
          <TooltipProvider>
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="relative h-10 w-10 rounded-full bg-gray-100 hover:bg-gray-200"
                    >
                      <Bell className="h-5 w-5 text-gray-600" />
                      {unreadAlerts > 0 && (
                        <div className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></div>
                      )}
                      <span className="sr-only">Notifications</span>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>Notifications</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-80">
                <div className="flex items-center justify-between p-3">
                  <DropdownMenuLabel className="text-base font-semibold">Notifications</DropdownMenuLabel>
                  {unreadAlerts > 0 && (
                    <Button variant="ghost" size="sm" className="text-xs h-7">
                      Mark all as read
                    </Button>
                  )}
                </div>
                <DropdownMenuSeparator />
                {state.alerts.length > 0 ? (
                  <div className="max-h-[300px] overflow-auto">
                    {state.alerts.slice(0, 5).map((alert) => (
                      <DropdownMenuItem key={alert.id} className="flex flex-col items-start p-3">
                        <div className="flex items-center gap-2 w-full">
                          <div
                            className={cn(
                              "h-2 w-2 rounded-full",
                              alert.severity === "error" ? "bg-red-500" :
                              alert.severity === "warning" ? "bg-amber-500" :
                              "bg-blue-500"
                            )}
                          />
                          <span className="font-medium text-sm">{alert.title}</span>
                          {!alert.read && (
                            <Badge variant="secondary" className="ml-auto text-xs h-5">
                              New
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{alert.message}</p>
                        <p className="text-xs text-gray-400 mt-2 ml-auto">
                          {format(new Date(), 'MMM d, h:mm a')}
                        </p>
                      </DropdownMenuItem>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 px-3 text-center">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 mb-3">
                      <Bell className="h-5 w-5 text-gray-500" />
                    </div>
                    <p className="text-sm font-medium">No new notifications</p>
                    <p className="text-xs text-gray-500 mt-1">We'll notify you when something arrives</p>
                  </div>
                )}
                <DropdownMenuSeparator />
                <div className="p-2">
                  <Button variant="outline" size="sm" className="w-full text-xs h-8">
                    View all notifications
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </TooltipProvider>

          {/* User Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                className="flex items-center gap-2 hover:bg-gray-100 rounded-full pr-3 pl-2 h-10"
              >
                <Avatar className="h-8 w-8 border border-gray-200">
                  <AvatarImage src={authState.user?.avatar} />
                  <AvatarFallback className="bg-blue-100 text-blue-700 text-sm font-medium">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:inline text-sm font-medium text-gray-900 max-w-[120px] truncate">
                  {authState.user?.name}
                </span>
                <ChevronDown className="h-4 w-4 text-gray-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex flex-col space-y-1 p-2">
                <p className="text-sm font-medium">{authState.user?.name}</p>
                <p className="text-xs text-gray-500">{authState.user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer">
                <UserCircle className="h-4 w-4 mr-2" />
                <Link href="/patient/profile" className="flex-1">Profile</Link>
                <DropdownMenuShortcut>⇧P</DropdownMenuShortcut>
              </DropdownMenuItem>
              {/* <DropdownMenuItem className="cursor-pointer">
                <Settings className="h-4 w-4 mr-2" />
                <Link href="/patient/settings" className="flex-1">Settings</Link>
                <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
              </DropdownMenuItem> */}
              <DropdownMenuItem className="cursor-pointer">
                <HelpCircle className="h-4 w-4 mr-2" />
                <span>Help</span>
                <DropdownMenuShortcut>⌘H</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={logout} 
                className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4 mr-2" />
                <span>Sign out</span>
                <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
