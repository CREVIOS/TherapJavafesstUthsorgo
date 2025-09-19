// "use client"

// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Users, UserPlus, Activity, Calendar } from "lucide-react"

// export function PatientStats() {
//   const stats = [
//     {
//       title: "Total Patients",
//       value: "247",
//       change: "+12 this month",
//       icon: Users,
//       color: "text-blue-600",
//       bgColor: "bg-blue-50",
//       borderColor: "border-blue-100",
//       hoverBg: "group-hover:bg-blue-100",
//       hoverText: "group-hover:text-blue-700",
//       hoverBorder: "group-hover:border-blue-200",
//       barColor: "bg-gradient-to-r from-blue-500 to-blue-600",
//     },
//     {
//       title: "New Patients",
//       value: "18",
//       change: "+3 this week",
//       icon: UserPlus,
//       color: "text-green-600",
//       bgColor: "bg-green-50",
//       borderColor: "border-green-100",
//       hoverBg: "group-hover:bg-green-100",
//       hoverText: "group-hover:text-green-700",
//       hoverBorder: "group-hover:border-green-200",
//       barColor: "bg-gradient-to-r from-green-500 to-green-600",
//     },
//     {
//       title: "Active Cases",
//       value: "89",
//       change: "Currently ongoing",
//       icon: Activity,
//       color: "text-amber-600",
//       bgColor: "bg-amber-50",
//       borderColor: "border-amber-100",
//       hoverBg: "group-hover:bg-amber-100",
//       hoverText: "group-hover:text-amber-700",
//       hoverBorder: "group-hover:border-amber-200",
//       barColor: "bg-gradient-to-r from-amber-500 to-amber-600",
//     },
//     {
//       title: "Appointments Today",
//       value: "12",
//       change: "8 completed",
//       icon: Calendar,
//       color: "text-violet-600",
//       bgColor: "bg-violet-50",
//       borderColor: "border-violet-100",
//       hoverBg: "group-hover:bg-violet-100",
//       hoverText: "group-hover:text-violet-700",
//       hoverBorder: "group-hover:border-violet-200",
//       barColor: "bg-gradient-to-r from-violet-500 to-violet-600",
//     },
//   ]

//   return (
//     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//       {stats.map((stat, index) => (
//         <Card key={index} className={`group overflow-hidden border ${stat.borderColor} hover:shadow-md transition-all duration-300 ${stat.hoverBorder}`}>
//           <div className={`absolute h-1.5 w-full top-0 left-0 ${stat.barColor} opacity-80`}></div>
//           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
//             <CardTitle className={`text-sm font-medium ${stat.hoverText} transition-colors duration-200`}>
//               {stat.title}
//             </CardTitle>
//             <div className={`p-2.5 rounded-full ${stat.bgColor} ${stat.hoverBg} transition-all duration-300 shadow-sm group-hover:shadow`}>
//               <stat.icon className={`h-4 w-4 ${stat.color}`} />
//             </div>
//           </CardHeader>
//           <CardContent>
//             <div className="text-3xl font-bold text-slate-800 flex items-center group-hover:scale-105 origin-left transition-transform duration-300">
//               {stat.value}
//             </div>
//             <p className="text-xs text-muted-foreground mt-2">{stat.change}</p>
//           </CardContent>
//         </Card>
//       ))}
//     </div>
//   )
// }
