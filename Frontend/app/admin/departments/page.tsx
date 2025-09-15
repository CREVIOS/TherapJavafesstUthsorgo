"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Building2, 
  Plus, 
  Search, 
  Mail, 
  Phone, 
  MapPin, 
  Users, 
  Briefcase,
  Stethoscope,
  UserPlus,
  FileText,
  MoreHorizontal,
  CalendarClock
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ProviderItem {
  id: string
  name: string
  email: string
  phone?: string
  specialization: string
  location?: string
}

// Sample department data with more details
const departmentDetails = {
  "Cardiology": {
    icon: "heart",
    description: "Specializes in diagnosing and treating heart conditions",
    providers: 12,
    patients: 156,
    color: "bg-red-100 text-red-700"
  },
  "Neurology": {
    icon: "brain",
    description: "Focuses on disorders of the nervous system",
    providers: 8,
    patients: 98,
    color: "bg-purple-100 text-purple-700"
  },
  "Pediatrics": {
    icon: "baby",
    description: "Medical care for infants, children, and adolescents",
    providers: 15,
    patients: 203,
    color: "bg-blue-100 text-blue-700"
  },
  "Orthopedics": {
    icon: "bone",
    description: "Treats conditions involving the musculoskeletal system",
    providers: 10,
    patients: 145,
    color: "bg-green-100 text-green-700"
  },
  "Dermatology": {
    icon: "skin",
    description: "Focuses on diseases of the skin, hair, and nails",
    providers: 6,
    patients: 87,
    color: "bg-yellow-100 text-yellow-700"
  }
};

// Get department icon based on name
const getDepartmentIcon = (dept: string) => {
  switch(dept.toLowerCase()) {
    case "cardiology": return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    );
    case "neurology": return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 0-2.04-3.44H3" />
        <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 1 2.04-3.44H21" />
        <path d="M12 2v20" />
      </svg>
    );
    case "pediatrics": return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12h.01" />
        <path d="M15 12h.01" />
        <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" />
        <path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" />
      </svg>
    );
    case "orthopedics": return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 3h.01" />
        <path d="M5 3h.01" />
        <path d="M12 3h.01" />
        <path d="M12 10h.01" />
        <path d="M12 17h.01" />
        <path d="M19 10h.01" />
        <path d="M19 17h.01" />
        <path d="M5 10h.01" />
        <path d="M5 17h.01" />
      </svg>
    );
    case "dermatology": return (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0" />
        <path d="m12 12 9-3" />
        <path d="M12 12 3 9" />
        <path d="m12 12 3 9" />
        <path d="M12 12 9 3" />
      </svg>
    );
    default: return <Building2 className="h-5 w-5" />;
  }
};

// Get department color based on name
const getDepartmentColor = (dept: string) => {
  const details = departmentDetails[dept as keyof typeof departmentDetails];
  return details?.color || "bg-blue-100 text-blue-700";
};

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<string[]>([])
  const [activeDept, setActiveDept] = useState<string | null>(null)
  const [providers, setProviders] = useState<ProviderItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    const load = async () => {
      const list = await apiGet<string[]>("/departments")
      setDepartments(list)
      if (list.length > 0) setActiveDept(list[0])
    }
    load()
  }, [])

  useEffect(() => {
    const loadProviders = async () => {
      if (!activeDept) return
      setLoading(true)
      try {
        const data = await apiGet<ProviderItem[]>(`/departments/${encodeURIComponent(activeDept)}/providers`)
        setProviders(data)
      } finally {
        setLoading(false)
      }
    }
    loadProviders()
  }, [activeDept])

  // Get user initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Filter providers based on search term
  const filteredProviders = providers.filter(provider => 
    provider.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (provider.location && provider.location.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <AdminLayout 
      title="Departments" 
      description="Manage hospital departments and healthcare providers"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">All Departments</h2>
            <Badge variant="outline" className="ml-2">
              {departments.length} total
            </Badge>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {departments.length === 0 ? (
            // Loading skeletons
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardHeader className="pb-2">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-12" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            departments.map((dept) => {
              const details = departmentDetails[dept as keyof typeof departmentDetails];
              const isActive = activeDept === dept;
              
              return (
                <Card 
                  key={dept} 
                  className={`overflow-hidden cursor-pointer transition-all duration-200 ${
                    isActive 
                      ? 'ring-2 ring-blue-500 shadow-md' 
                      : 'hover:shadow-md hover:border-blue-200'
                  }`}
                  onClick={() => setActiveDept(dept)}
                >
                  <CardHeader className={`pb-2 ${isActive ? 'bg-blue-50' : ''}`}>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-base">{dept}</CardTitle>
                      {isActive && (
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">
                          Selected
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="line-clamp-2 h-10">
                      {details?.description || `Department of ${dept}`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div className={`p-2 rounded-full ${getDepartmentColor(dept)}`}>
                        {getDepartmentIcon(dept)}
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-right">
                        <div className="text-xs text-muted-foreground">Providers</div>
                        <div className="text-xs font-medium">{details?.providers || "—"}</div>
                        <div className="text-xs text-muted-foreground">Patients</div>
                        <div className="text-xs font-medium">{details?.patients || "—"}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
        
        {activeDept && (
          <Card className="shadow-sm transition-all hover:shadow-md mt-8">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${getDepartmentColor(activeDept)}`}>
                    {getDepartmentIcon(activeDept)}
                  </div>
                  <div>
                    <CardTitle>{activeDept} Department</CardTitle>
                    <CardDescription>
                      {departmentDetails[activeDept as keyof typeof departmentDetails]?.description || 
                        `Manage ${activeDept} department providers and resources`}
                    </CardDescription>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Add Provider
                </Button>
              </div>
            </CardHeader>
            
            <CardContent className="pt-4 px-6">
              <Tabs defaultValue="providers" className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-3 mb-6">
                  <TabsTrigger value="providers" className="flex items-center gap-1">
                    <Stethoscope className="h-3.5 w-3.5" />
                    <span>Providers</span>
                  </TabsTrigger>
                  <TabsTrigger value="schedule">
                    <CalendarClock className="h-3.5 w-3.5 mr-1" />
                    <span>Schedule</span>
                  </TabsTrigger>
                  <TabsTrigger value="resources">
                    <FileText className="h-3.5 w-3.5 mr-1" />
                    <span>Resources</span>
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="providers" className="mt-0">
                  <div className="flex items-center justify-between mb-4">
                    <div className="relative w-full max-w-sm">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input 
                        placeholder="Search providers..." 
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="p-4 rounded-md border">
                          <div className="flex items-center gap-3 mb-3">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="space-y-2">
                              <Skeleton className="h-5 w-32" />
                              <Skeleton className="h-4 w-40" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredProviders.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 mb-4">
                        <Users className="h-6 w-6 text-gray-500" />
                      </div>
                      <h3 className="text-lg font-medium">No providers found</h3>
                      <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                        {searchTerm 
                          ? "Try adjusting your search term or add a new provider to this department." 
                          : "There are no providers assigned to this department yet."}
                      </p>
                      <Button className="mt-4 gap-2">
                        <UserPlus className="h-4 w-4" />
                        Add Provider
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {filteredProviders.map((provider) => (
                        <div key={provider.id} className="p-4 rounded-md border bg-white transition-all hover:shadow-md group relative">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="absolute right-2 top-2 h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem>Edit Provider</DropdownMenuItem>
                              <DropdownMenuItem>View Schedule</DropdownMenuItem>
                              <DropdownMenuItem>View Patients</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-red-600">Remove from Department</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          
                          <div className="flex items-center gap-3 mb-3">
                            <Avatar className="h-10 w-10 border border-gray-200">
                              <AvatarFallback className="bg-blue-100 text-blue-800">
                                {getInitials(provider.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-semibold">{provider.name}</div>
                              <div className="text-sm text-blue-600">{provider.specialization}</div>
                            </div>
                          </div>
                          
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Mail className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="truncate">{provider.email}</span>
                            </div>
                            {provider.phone && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Phone className="h-3.5 w-3.5 flex-shrink-0" />
                                <span>{provider.phone}</span>
                              </div>
                            )}
                            {provider.location && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                                <span>{provider.location}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="schedule" className="mt-0">
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="rounded-full bg-blue-100 p-3 mb-4">
                      <CalendarClock className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="text-lg font-medium">Department Schedule</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mt-2">
                      View and manage department schedules, shifts, and availability.
                    </p>
                    <Button className="mt-4">Coming Soon</Button>
                  </div>
                </TabsContent>
                
                <TabsContent value="resources" className="mt-0">
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="rounded-full bg-green-100 p-3 mb-4">
                      <FileText className="h-6 w-6 text-green-600" />
                    </div>
                    <h3 className="text-lg font-medium">Department Resources</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mt-2">
                      Manage department resources, equipment, and documentation.
                    </p>
                    <Button className="mt-4">Coming Soon</Button>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  )
}


