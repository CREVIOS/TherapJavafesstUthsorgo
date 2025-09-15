"use client";

import { useState } from "react";
import { DisabledDaysCalendar } from "@/components/ui/disabled-days-calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { addDays } from "date-fns";

export function CalendarTest() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Calendar Test - Disabled Weekdays</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="text-lg font-medium mb-2">Test Calendar (Sundays & Saturdays Disabled)</h3>
            <DisabledDaysCalendar
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              disabledDays={[0, 6]} // Disable Sundays and Saturdays
              minDate={new Date()}
              maxDate={addDays(new Date(), 30)}
              placeholder="Select a date"
              className="w-full"
            />
          </div>
          
          {selectedDate && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Selected Date</h4>
              <p className="text-blue-800">
                {selectedDate.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
          )}

          <div className="text-sm text-gray-600">
            <p><strong>Test Instructions:</strong></p>
            <ul className="list-disc list-inside space-y-1 mt-2">
              <li>Sundays (0) and Saturdays (6) should be disabled and unclickable</li>
              <li>Only weekdays (Monday-Friday) should be selectable</li>
              <li>Past dates should be disabled</li>
              <li>Dates beyond 30 days should be disabled</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
