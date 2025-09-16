"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Download, Shield } from "lucide-react"
import { PatientProfile } from "./patient-profile-types"

interface InsuranceTabProps {
  profileData: PatientProfile;
  isEditing: boolean;
  handleInputChange: (field: keyof PatientProfile, value: PatientProfile[keyof PatientProfile]) => void;
}

export function InsuranceTab({ 
  profileData, 
  isEditing, 
  handleInputChange 
}: InsuranceTabProps) {
  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-600" />
            Insurance Information
          </CardTitle>
          <CardDescription>Your health insurance details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="insuranceProvider">Insurance Provider</Label>
              <Input
                id="insuranceProvider"
                value={profileData.insuranceProvider || ""}
                onChange={(e) => handleInputChange("insuranceProvider", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="insuranceNumber">Policy Number</Label>
              <Input
                id="insuranceNumber"
                value={profileData.insuranceNumber || ""}
                onChange={(e) => handleInputChange("insuranceNumber", e.target.value)}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">Coverage Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-blue-700">
                  <strong>Annual Limit:</strong> ৳5,00,000
                </p>
                <p className="text-blue-700">
                  <strong>Used:</strong> ৳45,000
                </p>
              </div>
              <div>
                <p className="text-blue-700">
                  <strong>Remaining:</strong> ৳4,55,000
                </p>
                <p className="text-blue-700">
                  <strong>Deductible:</strong> ৳10,000
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <Button variant="outline" className="bg-transparent">
              <Download className="w-4 h-4 mr-2" />
              Download Insurance Card
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
