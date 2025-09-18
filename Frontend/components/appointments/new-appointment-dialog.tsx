// "use client"

// import type React from "react"

// import { useState } from "react"
// import { Button } from "@/components/ui/button"
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogFooter,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
// } from "@/components/ui/dialog"
// import { Input } from "@/components/ui/input"
// import { Label } from "@/components/ui/label"
// import { Textarea } from "@/components/ui/textarea"
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
// import { Calendar } from "@/components/ui/calendar"
// import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
// import { CalendarIcon } from "lucide-react"
// import { format } from "date-fns"

// interface NewAppointmentDialogProps {
//   children: React.ReactNode
// }

// export function NewAppointmentDialog({ children }: NewAppointmentDialogProps) {
//   const [open, setOpen] = useState(false)
//   const [date, setDate] = useState<Date>()

//   const handleSubmit = (e: React.FormEvent) => {
//     e.preventDefault()
//     // Handle form submission
//     setOpen(false)
//   }
// // 
//   return (
//     <Dialog open={open} onOpenChange={setOpen}>
//       <DialogTrigger asChild>{children}</DialogTrigger>
//       <DialogContent className="sm:max-w-[600px]">
//         <DialogHeader>
//           <DialogTitle>Schedule New Appointment</DialogTitle>
//           <DialogDescription>
//             Create a new appointment for a patient. Fill in all required information.
//           </DialogDescription>
//         </DialogHeader>
//         <form onSubmit={handleSubmit}>
//           <div className="grid gap-4 py-4">
//             <div className="grid grid-cols-2 gap-4">
//               <div className="space-y-2">
//                 <Label htmlFor="patient-name">Patient Name *</Label>
//                 <Input id="patient-name" placeholder="Enter patient name" required />
//               </div>
//               <div className="space-y-2">
//                 <Label htmlFor="patient-email">Email</Label>
//                 <Input id="patient-email" type="email" placeholder="patient@email.com" />
//               </div>
//             </div>

//             <div className="grid grid-cols-2 gap-4">
//               <div className="space-y-2">
//                 <Label htmlFor="patient-phone">Phone Number</Label>
//                 <Input id="patient-phone" placeholder="(555) 123-4567" />
//               </div>
//               <div className="space-y-2">
//                 <Label>Appointment Type *</Label>
//                 <Select required>
//                   <SelectTrigger>
//                     <SelectValue placeholder="Select type" />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="consultation">Consultation</SelectItem>
//                     <SelectItem value="follow-up">Follow-up</SelectItem>
//                     <SelectItem value="initial">Initial Assessment</SelectItem>
//                     <SelectItem value="emergency">Emergency</SelectItem>
//                   </SelectContent>
//                 </Select>
//               </div>
//             </div>

//             <div className="grid grid-cols-3 gap-4">
//               <div className="space-y-2">
//                 <Label>Date *</Label>
//                 <Popover>
//                   <PopoverTrigger asChild>
//                     <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
//                       <CalendarIcon className="mr-2 h-4 w-4" />
//                       {date ? format(date, "PPP") : "Pick a date"}
//                     </Button>
//                   </PopoverTrigger>
//                   <PopoverContent className="w-auto p-0">
//                     <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
//                   </PopoverContent>
//                 </Popover>
//               </div>
//               <div className="space-y-2">
//                 <Label>Time *</Label>
//                 <Select required>
//                   <SelectTrigger>
//                     <SelectValue placeholder="Select time" />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="09:00">09:00 AM</SelectItem>
//                     <SelectItem value="09:30">09:30 AM</SelectItem>
//                     <SelectItem value="10:00">10:00 AM</SelectItem>
//                     <SelectItem value="10:30">10:30 AM</SelectItem>
//                     <SelectItem value="11:00">11:00 AM</SelectItem>
//                     <SelectItem value="11:30">11:30 AM</SelectItem>
//                     <SelectItem value="14:00">02:00 PM</SelectItem>
//                     <SelectItem value="14:30">02:30 PM</SelectItem>
//                     <SelectItem value="15:00">03:00 PM</SelectItem>
//                     <SelectItem value="15:30">03:30 PM</SelectItem>
//                     <SelectItem value="16:00">04:00 PM</SelectItem>
//                   </SelectContent>
//                 </Select>
//               </div>
//               <div className="space-y-2">
//                 <Label>Duration</Label>
//                 <Select defaultValue="30">
//                   <SelectTrigger>
//                     <SelectValue />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="15">15 minutes</SelectItem>
//                     <SelectItem value="30">30 minutes</SelectItem>
//                     <SelectItem value="45">45 minutes</SelectItem>
//                     <SelectItem value="60">60 minutes</SelectItem>
//                   </SelectContent>
//                 </Select>
//               </div>
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="notes">Notes</Label>
//               <Textarea id="notes" placeholder="Additional notes about the appointment..." className="min-h-[80px]" />
//             </div>
//           </div>
//           <DialogFooter>
//             <Button type="button" variant="outline" onClick={() => setOpen(false)}>
//               Cancel
//             </Button>
//             <Button type="submit">Schedule Appointment</Button>
//           </DialogFooter>
//         </form>
//       </DialogContent>
//     </Dialog>
//   )
// }
