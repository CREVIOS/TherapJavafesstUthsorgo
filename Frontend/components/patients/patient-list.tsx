"use client"

import React, { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MoreHorizontal, Search, User, Phone, Mail, Calendar, FileText, Pill, Users } from "lucide-react"

export function PatientList() {
  const [searchTerm, setSearchTerm] = useState("")
  const [patients, setPatients] = useState<any[]>([])
  const { state } = useAuth()
  const { user } = state

  useEffect(() => {
    const load = async () => {
      try {
        // Use different endpoints based on user role
        let endpoint = ""
        
        if (user?.role === "admin") {
          endpoint = "/users?sortBy=createdAt&sortDir=desc&size=50"
        } else if (user?.role === "doctor") {
          endpoint = "/patients?sortBy=createdAt&sortDir=desc&size=50"
        } else if (user?.role === "patient") {
          endpoint = `/patients/${user.id}`
        } else {
          console.warn("Unknown user role or not authenticated")
          return
        }
        
        const response = await apiGet<any>(endpoint)
        let items = []
        
        if (user?.role === "patient") {
          // Single patient response format
          items = [{
            id: response.id || user.id,
            name: response.name || user.name,
            email: response.email || user.email,
            phone: response.phone || user.phone || "",
            dateOfBirth: response.date_of_birth || response.dateOfBirth || "",
            gender: response.gender || "",
            lastVisit: "",
            status: response.is_active ? "active" : "inactive",
            conditions: response.conditions || [],
            medications: response.medications || [],
            allergies: response.allergies || [],
            emergencyContact: response.emergency_contact || "",
          }]
        } else {
          // List response format
          items = (response?.content || []).map((u: any) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone || "",
            dateOfBirth: u.date_of_birth || u.dateOfBirth || "",
            gender: u.gender || "",
            lastVisit: "",
            status: u.is_active ? "active" : "inactive",
            conditions: u.conditions || [],
            medications: u.medications || [],
            allergies: u.allergies || [],
            emergencyContact: u.emergency_contact || "",
          }))
        }
        
        setPatients(items)
      } catch (e) {
        console.error("Error fetching patient data:", e)
        // Handle error - set empty data
        setPatients([])
      }
    }
    
    if (user) {
      load()
    }
  }, [user])

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.conditions.some((condition: string) => condition.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Active</Badge>
      case "inactive":
        return <Badge variant="secondary">Inactive</Badge>
      case "discharged":
        return <Badge variant="outline">Discharged</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date()
    const birthDate = new Date(dateOfBirth)
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  return (
    <div className="space-y-4">
      
        <div className="flex flex-col space-y-1.5 p-6 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100/80">
          <div className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-2.5 text-slate-800">
            <div className="p-2 rounded-md bg-blue-100 text-blue-700 shadow-sm">
              <Users className="w-5 h-5" />
            </div>
            All Patients
          </div>
          <div className="text-sm text-muted-foreground">Complete patient database with medical records</div>
          <div className="flex items-center gap-4 pt-5">
            <div className="relative flex-1 max-w-sm">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 bg-slate-50 rounded-full p-1">
                <Search className="h-4 w-4" />
              </div>
              <Input
                placeholder="Search patients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-slate-200 focus:border-blue-300 focus:ring-blue-200 transition-all duration-300 shadow-sm"
              />
            </div>
          </div>
        </div>
        <div className="p-6 pt-0">
          <div className="rounded-lg border border-slate-200 overflow-hidden shadow-sm">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-medium">Patient</TableHead>
                  <TableHead className="font-medium">Age/Gender</TableHead>
                  <TableHead className="font-medium">Contact</TableHead>
                  <TableHead className="font-medium">Last Visit</TableHead>
                  <TableHead className="font-medium">Status</TableHead>
                  <TableHead className="font-medium">Conditions</TableHead>
                  <TableHead className="text-right font-medium">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.map((patient) => (
                  <TableRow key={patient.id} className="group hover:bg-slate-50/80">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center shadow-sm group-hover:bg-blue-200 transition-colors duration-300">
                          <User className="w-4.5 h-4.5 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium group-hover:text-blue-700 transition-colors duration-200">{patient.name}</div>
                          <div className="text-xs text-muted-foreground">ID: {patient.id}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{calculateAge(patient.dateOfBirth)} years</div>
                        <div className="text-xs text-muted-foreground">{patient.gender}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1.5">
                        <div className="text-sm flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-500" />
                          {patient.phone}
                        </div>
                        <div className="text-sm flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-500" />
                          {patient.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        {patient.lastVisit || "No recent visits"}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(patient.status)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {patient.conditions.slice(0, 2).map((condition: string) => (
                          <Badge key={condition} variant="outline" className="text-xs shadow-sm">
                            {condition}
                          </Badge>
                        ))}
                        {patient.conditions.length > 2 && (
                          <Badge variant="outline" className="text-xs shadow-sm">
                            +{patient.conditions.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-70 group-hover:opacity-100 transition-opacity duration-200">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 shadow-lg">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <Dialog>
                            <DialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="flex items-center cursor-pointer">
                                <FileText className="w-4 h-4 mr-2.5 text-blue-600" />
                                <span>View Full Record</span>
                              </DropdownMenuItem>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                                  <User className="w-5 h-5 text-blue-600" />
                                  {patient.name} - Medical Record
                                </DialogTitle>
                                <DialogDescription>Complete patient information and medical history</DialogDescription>
                              </DialogHeader>
                              <Tabs defaultValue="overview" className="w-full">
                                <TabsList className="grid w-full grid-cols-4 mb-6">
                                  <TabsTrigger value="overview" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">Overview</TabsTrigger>
                                  <TabsTrigger value="conditions" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">Conditions</TabsTrigger>
                                  <TabsTrigger value="medications" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">Medications</TabsTrigger>
                                  <TabsTrigger value="history" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">History</TabsTrigger>
                                </TabsList>
                                <TabsContent value="overview" className="space-y-6">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                                      <label className="text-sm font-medium text-slate-700">Full Name</label>
                                      <p className="text-sm text-slate-800 mt-1.5">{patient.name}</p>
                                    </div>
                                    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                                      <label className="text-sm font-medium text-slate-700">Date of Birth</label>
                                      <p className="text-sm text-slate-800 mt-1.5">
                                        {patient.dateOfBirth} <span className="text-blue-600 font-medium">({calculateAge(patient.dateOfBirth)} years old)</span>
                                      </p>
                                    </div>
                                    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                                      <label className="text-sm font-medium text-slate-700">Gender</label>
                                      <p className="text-sm text-slate-800 mt-1.5">{patient.gender || "Not specified"}</p>
                                    </div>
                                    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                                      <label className="text-sm font-medium text-slate-700">Phone</label>
                                      <p className="text-sm text-slate-800 mt-1.5 flex items-center gap-1.5">
                                        <Phone className="w-3.5 h-3.5 text-blue-600" />
                                        {patient.phone}
                                      </p>
                                    </div>
                                    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                                      <label className="text-sm font-medium text-slate-700">Email</label>
                                      <p className="text-sm text-slate-800 mt-1.5 flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                                        {patient.email}
                                      </p>
                                    </div>
                                    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                                      <label className="text-sm font-medium text-slate-700">Emergency Contact</label>
                                      <p className="text-sm text-slate-800 mt-1.5">{patient.emergencyContact || "Not provided"}</p>
                                    </div>
                                  </div>
                                </TabsContent>
                                
                                <TabsContent value="conditions" className="space-y-5">
                                  <div className="text-center py-6 text-muted-foreground bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                    No conditions recorded
                                  </div>
                                </TabsContent>
                                
                                <TabsContent value="medications" className="space-y-5">
                                  <div className="text-center py-6 text-muted-foreground bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                    No medications recorded
                                  </div>
                                </TabsContent>
                                
                                <TabsContent value="history" className="space-y-5">
                                  <div className="text-center py-6 text-muted-foreground bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                    No recent visits recorded
                                  </div>
                                </TabsContent>
                              </Tabs>
                            </DialogContent>
                          </Dialog>
                          <DropdownMenuItem className="flex items-center cursor-pointer">
                            <Calendar className="w-4 h-4 mr-2.5 text-indigo-600" />
                            <span>Schedule Appointment</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="flex items-center cursor-pointer">
                            <FileText className="w-4 h-4 mr-2.5 text-emerald-600" />
                            <span>Edit Patient</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="flex items-center cursor-pointer">
                            <Mail className="w-4 h-4 mr-2.5 text-amber-600" />
                            <span>Send Message</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredPatients.length === 0 && (
              <div className="text-center py-10 text-muted-foreground bg-slate-50 rounded-lg border border-dashed border-slate-200 my-6">
                <Users className="w-14 h-14 mx-auto mb-4 opacity-50 text-blue-600" />
                <p className="text-lg">No patients found matching your search.</p>
                <p className="text-sm text-slate-500 mt-1">Try adjusting your search terms.</p>
              </div>
            )}
          </div>
        </div>
     
    </div>
  )
}