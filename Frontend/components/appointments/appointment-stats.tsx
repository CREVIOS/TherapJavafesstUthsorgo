// "use client"

// import { useState, useEffect } from "react"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Calendar, Clock, Users, CheckCircle } from "lucide-react"
// import { cn } from "@/lib/utils"
// import { getProviderAppointments, type AppointmentWithPatient } from "@/lib/api"
// import { useAuth } from "@/contexts/auth-context"

// export function AppointmentStats() {
//   const [appointments, setAppointments] = useState<AppointmentWithPatient[]>([])
//   const [loading, setLoading] = useState(true)
//   const { state } = useAuth()

//   // Fetch appointments on component mount
//   useEffect(() => {
//     const fetchAppointments = async () => {
//       if (!state.user?.id) {
//         console.log('No user ID available for stats, skipping appointment fetch')
//         setLoading(false)
//         return
//       }

//       try {
//         setLoading(true)
//         console.log('Fetching appointments for stats, provider:', state.user.id)
//         const data = await getProviderAppointments(state.user.id)
//         console.log('Fetched appointments for stats:', data)
//         setAppointments(data)
//       } catch (err) {
//         console.error('Failed to fetch appointments for stats:', err)
//       } finally {
//         setLoading(false)
//       }
//     }

//     if (state.user?.id) {
//       fetchAppointments()
//     }
//   }, [state.user?.id])

//   // Calculate stats from real data
//   const today = new Date()
//   const todayAppointments = appointments.filter(appointment => {
//     const appointmentDate = new Date(appointment.appointment_date)
//     return appointmentDate.toDateString() === today.toDateString()
//   })

//   const thisWeekAppointments = appointments.filter(appointment => {
//     const appointmentDate = new Date(appointment.appointment_date)
//     const weekStart = new Date(today)
//     weekStart.setDate(today.getDate() - today.getDay())
//     const weekEnd = new Date(weekStart)
//     weekEnd.setDate(weekStart.getDate() + 6)
//     return appointmentDate >= weekStart && appointmentDate <= weekEnd
//   })

//   const uniquePatients = new Set(appointments.map(apt => apt.patient_id)).size
//   const completedToday = todayAppointments.filter(apt => apt.status === 'COMPLETED').length
//   const remainingToday = todayAppointments.filter(apt => 
//     apt.status === 'SCHEDULED' || apt.status === 'CONFIRMED' || apt.status === 'IN_PROGRESS'
//   ).length

//   // const stats = [
//   //   {
//   //     title: "Today's Appointments",
//   //     value: todayAppointments.length.toString(),
//   //     change: `${remainingToday} remaining`,
//   //     icon: Calendar,
//   //     color: "blue",
//   //     barColor: "bg-gradient-to-r from-blue-500 to-blue-600",
//   //   },
//   //   {
//   //     title: "This Week",
//   //     value: thisWeekAppointments.length.toString(),
//   //     change: `${thisWeekAppointments.filter(apt => apt.status === 'COMPLETED').length} completed`,
//   //     icon: Clock,
//   //     color: "indigo",
//   //     barColor: "bg-gradient-to-r from-indigo-500 to-indigo-600",
//   //   },
//   //   {
//   //     title: "Total Patients",
//   //     value: uniquePatients.toString(),
//   //     change: `${appointments.length} total appointments`,
//   //     icon: Users,
//   //     color: "violet",
//   //     barColor: "bg-gradient-to-r from-violet-500 to-violet-600",
//   //   },
//   //   {
//   //     title: "Completed Today",
//   //     value: completedToday.toString(),
//   //     change: `${remainingToday} remaining`,
//   //     icon: CheckCircle,
//   //     color: "emerald",
//   //     barColor: "bg-gradient-to-r from-emerald-500 to-emerald-600",
//   //   },
//   // ]

//   const getColorClasses = (color: string) => {
//     const baseClasses = "transition-all duration-300"
//     switch (color) {
//       case "blue":
//         return {
//           icon: cn(baseClasses, "text-blue-600"),
//           background: "bg-blue-50 group-hover:bg-blue-100",
//           value: "text-blue-700",
//           border: "border-blue-100 group-hover:border-blue-200",
//         }
//       case "indigo":
//         return {
//           icon: cn(baseClasses, "text-indigo-600"),
//           background: "bg-indigo-50 group-hover:bg-indigo-100",
//           value: "text-indigo-700",
//           border: "border-indigo-100 group-hover:border-indigo-200",
//         }
//       case "violet":
//         return {
//           icon: cn(baseClasses, "text-violet-600"),
//           background: "bg-violet-50 group-hover:bg-violet-100",
//           value: "text-violet-700",
//           border: "border-violet-100 group-hover:border-violet-200",
//         }
//       case "emerald":
//         return {
//           icon: cn(baseClasses, "text-emerald-600"),
//           background: "bg-emerald-50 group-hover:bg-emerald-100",
//           value: "text-emerald-700",
//           border: "border-emerald-100 group-hover:border-emerald-200",
//         }
//       default:
//         return {
//           icon: cn(baseClasses, "text-slate-600"),
//           background: "bg-slate-50 group-hover:bg-slate-100",
//           value: "text-slate-700",
//           border: "border-slate-200 group-hover:border-slate-300",
//         }
//     }
//   }

//   // if (loading) {
//   //   return (
//   //     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
//   //       {[1, 2, 3, 4].map((i) => (
//   //         <Card key={i} className="group overflow-hidden border border-slate-200 shadow-md">
//   //           <div className="absolute h-1.5 w-full top-0 left-0 bg-slate-300 opacity-80"></div>
//   //           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
//   //             <div className="h-4 bg-slate-200 rounded animate-pulse w-24"></div>
//   //             <div className="p-2.5 rounded-full bg-slate-100 animate-pulse w-8 h-8"></div>
//   //           </CardHeader>
//   //           <CardContent>
//   //             <div className="h-8 bg-slate-200 rounded animate-pulse w-16 mb-2"></div>
//   //             <div className="h-3 bg-slate-200 rounded animate-pulse w-20"></div>
//   //           </CardContent>
//   //         </Card>
//   //       ))}
//   //     </div>
//   //   )
//   // }

//   // return (
//   //   // <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
//   //   //   {stats.map((stat, index) => {
//   //   //     const colors = getColorClasses(stat.color)
//   //   //     return (
//   //   //       <Card 
//   //   //         key={index}
//   //   //         className={cn(
//   //   //           "group overflow-hidden border",
//   //   //           colors.border,
//   //   //           "shadow-md hover:shadow-lg transition-all duration-300"
//   //   //         )}
//   //   //       >
//   //   //         <div className={`absolute h-1.5 w-full top-0 left-0 ${stat.barColor} opacity-80`}></div>
//   //   //         <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
//   //   //           <CardTitle className={`text-sm font-medium group-hover:${colors.value} transition-colors duration-200`}>
//   //   //             {stat.title}
//   //   //           </CardTitle>
//   //   //           <div className={cn("p-2.5 rounded-full", colors.background, "shadow-sm group-hover:shadow")}>
//   //   //             <stat.icon className={cn("h-4 w-4", colors.icon)} />
//   //   //           </div>
//   //   //         </CardHeader>
//   //   //         <CardContent>
//   //   //           <div className={cn("text-3xl font-bold text-slate-800 flex items-center group-hover:scale-105 origin-left", "transition-transform duration-300")}>
//   //   //             {stat.value}
//   //   //           </div>
//   //   //           <p className="text-xs text-slate-500 mt-2">{stat.change}</p>
//   //   //         </CardContent>
//   //   //       </Card>
//   //   //     )
//   //   //   })}
//   //   // </div>
//   // )
// }