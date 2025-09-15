"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TimeSlotSelector } from "@/components/patient/time-slot-selector"
import { Calendar } from "@/components/ui/calendar"
import { addDays } from "date-fns"

export function TimeSlotTest() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null)
  const [providerId, setProviderId] = useState<string | null>(null)

  const testProviders = [
    { id: "test-provider-1", name: "Dr. Test Provider 1" },
    { id: "test-provider-2", name: "Dr. Test Provider 2" },
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Time Slot Selector Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Provider Selection */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium">Select Test Provider</h3>
            <div className="flex gap-2">
              {testProviders.map((provider) => (
                <Button
                  key={provider.id}
                  variant={providerId === provider.id ? "default" : "outline"}
                  onClick={() => setProviderId(provider.id)}
                >
                  {provider.name}
                </Button>
              ))}
              <Button
                variant="outline"
                onClick={() => setProviderId(null)}
              >
                Clear Selection
              </Button>
            </div>
          </div>

          {/* Date Selection */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium">Select Date</h3>
            <div className="max-w-md">
              <Calendar
                mode="single"
                selected={selectedDate || undefined}
                onSelect={setSelectedDate}
                disabled={(date) => date < new Date()}
                className="rounded-md border"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setSelectedDate(null)}
            >
              Clear Date
            </Button>
          </div>

          {/* Time Slot Selection */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium">Available Time Slots</h3>
            <TimeSlotSelector
              providerId={providerId}
              selectedDate={selectedDate}
              selectedTimeSlot={selectedTimeSlot}
              onTimeSlotSelect={setSelectedTimeSlot}
              slotDuration={30}
            />
          </div>

          {/* Debug Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-medium mb-2">Debug Information</h3>
            <div className="space-y-1 text-sm">
              <p><strong>Provider ID:</strong> {providerId || "None"}</p>
              <p><strong>Selected Date:</strong> {selectedDate?.toISOString().split('T')[0] || "None"}</p>
              <p><strong>Selected Time Slot:</strong> {selectedTimeSlot || "None"}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
