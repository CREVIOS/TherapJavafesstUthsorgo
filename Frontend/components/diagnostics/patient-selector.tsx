// "use client"

// import { useState } from "react"
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
// import { Button } from "@/components/ui/button"
// import { Input } from "@/components/ui/input"
// import { Badge } from "@/components/ui/badge"
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
// import {
//   Command,
//   CommandEmpty,
//   CommandGroup,
//   CommandInput,
//   CommandItem,
//   CommandList,
// } from "@/components/ui/command"
// import {
//   Popover,
//   PopoverContent,
//   PopoverTrigger,
// } from "@/components/ui/popover"
// import { Search, Check, ChevronDown, User, Calendar, Clock, Phone, Mail, FileText } from "lucide-react"
// import { cn } from "@/lib/utils"

// const mockPatients = [
//   {
//     id: "P001",
//     name: "Sarah Johnson",
//     age: 34,
//     gender: "Female",
//     phone: "+1 555-0123",
//     email: "sarah.j@email.com",
//     lastVisit: "2024-01-15",
//     avatar: "/placeholder-user.jpg",
//     conditions: ["Hypertension", "Diabetes Type 2"],
//   },
//   {
//     id: "P002", 
//     name: "Michael Chen",
//     age: 45,
//     gender: "Male",
//     phone: "+1 555-0124",
//     email: "m.chen@email.com",
//     lastVisit: "2024-01-20",
//     avatar: "/placeholder-user.jpg",
//     conditions: ["Asthma"],
//   },
//   {
//     id: "P003",
//     name: "Emily Rodriguez",
//     age: 28,
//     gender: "Female", 
//     phone: "+1 555-0125",
//     email: "emily.r@email.com",
//     lastVisit: "2024-01-22",
//     avatar: "/placeholder-user.jpg",
//     conditions: [],
//   },
//   {
//     id: "P004",
//     name: "David Thompson",
//     age: 67,
//     gender: "Male",
//     phone: "+1 555-0126", 
//     email: "d.thompson@email.com",
//     lastVisit: "2024-01-18",
//     avatar: "/placeholder-user.jpg",
//     conditions: ["Arthritis", "High Cholesterol"],
//   },
//   {
//     id: "P005",
//     name: "Lisa Wang",
//     age: 31,
//     gender: "Female",
//     phone: "+1 555-0127",
//     email: "lisa.w@email.com", 
//     lastVisit: "2024-01-25",
//     avatar: "/placeholder-user.jpg",
//     conditions: ["Migraine"],
//   },
// ]

// interface PatientSelectorProps {
//   selectedPatient: any | null
//   onPatientSelect: (patient: any) => void
// }

// export function PatientSelector({ selectedPatient, onPatientSelect }: PatientSelectorProps) {
//   const [open, setOpen] = useState(false)
//   const [searchQuery, setSearchQuery] = useState("")

//   const filteredPatients = mockPatients.filter(patient =>
//     patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
//     patient.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
//     patient.email.toLowerCase().includes(searchQuery.toLowerCase())
//   )

//   return (
//     <Card className="border-slate-200 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
//       <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-80"></div>
//       <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100/80">
//         <CardTitle className="flex items-center gap-2.5 text-slate-800">
//           <div className="p-2 rounded-md bg-blue-100 text-blue-700 shadow-sm">
//             <User className="h-5 w-5" />
//           </div>
//           Patient Selection
//         </CardTitle>
//         <CardDescription>
//           Select the patient for AI diagnostic assessment
//         </CardDescription>
//       </CardHeader>
//       <CardContent className="space-y-5 p-6">
//         {/* Patient Selector */}
//         <Popover open={open} onOpenChange={setOpen}>
//           <PopoverTrigger asChild>
//             <Button
//               variant="outline"
//               role="combobox"
//               aria-expanded={open}
//               className="w-full justify-between h-auto p-4 border-slate-200 shadow-sm hover:border-blue-300 hover:shadow transition-all duration-300"
//             >
//               {selectedPatient ? (
//                 <div className="flex items-center gap-3.5">
//                   <Avatar className="h-10 w-10 border-2 border-blue-100 shadow-sm">
//                     <AvatarImage src={selectedPatient.avatar} />
//                     <AvatarFallback className="bg-blue-100 text-blue-700">
//                       {selectedPatient.name.split(' ').map((n: string) => n[0]).join('')}
//                     </AvatarFallback>
//                   </Avatar>
//                   <div className="text-left">
//                     <p className="font-medium text-slate-800">{selectedPatient.name}</p>
//                     <p className="text-sm text-slate-500">ID: {selectedPatient.id} • {selectedPatient.age} years • {selectedPatient.gender}</p>
//                   </div>
//                 </div>
//               ) : (
//                 <div className="flex items-center gap-2.5 text-slate-500">
//                   <div className="p-1.5 rounded-full bg-slate-100">
//                     <Search className="h-4 w-4" />
//                   </div>
//                   <span>Search and select patient...</span>
//                 </div>
//               )}
//               <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
//             </Button>
//           </PopoverTrigger>
//           <PopoverContent className="w-full p-0 border-slate-200 shadow-lg" align="start">
//             <Command className="rounded-lg border-none">
//               <CommandInput 
//                 placeholder="Search patients by name, ID or email..." 
//                 value={searchQuery}
//                 onValueChange={setSearchQuery}
//                 className="border-b border-slate-100 py-3"
//               />
//               <CommandEmpty className="py-6 text-center text-slate-500">
//                 <User className="w-10 h-10 mx-auto text-slate-300 mb-2" />
//                 No patients found matching your search.
//               </CommandEmpty>
//               <CommandGroup>
//                 <CommandList className="max-h-72 overflow-auto">
//                   {filteredPatients.map((patient) => (
//                     <CommandItem
//                       key={patient.id}
//                       value={`${patient.name} ${patient.id} ${patient.email}`}
//                       onSelect={() => {
//                         onPatientSelect(patient)
//                         setOpen(false)
//                       }}
//                       className="cursor-pointer p-4 hover:bg-blue-50 data-[selected=true]:bg-blue-50 transition-colors duration-200"
//                     >
//                       <div className="flex items-center gap-4 w-full">
//                         <Avatar className="h-12 w-12 border-2 border-slate-100 shadow-sm">
//                           <AvatarImage src={patient.avatar} />
//                           <AvatarFallback className="bg-blue-100 text-blue-700">
//                             {patient.name.split(' ').map(n => n[0]).join('')}
//                           </AvatarFallback>
//                         </Avatar>
//                         <div className="flex-1 min-w-0">
//                           <div className="flex items-center justify-between mb-1">
//                             <p className="font-medium text-slate-800 truncate">{patient.name}</p>
//                             <Badge variant="secondary" className="text-xs shadow-sm">
//                               {patient.id}
//                             </Badge>
//                           </div>
//                           <div className="flex items-center gap-4 text-sm text-slate-500">
//                             <span className="flex items-center gap-1.5">
//                               <Calendar className="h-3.5 w-3.5" />
//                               {patient.age}y, {patient.gender}
//                             </span>
//                             <span className="flex items-center gap-1.5">
//                               <Clock className="h-3.5 w-3.5" />
//                               Last visit: {new Date(patient.lastVisit).toLocaleDateString()}
//                             </span>
//                           </div>
//                         </div>
//                         <Check
//                           className={cn(
//                             "ml-auto h-5 w-5 text-blue-600",
//                             selectedPatient?.id === patient.id ? "opacity-100" : "opacity-0"
//                           )}
//                         />
//                       </div>
//                     </CommandItem>
//                   ))}
//                 </CommandList>
//               </CommandGroup>
//             </Command>
//           </PopoverContent>
//         </Popover>

//         {/* Selected Patient Details */}
//         {selectedPatient && (
//           <div className="p-5 bg-slate-50/80 rounded-xl space-y-5 border border-slate-200 shadow-sm">
//             <div className="flex items-center gap-4">
//               <Avatar className="h-16 w-16 border-2 border-blue-100 shadow-md">
//                 <AvatarImage src={selectedPatient.avatar} />
//                 <AvatarFallback className="text-xl bg-blue-100 text-blue-700">
//                   {selectedPatient.name.split(' ').map((n: string) => n[0]).join('')}
//                 </AvatarFallback>
//               </Avatar>
//               <div>
//                 <h3 className="font-semibold text-xl text-slate-800 mb-1">{selectedPatient.name}</h3>
//                 <div className="flex items-center gap-3">
//                   <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200 shadow-sm">
//                     ID: {selectedPatient.id}
//                   </Badge>
//                   <p className="text-sm text-slate-600">
//                     {selectedPatient.age} years • {selectedPatient.gender}
//                   </p>
//                 </div>
//               </div>
//             </div>
            
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//               <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
//                 <div className="p-2 rounded-full bg-blue-50 text-blue-600">
//                   <Phone className="h-4 w-4" />
//                 </div>
//                 <span className="text-slate-700">{selectedPatient.phone}</span>
//               </div>
//               <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
//                 <div className="p-2 rounded-full bg-blue-50 text-blue-600">
//                   <Mail className="h-4 w-4" />
//                 </div>
//                 <span className="text-slate-700">{selectedPatient.email}</span>
//               </div>
//               <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200 shadow-sm md:col-span-2">
//                 <div className="p-2 rounded-full bg-blue-50 text-blue-600">
//                   <Calendar className="h-4 w-4" />
//                 </div>
//                 <span className="text-slate-700">Last visit: {new Date(selectedPatient.lastVisit).toLocaleDateString('en-US', {
//                   year: 'numeric',
//                   month: 'long',
//                   day: 'numeric'
//                 })}</span>
//               </div>
//             </div>

//             {selectedPatient.conditions.length > 0 ? (
//               <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
//                 <p className="font-medium text-slate-800 mb-3 flex items-center gap-2">
//                   <FileText className="h-4 w-4 text-blue-600" />
//                   Known Conditions
//                 </p>
//                 <div className="flex flex-wrap gap-2">
//                   {selectedPatient.conditions.map((condition: string) => (
//                     <Badge key={condition} variant="outline" className="px-3 py-1 text-sm shadow-sm border-slate-200 bg-slate-50">
//                       {condition}
//                     </Badge>
//                   ))}
//                 </div>
//               </div>
//             ) : (
//               <div className="p-4 bg-white rounded-lg border border-slate-200 shadow-sm text-center text-slate-500">
//                 No known medical conditions recorded for this patient.
//               </div>
//             )}
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   )
// }
