"use client"

import BMDCVerificationDialog from "@/components/doctor/bmdc-verification-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function DoctorBMDCPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">BMDC Verification Test</h1>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Manual Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Use the dialog to fetch captcha and verify a doctor.</p>
          <BMDCVerificationDialog />
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground">
        Ensure the BMDC server is running: http://127.0.0.1:8080
      </div>
    </div>
  )
}


