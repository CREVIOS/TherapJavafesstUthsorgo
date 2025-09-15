"use client";

import { useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";

interface DisabledDaysCalendarProps {
  selectedDate: Date | null;
  onDateChange: (date: Date | null) => void;
  disabledDays?: number[]; // Array of weekdays to disable (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
  doctorAvailableWeekdays?: number[]; // Array of weekdays (1-7) that doctor is available
  minDate?: Date;
  maxDate?: Date;
  placeholder?: string;
  className?: string;
  showTimeSelect?: boolean;
  timeFormat?: string;
  timeIntervals?: number;
  dateFormat?: string;
}

export function DisabledDaysCalendar({
  selectedDate,
  onDateChange,
  disabledDays = [0, 6], // Default: disable Sundays and Saturdays
  doctorAvailableWeekdays,
  minDate = new Date(),
  maxDate,
  placeholder = "Select a date",
  className,
  showTimeSelect = false,
  timeFormat = "HH:mm",
  timeIntervals = 30,
  dateFormat = "MMMM d, yyyy"
}: DisabledDaysCalendarProps) {
  const isDayDisabled = (date: Date) => {
    const day = date.getDay();
    
    // If doctor availability is provided, only enable days when doctor is available
    if (doctorAvailableWeekdays && doctorAvailableWeekdays.length > 0) {
      // Convert from JavaScript day (0=Sunday) to our system (1=Monday, 7=Sunday)
      const systemDay = day === 0 ? 7 : day;
      return !doctorAvailableWeekdays.includes(systemDay);
    }
    
    // Fallback to original disabled days logic
    return disabledDays.includes(day);
  };

  return (
    <div className={cn("relative", className)}>
      <DatePicker
        selected={selectedDate}
        onChange={onDateChange}
        filterDate={(date) => !isDayDisabled(date)}
        minDate={minDate}
        maxDate={maxDate}
        placeholderText={placeholder}
        showTimeSelect={showTimeSelect}
        timeFormat={timeFormat}
        timeIntervals={timeIntervals}
        dateFormat={dateFormat}
        popperPlacement="bottom-start"
        popperModifiers={[
          {
            name: "preventOverflow",
            options: {
              boundary: "viewport",
            },
          },
          {
            name: "offset",
            options: {
              offset: [0, 8],
            },
          },
        ]}
        className={cn(
          "w-full px-3 py-2 border border-gray-300 rounded-lg",
          "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent",
          "disabled:bg-gray-50 disabled:cursor-not-allowed",
          "text-sm"
        )}
        calendarClassName="shadow-xl border border-gray-200 rounded-lg z-[9999] bg-white"
        popperClassName="z-[9999]"
        dayClassName={(date) => {
          const day = date.getDay();
          const isDisabled = isDayDisabled(date);
          return cn(
            "hover:bg-blue-50 transition-colors",
            isDisabled && "text-gray-400 cursor-not-allowed bg-gray-50",
            selectedDate && date.toDateString() === selectedDate.toDateString() && "bg-blue-600 text-white hover:bg-blue-700"
          );
        }}
        weekDayClassName={() => "text-gray-600 font-medium"}
        monthClassName={() => "text-gray-800 font-semibold"}
        yearClassName={() => "text-gray-800 font-semibold"}
        renderCustomHeader={({
          date,
          decreaseMonth,
          increaseMonth,
          prevMonthButtonDisabled,
          nextMonthButtonDisabled,
        }) => (
          <div className="flex items-center justify-between p-3 border-b border-gray-200">
            <button
              onClick={decreaseMonth}
              disabled={prevMonthButtonDisabled}
              className={cn(
                "p-1 rounded hover:bg-gray-100 transition-colors",
                prevMonthButtonDisabled && "opacity-50 cursor-not-allowed"
              )}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 className="text-lg font-semibold text-gray-800">
              {date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <button
              onClick={increaseMonth}
              disabled={nextMonthButtonDisabled}
              className={cn(
                "p-1 rounded hover:bg-gray-100 transition-colors",
                nextMonthButtonDisabled && "opacity-50 cursor-not-allowed"
              )}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      />
    </div>
  );
}
