"use client"

import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientProfile } from "@/components/patient/patient-profile"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function PatientProfilePage() {
  return (
    <PatientLayout 
      title="Your Profile" 
      subtitle="View and update your personal information"
    >
      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="test">Profile Test</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <PatientProfile />
        </TabsContent>
      </Tabs>
    </PatientLayout>
  )
}
