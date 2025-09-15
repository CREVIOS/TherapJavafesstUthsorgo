"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent
} from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TimePicker } from "@/components/ui/time-picker"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Calendar as CalendarCheck, Clock, AlertTriangle, Save, Trash, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"
import { 
  getProviderSchedules, 
  getProviderUnavailability, 
  createWeeklySchedule,
  bulkUpdateWeeklySchedule,
  createUnavailability,
  type WeeklySchedule,
  type Unavailability,
  type WeeklyScheduleRequest,
  type UnavailabilityRequest
} from "@/lib/api"

interface ScheduleManagementDialogProps {
  children: React.ReactNode
}

// Conflict detection helper
const hasTimeConflict = (existing: WeeklySchedule[], newSchedule: WeeklyScheduleRequest): boolean => {
  return existing.some(existing => {
    if (existing.dayOfWeek !== newSchedule.dayOfWeek) return false
    
    const existingStart = existing.startTime
    const existingEnd = existing.endTime
    const newStart = newSchedule.startTime
    const newEnd = newSchedule.endTime
    
    // Check if time ranges overlap
    return existingStart < newEnd && newStart < existingEnd
  })
}

// Days of the week for display
const DAYS_OF_WEEK = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
]

export function ScheduleManagementDialog({ children }: ScheduleManagementDialogProps) {
  const { state } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("weekly")
  const [weeklySchedules, setWeeklySchedules] = useState<WeeklySchedule[]>([])
  const [originalSchedules, setOriginalSchedules] = useState<WeeklySchedule[]>([])
  const [unavailabilities, setUnavailabilities] = useState<Unavailability[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [hasScheduleChanges, setHasScheduleChanges] = useState(false)
  
  // State for the new weekly schedule form
  const [newScheduleDay, setNewScheduleDay] = useState<number | null>(null)
  const [newScheduleStart, setNewScheduleStart] = useState("09:00")
  const [newScheduleEnd, setNewScheduleEnd] = useState("17:00")
  const [newScheduleDuration, setNewScheduleDuration] = useState(45)
  
  // State for the new unavailability form
  const [unavailableDate, setUnavailableDate] = useState<Date | undefined>()
  const [unavailableStartTime, setUnavailableStartTime] = useState("")
  const [unavailableEndTime, setUnavailableEndTime] = useState("")
  const [unavailableReason, setUnavailableReason] = useState("")
  const [isAllDay, setIsAllDay] = useState(false)

  // Track changes to weeklySchedules
  useEffect(() => {
    // If no original schedules are set yet, don't trigger change detection
    if (originalSchedules.length === 0) return
    
    // Compare current schedules with original schedules
    const hasChanges = weeklySchedules.length !== originalSchedules.length || 
      !weeklySchedules.every(schedule => 
        originalSchedules.some(original => 
          original.id === schedule.id &&
          original.dayOfWeek === schedule.dayOfWeek &&
          original.startTime === schedule.startTime &&
          original.endTime === schedule.endTime &&
          original.slotDurationMinutes === schedule.slotDurationMinutes
        )
      )
    
    setHasScheduleChanges(hasChanges)
  }, [weeklySchedules, originalSchedules])

  // Fetch data when dialog opens
  useEffect(() => {
    if (open && state.user?.id) {
      fetchData()
    }
  }, [open, state.user?.id])

  const fetchData = async () => {
    if (!state.user?.id) return
    
    setLoading(true)
    try {
      const [schedules, unavailabilities] = await Promise.all([
        getProviderSchedules(state.user.id),
        getProviderUnavailability(state.user.id)
      ])
      setWeeklySchedules(schedules)
      // Store original schedules for change detection
      setOriginalSchedules(JSON.parse(JSON.stringify(schedules)))
      setUnavailabilities(unavailabilities)
      // Reset changes flag when data is freshly loaded
      setHasScheduleChanges(false)
    } catch (error) {
      console.error('Error fetching schedule data:', error)
      toast({
        title: "Error",
        description: "Failed to load schedule data. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  // Add weekly schedule to local state (doesn't save to server until "Save Changes" is clicked)
  const handleAddWeeklySchedule = () => {
    if (!newScheduleDay) return
    
    // Important: Do not perform any timezone conversion here
    // Times are stored and sent exactly as entered, in UTC
    const newSchedule: WeeklyScheduleRequest = {
      dayOfWeek: newScheduleDay,
      startTime: `${newScheduleStart}:00`,
      endTime: `${newScheduleEnd}:00`,
      slotDurationMinutes: newScheduleDuration
    }
    
    // Check for conflicts
    if (hasTimeConflict(weeklySchedules, newSchedule)) {
      toast({
        title: "Schedule Conflict",
        description: "A schedule already exists for this day and time range. Please choose a different time.",
        variant: "destructive"
      })
      return
    }
    
    // Add to local state with temporary ID
    setWeeklySchedules([
      ...weeklySchedules,
      {
        id: `temp-${Date.now()}`, // Temporary ID for local state only
        providerId: state.user?.id || '',
        dayOfWeek: newScheduleDay,
        startTime: `${newScheduleStart}:00`,
        endTime: `${newScheduleEnd}:00`,
        slotDurationMinutes: newScheduleDuration,
        isActive: true,
        dayOfWeekAsJava: newScheduleDay
      }
    ])
    
    // Reset form
    setNewScheduleDay(null)
    setNewScheduleStart("09:00")
    setNewScheduleEnd("17:00")
    setNewScheduleDuration(45)
    
    toast({
      title: "Schedule Added",
      description: "Weekly schedule added. Click 'Save Changes' to update your schedule.",
    })
  }
  
  // Remove weekly schedule (local only until save)
  const handleRemoveSchedule = (id: string) => {
    setWeeklySchedules(weeklySchedules.filter(schedule => schedule.id !== id))
  }
  
  // Save all schedule changes
  const saveChanges = async () => {
    if (!state.user?.id) return
    
    setSaving(true)
    try {
      // Create WeeklyScheduleRequest array from current state
      const schedulesToSave: WeeklyScheduleRequest[] = weeklySchedules.map(schedule => ({
        dayOfWeek: schedule.dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        slotDurationMinutes: schedule.slotDurationMinutes
      }))
      
      // Perform bulk update (deletes all previous schedules and adds new ones)
      await bulkUpdateWeeklySchedule(state.user.id, schedulesToSave)
      
      toast({
        title: "Success",
        description: "Weekly schedules updated successfully.",
      })
      
      // Close the dialog
      setOpen(false)
    } catch (error) {
      console.error('Error saving schedules:', error)
      toast({
        title: "Error",
        description: "Failed to update schedules. Please try again.",
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }
  
  // Add unavailability
  const handleAddUnavailability = async () => {
    if (!unavailableDate || !state.user?.id) return
    
    const newUnavailability: UnavailabilityRequest = {
      unavailableDate: format(unavailableDate, "yyyy-MM-dd"),
      startTime: isAllDay ? null : `${unavailableStartTime}:00`,
      endTime: isAllDay ? null : `${unavailableEndTime}:00`,
      reason: unavailableReason || null
    }
    
    setSaving(true)
    try {
      await createUnavailability(state.user.id, newUnavailability)
      await fetchData() // Refresh data
      
      // Reset form
      setUnavailableDate(undefined)
      setUnavailableStartTime("")
      setUnavailableEndTime("")
      setUnavailableReason("")
      setIsAllDay(false)
      
      toast({
        title: "Success",
        description: "Unavailability added successfully.",
      })
    } catch (error) {
      console.error('Error creating unavailability:', error)
      toast({
        title: "Error",
        description: "Failed to add unavailability. Please try again.",
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }
  
  // Remove unavailability
  const handleRemoveUnavailability = (id: string) => {
    setUnavailabilities(unavailabilities.filter(item => item.id !== id))
  }

  // Handle dialog close with confirmation if there are unsaved changes
  const handleOpenChange = (newOpen: boolean) => {
    // If trying to close and there are unsaved changes, show confirmation
    if (!newOpen && hasScheduleChanges && activeTab === "weekly") {
      if (window.confirm("You have unsaved schedule changes. Are you sure you want to close without saving?")) {
        setOpen(false)
      }
      // Otherwise, do nothing and keep the dialog open
    } else {
      setOpen(newOpen)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <CalendarCheck className="w-5 h-5" />
            </div>
            Schedule Management
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            Configure your weekly availability and set exceptions for days when you're unavailable.
          </DialogDescription>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mt-2">
          <TabsList className="w-full grid grid-cols-2 mb-4 bg-slate-100 rounded-lg p-1">
            <TabsTrigger 
              value="weekly" 
              className={cn("rounded-md transition-all duration-300", 
                activeTab === "weekly" ? "bg-white shadow-sm text-blue-600" : "hover:text-blue-600")}
            >
              <CalendarCheck className="w-4 h-4 mr-2" />
              Weekly Availability
            </TabsTrigger>
            <TabsTrigger 
              value="unavailable" 
              className={cn("rounded-md transition-all duration-300", 
                activeTab === "unavailable" ? "bg-white shadow-sm text-blue-600" : "hover:text-blue-600")}
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Unavailability
            </TabsTrigger>
          </TabsList>
          
          {/* Weekly Availability Tab */}
          <TabsContent value="weekly" className="space-y-6 focus-visible:outline-none">
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex flex-col space-y-4">
                  <h3 className="font-medium text-lg text-slate-800">Current Weekly Schedule</h3>
                  
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                      <span className="ml-2 text-slate-500">Loading schedules...</span>
                    </div>
                  ) : weeklySchedules.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">No weekly schedule configured yet.</p>
                  ) : (
                    <div className="grid gap-3">
                      {weeklySchedules.map((schedule) => (
                        <Card key={schedule.id} className="overflow-hidden border border-slate-200 bg-white">
                          <CardContent className="p-0">
                            <div className="flex items-center justify-between p-4">
                              <div className="flex items-center space-x-4">
                                <div className="p-2 rounded-full bg-blue-50 text-blue-600">
                                  <CalendarCheck className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="font-medium text-slate-800">
                                    {DAYS_OF_WEEK.find(day => day.value === schedule.dayOfWeek)?.label}
                                  </p>
                                  <p className="text-sm text-slate-500">
                                    {schedule.startTime ? schedule.startTime.substring(0, 5) : 'N/A'} - {schedule.endTime ? schedule.endTime.substring(0, 5) : 'N/A'}
                                    <span className="mx-2">•</span>
                                    {schedule.slotDurationMinutes} min slots
                                  </p>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-slate-400 hover:text-red-500"
                                onClick={() => handleRemoveSchedule(schedule.id)}
                              >
                                <Trash className="w-4 h-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="font-medium text-lg text-slate-800 mb-4">Add New Weekly Schedule</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="day-of-week">Day of Week *</Label>
                      <Select value={newScheduleDay?.toString()} onValueChange={(value) => setNewScheduleDay(parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select day" />
                        </SelectTrigger>
                        <SelectContent>
                          {DAYS_OF_WEEK.map((day) => (
                            <SelectItem key={day.value} value={day.value.toString()}>
                              {day.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="slot-duration">Appointment Duration</Label>
                      <Select value={newScheduleDuration.toString()} onValueChange={(value) => setNewScheduleDuration(parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="15">15 minutes</SelectItem>
                          <SelectItem value="30">30 minutes</SelectItem>
                          <SelectItem value="45">45 minutes</SelectItem>
                          <SelectItem value="60">60 minutes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="start-time">Start Time</Label>
                      <TimePicker
                        value={newScheduleStart}
                        onChange={setNewScheduleStart}
                        placeholder="Select start time"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="end-time">End Time</Label>
                      <TimePicker
                        value={newScheduleEnd}
                        onChange={setNewScheduleEnd}
                        placeholder="Select end time"
                      />
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleAddWeeklySchedule} 
                    className="mt-4 w-full sm:w-auto bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
                    disabled={!newScheduleDay || saving}
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {saving ? "Adding..." : "Add Weekly Schedule"}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
          
          {/* Unavailability Tab */}
          <TabsContent value="unavailable" className="space-y-6 focus-visible:outline-none">
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex flex-col space-y-4">
                  <h3 className="font-medium text-lg text-slate-800">Current Unavailability</h3>
                  
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                      <span className="ml-2 text-slate-500">Loading unavailability...</span>
                    </div>
                  ) : unavailabilities.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">No unavailability records found.</p>
                  ) : (
                    <div className="grid gap-3">
                      {unavailabilities.map((item) => (
                        <Card key={item.id} className="overflow-hidden border border-slate-200 bg-white">
                          <CardContent className="p-0">
                            <div className="flex items-center justify-between p-4">
                              <div className="flex items-center space-x-4">
                                <div className="p-2 rounded-full bg-amber-50 text-amber-600">
                                  <AlertTriangle className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="font-medium text-slate-800">
                                    {new Date(item.unavailableDate).toLocaleDateString('en-US', { 
                                      weekday: 'long', 
                                      year: 'numeric', 
                                      month: 'long', 
                                      day: 'numeric' 
                                    })}
                                  </p>
                                  <p className="text-sm text-slate-500">
                                    {item.startTime === null && item.endTime === null ? (
                                      "All Day"
                                    ) : (
                                      `${item.startTime ? item.startTime.substring(0, 5) : 'N/A'} - ${item.endTime ? item.endTime.substring(0, 5) : 'N/A'}`
                                    )}
                                    {item.reason && (
                                      <>
                                        <span className="mx-2">•</span>
                                        {item.reason}
                                      </>
                                    )}
                                  </p>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-slate-400 hover:text-red-500"
                                onClick={() => handleRemoveUnavailability(item.id)}
                              >
                                <Trash className="w-4 h-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="font-medium text-lg text-slate-800 mb-4">Add New Unavailability</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Date *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start text-left font-normal bg-white">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {unavailableDate ? format(unavailableDate, "PPP") : "Select date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar mode="single" selected={unavailableDate} onSelect={setUnavailableDate} initialFocus />
                        </PopoverContent>
                      </Popover>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="reason">Reason</Label>
                      <Input 
                        id="reason" 
                        placeholder="Conference, Vacation, etc." 
                        value={unavailableReason}
                        onChange={(e) => setUnavailableReason(e.target.value)}
                      />
                    </div>
                    
                    <div className="md:col-span-2">
                      <div className="flex items-center space-x-2 mb-4">
                        <Checkbox id="all-day" checked={isAllDay} onCheckedChange={(checked) => setIsAllDay(!!checked)} />
                        <label
                          htmlFor="all-day"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          All day unavailability
                        </label>
                      </div>
                    </div>
                    
                    {!isAllDay && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="start-time-unavail">Start Time</Label>
                          <TimePicker
                            value={unavailableStartTime}
                            onChange={setUnavailableStartTime}
                            placeholder="Select start time"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="end-time-unavail">End Time</Label>
                          <TimePicker
                            value={unavailableEndTime}
                            onChange={setUnavailableEndTime}
                            placeholder="Select end time"
                          />
                        </div>
                      </>
                    )}
                  </div>
                  
                  <Button 
                    onClick={handleAddUnavailability} 
                    className="mt-4 w-full sm:w-auto bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
                    disabled={!unavailableDate || saving}
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    {saving ? "Adding..." : "Add Unavailability"}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
        
        <DialogFooter className="flex justify-between mt-6 pt-4 border-t border-slate-100">
          <Button variant="outline" onClick={() => setOpen(false)}>
            {hasScheduleChanges ? "Cancel" : "Close"}
          </Button>
          
          {activeTab === "weekly" && hasScheduleChanges && (
            <div className="flex items-center mr-auto text-amber-600">
              <AlertTriangle className="w-4 h-4 mr-1" />
              <span className="text-xs">You have unsaved changes</span>
            </div>
          )}
          
          {activeTab === "weekly" && hasScheduleChanges ? (
            <Button 
              onClick={saveChanges}
              disabled={saving}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          ) : (
            <Button 
              onClick={() => setOpen(false)}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
