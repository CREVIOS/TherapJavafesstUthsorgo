"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Building2,
  Heart,
  Brain,
  Baby,
  Bone,
  Stethoscope,
  Search,
  Mail,
  Phone,
  MapPin,
  Users,
  Star,
  Calendar,
  Clock,
  UserRound,
  ChevronRight,
} from "lucide-react"
import { apiGet } from "@/lib/api"
import { cn } from "@/lib/utils"
import { DoctorAvailabilityModal } from "./doctor-availability-modal"

interface ProviderItem {
  id: string
  name: string
  email: string
  phone?: string
  specialization: string
  location?: string
  experienceYears?: number
  verified?: boolean
}

// Department details with icons and descriptions
const departmentDetails = {
  "Cardiology": {
    icon: "heart",
    description: "Specializes in diagnosing and treating heart conditions"
  },
  "Neurology": {
    icon: "brain",
    description: "Focuses on disorders of the nervous system"
  },
  "Pediatrics": {
    icon: "baby",
    description: "Medical care for infants, children, and adolescents"
  },
  "Orthopedics": {
    icon: "bone",
    description: "Treats conditions involving the musculoskeletal system"
  },
  "Dermatology": {
    icon: "skin",
    description: "Focuses on diseases of the skin, hair, and nails"
  },
  "Internal Medicine": {
    icon: "stethoscope",
    description: "Comprehensive adult medical care and diagnosis"
  },
  "Emergency Medicine": {
    icon: "building2",
    description: "Urgent medical care for acute conditions"
  }
}

// Predefined color schemes for dynamic assignment
const colorSchemes = [
  "bg-red-100 text-red-700 border-red-200",
  "bg-purple-100 text-purple-700 border-purple-200",
  "bg-blue-100 text-blue-700 border-blue-200",
  "bg-green-100 text-green-700 border-green-200",
  "bg-yellow-100 text-yellow-700 border-yellow-200"
]

// Get department icon based on name
const getDepartmentIcon = (dept: string) => {
  const details = departmentDetails[dept as keyof typeof departmentDetails]
  const iconName = details?.icon || "building2"
  
  switch (iconName) {
    case "heart": return <Heart className="h-5 w-5" />
    case "brain": return <Brain className="h-5 w-5" />
    case "baby": return <Baby className="h-5 w-5" />
    case "bone": return <Bone className="h-5 w-5" />
    case "skin": return <UserRound className="h-5 w-5" />
    case "stethoscope": return <Stethoscope className="h-5 w-5" />
    default: return <Building2 className="h-5 w-5" />
  }
}

// Get department color based on department index in the list
const getDepartmentColor = (dept: string, deptIndex: number) => {
  return colorSchemes[deptIndex % colorSchemes.length]
}

// Get user initials for avatar
const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2)
}

export function DepartmentsSection() {
  const [departments, setDepartments] = useState<string[]>([])
  const [selectedDept, setSelectedDept] = useState<string | null>(null)
  const [providers, setProviders] = useState<ProviderItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState<ProviderItem | null>(null)

  // Load departments on component mount
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        // Get all providers to extract unique specializations
        const response = await apiGet<{content: ProviderItem[], totalElements: number}>("/providers?size=1000")
        const specializations = [...new Set(response.content.map(p => p.specialization).filter(Boolean))]
        setDepartments(specializations)
      } catch (error) {
        console.error("Failed to load departments:", error)
        // Fallback to hardcoded departments if API fails
        setDepartments(Object.keys(departmentDetails))
      }
    }
    loadDepartments()
  }, [])

  // Load providers when department is selected
  useEffect(() => {
    const loadProviders = async () => {
      if (!selectedDept) return
      setLoading(true)
      try {
        const response = await apiGet<{content: ProviderItem[], totalElements: number}>(`/providers?specialization=${encodeURIComponent(selectedDept)}&size=100`)
        setProviders(response.content)
      } catch (error) {
        console.error("Failed to load providers:", error)
        setProviders([])
      } finally {
        setLoading(false)
      }
    }
    loadProviders()
  }, [selectedDept])

  // Filter providers based on search term
  const filteredProviders = providers.filter(provider => 
    provider.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (provider.location && provider.location.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  // Handle opening availability modal
  const handleSeeAvailability = (provider: ProviderItem) => {
    setSelectedDoctor(provider)
    setAvailabilityModalOpen(true)
  }

  const handleDepartmentClick = (dept: string) => {
    setSelectedDept(dept)
    setSearchTerm("")
    setIsModalOpen(true)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="space-y-6"
    >
      {/* Section Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">Browse by Department</h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Explore our medical departments and find the right specialist for your healthcare needs
        </p>
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {departments.length === 0 ? (
          // Loading skeleton
          Array.from({ length: 8 }).map((_, index) => (
            <Card key={index} className="overflow-hidden">
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
              </CardHeader>
              <CardContent className="pt-0">
                <Skeleton className="h-8 w-8 rounded-full mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))
        ) : (
          departments.map((dept, index) => {
            const details = departmentDetails[dept as keyof typeof departmentDetails]
            const colorClass = getDepartmentColor(dept, index)
            
            return (
              <Card 
                key={dept} 
                className="overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-md hover:border-blue-200 group"
                onClick={() => handleDepartmentClick(dept)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <div className={cn("p-2 rounded-lg border flex-shrink-0", colorClass)}>
                      {getDepartmentIcon(dept)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-semibold text-gray-900 group-hover:text-blue-700 transition-colors truncate">
                          {dept}
                        </CardTitle>
                        <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-blue-500 transition-colors flex-shrink-0 ml-2" />
                      </div>
                      <CardDescription className="line-clamp-2 text-sm text-gray-600 mt-1">
                        {details?.description || `Department of ${dept}`}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            )
          })
        )}
      </div>

      {/* Department Doctors Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              {selectedDept} Department
            </DialogTitle>
            <DialogDescription>
              {departmentDetails[selectedDept as keyof typeof departmentDetails]?.description || 
               `Meet our ${selectedDept} specialists`}
            </DialogDescription>
          </DialogHeader>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search doctors by name, specialization, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Doctors List */}
          <ScrollArea className="max-h-[400px] pr-4">
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 border rounded-lg">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProviders.length > 0 ? (
              <div className="space-y-4">
                {filteredProviders.map((provider) => (
                  <div
                    key={provider.id}
                    className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:border-blue-200 hover:shadow-sm transition-all duration-200"
                  >
                    <Avatar className="h-12 w-12">
                      <AvatarImage src="/placeholder.svg" />
                      <AvatarFallback className="bg-blue-100 text-blue-700 font-medium">
                        {getInitials(provider.name)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {provider.name}
                        </h3>
                        {provider.verified && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                            Verified
                          </Badge>
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">
                        {provider.specialization}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        {provider.email && (
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{provider.email}</span>
                          </div>
                        )}
                        {provider.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            <span>{provider.phone}</span>
                          </div>
                        )}
                        {provider.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate">{provider.location}</span>
                          </div>
                        )}
                        {provider.experienceYears && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{provider.experienceYears} years exp</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="text-sm font-medium text-gray-700">4.8</span>
                      </div>
                      <Button 
                        size="sm" 
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={() => handleSeeAvailability(provider)}
                      >
                        <Calendar className="h-3 w-3 mr-1" />
                        See Availability
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Stethoscope className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-700 mb-2">No doctors found</h3>
                <p className="text-gray-500">
                  {searchTerm 
                    ? "No doctors match your search criteria" 
                    : "No doctors available in this department"}
                </p>
              </div>
            )}
          </ScrollArea>

          <Separator />
          
          <div className="flex justify-between items-center text-sm text-gray-500">
            <span>
              {loading 
                ? "Loading..." 
                : `${filteredProviders.length} doctor${filteredProviders.length !== 1 ? 's' : ''} found`}
            </span>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Doctor Availability Modal */}
      {selectedDoctor && (
        <DoctorAvailabilityModal
          isOpen={availabilityModalOpen}
          onClose={() => setAvailabilityModalOpen(false)}
          doctorId={selectedDoctor.id}
          doctorName={selectedDoctor.name}
          doctorSpecialization={selectedDoctor.specialization}
        />
      )}
    </motion.div>
  )
}
