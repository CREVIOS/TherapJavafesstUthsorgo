"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  UserPlus, 
  User, 
  Stethoscope, 
  Shield, 
  Mail, 
  Phone, 
  Calendar,
  MapPin,
  FileText,
  GraduationCap,
  Heart,
  Droplets,
  Ruler,
  Weight,
  Briefcase,
  Users,
  AlertCircle,
  CheckCircle2,
  Loader2
} from "lucide-react"
import { apiPost } from "@/lib/api"
import { toast } from "@/hooks/use-toast"

// Form validation schemas
const baseUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  role: z.enum(["PATIENT", "PROVIDER", "ADMIN"]),
  isActive: z.boolean().default(true),
  pushNotificationsEnabled: z.boolean().default(true),
  emailNotificationsEnabled: z.boolean().default(true),
})

const patientSchema = baseUserSchema.extend({
  role: z.literal("PATIENT"),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),
  bloodType: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
  height: z.number().min(50).max(300).optional(),
  weight: z.number().min(10).max(500).optional(),
  occupation: z.string().optional(),
  maritalStatus: z.string().optional(),
  address: z.string().optional(),
  allergies: z.array(z.string()).default([]),
  emergencyContact: z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    relationship: z.string().optional(),
  }).optional(),
  emergencyPhone: z.string().optional(),
  medicalHistory: z.string().optional(),
})

const providerSchema = baseUserSchema.extend({
  role: z.literal("PROVIDER"),
  specialization: z.string().min(2, "Specialization is required"),
  licenseNumber: z.string().min(5, "License number must be at least 5 characters"),
  location: z.string().optional(),
  experienceYears: z.number().min(0).max(50).optional(),
  isVerified: z.boolean().default(false),
  qualifications: z.string().optional(),
  bio: z.string().optional(),
  availability: z.object({
    monday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
    tuesday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
    wednesday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
    thursday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
    friday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
    saturday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
    sunday: z.object({ start: z.string(), end: z.string(), available: z.boolean() }).optional(),
  }).optional(),
})

const adminSchema = baseUserSchema.extend({
  role: z.literal("ADMIN"),
  accessLevel: z.string().min(1, "Access level is required"),
  department: z.string().optional(),
  permissions: z.record(z.boolean()).optional(),
})

type FormData = z.infer<typeof baseUserSchema> & {
  // Patient fields
  dateOfBirth?: string
  gender?: "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY"
  bloodType?: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"
  height?: number
  weight?: number
  occupation?: string
  maritalStatus?: string
  address?: string
  allergies?: string[]
  emergencyContact?: {
    name?: string
    phone?: string
    relationship?: string
  }
  emergencyPhone?: string
  medicalHistory?: string
  // Provider fields
  specialization?: string
  licenseNumber?: string
  location?: string
  experienceYears?: number
  isVerified?: boolean
  qualifications?: string
  bio?: string
  availability?: any
  // Admin fields
  accessLevel?: string
  department?: string
  permissions?: Record<string, boolean>
}

interface AddUserDialogProps {
  onUserAdded?: () => void
}

export function AddUserDialog({ onUserAdded }: AddUserDialogProps) {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedRole, setSelectedRole] = useState<"PATIENT" | "PROVIDER" | "ADMIN">("PATIENT")

  const form = useForm<FormData>({
    resolver: zodResolver(
      selectedRole === "PATIENT" ? patientSchema :
      selectedRole === "PROVIDER" ? providerSchema :
      adminSchema
    ),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      role: "PATIENT",
      isActive: true,
      pushNotificationsEnabled: true,
      emailNotificationsEnabled: true,
      allergies: [],
      emergencyContact: {},
      isVerified: false,
      availability: {},
    },
  })

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    try {
      // Prepare the data based on user role
      const userData = {
        ...data,
        // Convert allergies array to string array if it's not already
        allergies: Array.isArray(data.allergies) ? data.allergies : [],
        // Convert height and weight to integers if they exist
        height: data.height ? parseInt(data.height.toString()) : undefined,
        weight: data.weight ? parseInt(data.weight.toString()) : undefined,
        experienceYears: data.experienceYears ? parseInt(data.experienceYears.toString()) : undefined,
      }

      console.log("Submitting user data:", userData)
      
      const response = await apiPost("/users", userData)
      
      if (response) {
        toast({
          title: "Success",
          description: `${selectedRole} user created successfully`,
        })
        setOpen(false)
        form.reset()
        onUserAdded?.()
      }
    } catch (error) {
      console.error("Error creating user:", error)
      toast({
        title: "Error",
        description: "Failed to create user. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRoleChange = (role: "PATIENT" | "PROVIDER" | "ADMIN") => {
    setSelectedRole(role)
    form.setValue("role", role)
    // Reset form when role changes
    form.reset({
      name: "",
      email: "",
      phone: "",
      role: role,
      isActive: true,
      pushNotificationsEnabled: true,
      emailNotificationsEnabled: true,
      allergies: [],
      emergencyContact: {},
      isVerified: false,
      availability: {},
    })
  }

  const addAllergy = () => {
    const currentAllergies = form.getValues("allergies") || []
    form.setValue("allergies", [...currentAllergies, ""])
  }

  const removeAllergy = (index: number) => {
    const currentAllergies = form.getValues("allergies") || []
    form.setValue("allergies", currentAllergies.filter((_, i) => i !== index))
  }

  const updateAllergy = (index: number, value: string) => {
    const currentAllergies = form.getValues("allergies") || []
    const newAllergies = [...currentAllergies]
    newAllergies[index] = value
    form.setValue("allergies", newAllergies)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add User
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Add New User
          </DialogTitle>
          <DialogDescription>
            Create a new user account with appropriate role and permissions.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Role Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">User Type</CardTitle>
                <CardDescription>Select the type of user you want to create</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <Button
                    type="button"
                    variant={selectedRole === "PATIENT" ? "default" : "outline"}
                    onClick={() => handleRoleChange("PATIENT")}
                    className="h-auto p-4 flex flex-col items-center gap-2"
                  >
                    <User className="h-6 w-6" />
                    <span className="font-medium">Patient</span>
                    <span className="text-xs text-muted-foreground">Healthcare recipient</span>
                  </Button>
                  <Button
                    type="button"
                    variant={selectedRole === "PROVIDER" ? "default" : "outline"}
                    onClick={() => handleRoleChange("PROVIDER")}
                    className="h-auto p-4 flex flex-col items-center gap-2"
                  >
                    <Stethoscope className="h-6 w-6" />
                    <span className="font-medium">Provider</span>
                    <span className="text-xs text-muted-foreground">Healthcare professional</span>
                  </Button>
                  <Button
                    type="button"
                    variant={selectedRole === "ADMIN" ? "default" : "outline"}
                    onClick={() => handleRoleChange("ADMIN")}
                    className="h-auto p-4 flex flex-col items-center gap-2"
                  >
                    <Shield className="h-6 w-6" />
                    <span className="font-medium">Admin</span>
                    <span className="text-xs text-muted-foreground">System administrator</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Basic Information</CardTitle>
                <CardDescription>Essential user account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter full name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address *</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="Enter email address" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter phone number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex items-center space-x-4">
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Active User</FormLabel>
                            <FormDescription>
                              User can log in and access the system
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Role-specific Information */}
            {selectedRole === "PATIENT" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Heart className="h-5 w-5" />
                    Patient Information
                  </CardTitle>
                  <CardDescription>Medical and personal details for the patient</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="MALE">Male</SelectItem>
                              <SelectItem value="FEMALE">Female</SelectItem>
                              <SelectItem value="OTHER">Other</SelectItem>
                              <SelectItem value="PREFER_NOT_TO_SAY">Prefer not to say</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="bloodType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Blood Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select blood type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="A+">A+</SelectItem>
                              <SelectItem value="A-">A-</SelectItem>
                              <SelectItem value="B+">B+</SelectItem>
                              <SelectItem value="B-">B-</SelectItem>
                              <SelectItem value="AB+">AB+</SelectItem>
                              <SelectItem value="AB-">AB-</SelectItem>
                              <SelectItem value="O+">O+</SelectItem>
                              <SelectItem value="O-">O-</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="maritalStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Marital Status</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Single, Married, Divorced" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="height"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Height (cm)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="e.g., 170" 
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (kg)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="e.g., 70" 
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="occupation"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Occupation</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter occupation" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter full address" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {/* Allergies */}
                  <div className="space-y-3">
                    <FormLabel>Allergies</FormLabel>
                    {form.watch("allergies")?.map((allergy, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          placeholder="Enter allergy"
                          value={allergy}
                          onChange={(e) => updateAllergy(index, e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeAllergy(index)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addAllergy}
                      className="w-full"
                    >
                      Add Allergy
                    </Button>
                  </div>

                  {/* Emergency Contact */}
                  <div className="space-y-4">
                    <FormLabel>Emergency Contact</FormLabel>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="emergencyContact.name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Emergency contact name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="emergencyContact.phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="Emergency contact phone" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="emergencyContact.relationship"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Relationship</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Spouse, Parent, Sibling" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="medicalHistory"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Medical History</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter relevant medical history" 
                            {...field} 
                            rows={4}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            )}

            {selectedRole === "PROVIDER" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Stethoscope className="h-5 w-5" />
                    Provider Information
                  </CardTitle>
                  <CardDescription>Professional details for the healthcare provider</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="specialization"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Specialization *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Cardiology, Neurology" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="licenseNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>License Number *</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter license number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location/Clinic</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., City General Hospital" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="experienceYears"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Years of Experience</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="e.g., 5" 
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex items-center space-x-4">
                    <FormField
                      control={form.control}
                      name="isVerified"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Verified Provider</FormLabel>
                            <FormDescription>
                              License has been verified
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="qualifications"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Qualifications</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter educational qualifications and certifications" 
                            {...field} 
                            rows={3}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Brief professional biography" 
                            {...field} 
                            rows={3}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            )}

            {selectedRole === "ADMIN" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Admin Information
                  </CardTitle>
                  <CardDescription>Administrative access and permissions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="accessLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Access Level *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select access level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="super">Super Admin</SelectItem>
                              <SelectItem value="limited">Limited Admin</SelectItem>
                              <SelectItem value="readonly">Read Only</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="department"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Department</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., IT, HR, Operations" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notification Preferences */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Notification Preferences</CardTitle>
                <CardDescription>Configure how the user receives notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-4">
                  <FormField
                    control={form.control}
                    name="pushNotificationsEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Push Notifications</FormLabel>
                          <FormDescription>
                            Receive push notifications on mobile devices
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex items-center space-x-4">
                  <FormField
                    control={form.control}
                    name="emailNotificationsEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Email Notifications</FormLabel>
                          <FormDescription>
                            Receive notifications via email
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create User
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
