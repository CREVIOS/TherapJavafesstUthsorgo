"use client"

import { AppointmentCalendar } from "./appointment-calendar"
//import { AppointmentStats } from "./appointment-stats"
import { NewAppointmentDialog } from "./new-appointment-dialog"
import { ScheduleManagementDialog } from "./schedule-management-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Calendar, CalendarClock } from "lucide-react"
import { cn } from "@/lib/utils"

export function AppointmentManagement() {
  return (
    <div className="space-y-8">
      {/* Header with Gradient */}
      <div className="relative rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-6 mb-10 overflow-hidden shadow-lg">
        <div className="absolute inset-0 bg-white/40 backdrop-blur-md" />
        <div className="absolute right-0 bottom-0 w-80 h-80 bg-gradient-to-bl from-blue-100/40 to-indigo-200/40 rounded-full -mr-20 -mb-20 blur-3xl" />
        <div className="absolute left-0 top-0 w-40 h-40 bg-gradient-to-tr from-purple-100/20 to-indigo-200/20 rounded-full -ml-10 -mt-10 blur-2xl" />
        
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="animate-fade-in">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">Appointment Management</h1>
            <p className="text-slate-600 text-lg">Schedule and manage patient appointments</p>
          </div>
          <ScheduleManagementDialog>
            <Button 
              className={cn(
                "w-full sm:w-auto",
                "bg-gradient-to-r from-blue-600 to-indigo-600",
                "hover:from-blue-700 hover:to-indigo-700",
                "text-white shadow-lg hover:shadow-xl shadow-blue-500/20 hover:shadow-blue-500/30",
                "transition-all duration-300 py-5 px-6"
              )}
            >
              <span className="p-1 bg-blue-500/20 rounded-full mr-2 backdrop-blur-md">
                <CalendarClock className="w-4 h-4" />
              </span>
              Schedule Management
            </Button>
          </ScheduleManagementDialog>
        </div>
      </div>

      {/* Calendar View */}
      <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
        <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-500 to-indigo-500 opacity-80" />
        <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100/80">
          <CardTitle className="flex items-center gap-2.5 text-slate-800">
            <div className="p-2 rounded-md bg-blue-100 text-blue-700 shadow-sm">
              <Calendar className="w-5 h-5" />
            </div>
            Calendar View
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="overflow-x-auto">
            <AppointmentCalendar />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}