"use client"

import { Bell, Search, Menu, LogOut, Settings, HelpCircle, UserCircle } from "lucide-react"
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

export function Header({ onMenuClick, hideSearch }: { onMenuClick?: () => void; hideSearch?: boolean }) {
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

  const userInitials = authState.user?.name ? getInitials(authState.user.name) : "U";

  return (
    <header className={cn(
      "sticky top-0 z-30 w-full border-b transition-all duration-200",
      "bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60",
      "border-slate-200/80 shadow-sm"
    )}>
      <div className="flex h-16 items-center px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            className="md:hidden h-9 w-9 p-0 rounded-full hover:bg-slate-100" 
            onClick={onMenuClick}
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        </div>

        <div className="flex-1 flex items-center justify-center px-2 sm:px-4 md:px-6">
          {!hideSearch && authState.user?.role !== "doctor" && (
            <div className={cn(
              "w-full relative group",
              isMobile ? 'max-w-[180px] sm:max-w-xs' : 'max-w-md'
            )}>
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4 group-focus-within:text-blue-500 transition-colors" />
              <Input
                placeholder={isMobile ? "Search..." : "Search patients, medications, conditions..."}
                className={cn(
                  "pl-10 bg-slate-50 border-slate-200",
                  "transition-all focus-visible:ring-blue-500",
                  "rounded-full",
                  "placeholder:text-slate-400"
                )}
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
                      {unreadAlerts > 0 && (
                        <Badge
                          variant="destructive"
                          className={cn(
                            "absolute -top-1 -right-1 h-5 w-5 rounded-full p-0",
                            "flex items-center justify-center text-xs",
                            "animate-pulse bg-red-500"
                          )}
                        >
                          {unreadAlerts}
                        </Badge>
                      )}
                      <span className="sr-only">Notifications</span>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>Notifications</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-[320px] sm:w-96">
                <div className="flex items-center justify-between p-2">
                  <DropdownMenuLabel className="text-base font-semibold">Notifications</DropdownMenuLabel>
                  {unreadAlerts > 0 && (
                    <Button variant="ghost" size="sm" className="text-xs h-7 hover:bg-slate-100">
                      Mark all as read
                    </Button>
                  )}
                </div>
                <DropdownMenuSeparator />
                {state.alerts.length > 0 ? (
                  <div className="max-h-[300px] overflow-auto">
                    {state.alerts.slice(0, 5).map((alert) => (
                      <DropdownMenuItem key={alert.id} className="flex flex-col items-start p-3 cursor-pointer hover:bg-slate-50">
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
                            <Badge variant="secondary" className="ml-auto text-[10px] h-5 bg-blue-50 text-blue-700 border-blue-200">
                              New
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{alert.message}</p>
                        <p className="text-[10px] text-slate-400 mt-2 ml-auto">
                          {format(new Date(), 'MMM d, h:mm a')}
                        </p>
                      </DropdownMenuItem>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 px-3 text-center">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 mb-3">
                      <Bell className="h-5 w-5 text-slate-500" />
                    </div>
                    <p className="text-sm font-medium">No new notifications</p>
                    <p className="text-xs text-slate-500 mt-1">We'll notify you when something arrives</p>
                  </div>
                )}
                <DropdownMenuSeparator />
                <div className="p-2 text-center">
                  <Button variant="outline" size="sm" className="w-full text-xs h-8">
                    View all notifications
                  </Button>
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
                  <AvatarImage src={authState.user?.avatar} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 text-xs">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:inline max-w-[100px] truncate text-sm font-medium">
                  {authState.user?.name}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="flex flex-col space-y-1 p-2">
                <p className="text-sm font-medium leading-none">{authState.user?.name}</p>
                <p className="text-xs leading-none text-slate-500">{authState.user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                <UserCircle className="h-4 w-4" />
                <Link href="/doctor/profile" className="flex-1">Profile</Link>
                <DropdownMenuShortcut>⇧P</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                <Settings className="h-4 w-4" />
                <Link href="/doctor/settings" className="flex-1">Settings</Link>
                <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                <HelpCircle className="h-4 w-4" />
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