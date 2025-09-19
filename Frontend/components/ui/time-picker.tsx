"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Clock, ChevronUp, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface TimePickerProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function TimePicker({
  value = "",
  onChange,
  placeholder = "Select time",
  disabled = false,
  className
}: TimePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [hours, setHours] = React.useState(0)
  const [minutes, setMinutes] = React.useState(0)

  // Parse initial value
  React.useEffect(() => {
    if (value) {
      const [h, m] = value.split(':').map(Number)
      setHours(h || 0)
      setMinutes(m || 0)
    }
  }, [value])

  const formatTime = (h: number, m: number) => {
    const hourStr = h.toString().padStart(2, '0')
    const minuteStr = m.toString().padStart(2, '0')
    return `${hourStr}:${minuteStr}`
  }

  const formatDisplayTime = (h: number, m: number) => {
    const minuteStr = m.toString().padStart(2, '0')
    const period = h >= 12 ? 'PM' : 'AM'
    const displayHour = h === 0 ? 12 : h > 12 ? h - 12 : h
    return `${displayHour}:${minuteStr} ${period}`
  }

  const handleTimeChange = (newHours: number, newMinutes: number) => {
    setHours(newHours)
    setMinutes(newMinutes)
    onChange?.(formatTime(newHours, newMinutes))
  }

  const handleConfirm = () => {
    onChange?.(formatTime(hours, minutes))
    setIsOpen(false)
  }

  const handleCancel = () => {
    // Reset to original value
    if (value) {
      const [h, m] = value.split(':').map(Number)
      setHours(h || 0)
      setMinutes(m || 0)
    }
    setIsOpen(false)
  }

  const TimeSelector = ({ 
    value, 
    onChange, 
    label,
    max = 23
  }: { 
    value: number
    onChange: (value: number) => void
    label: string
    max?: number
  }) => {
    const [inputValue, setInputValue] = React.useState(value.toString().padStart(2, '0'))
    const [isEditing, setIsEditing] = React.useState(false)

    // Update input value when prop value changes
    React.useEffect(() => {
      setInputValue(value.toString().padStart(2, '0'))
    }, [value])

    const increment = () => {
      const newValue = value >= max ? 0 : value + 1
      onChange(newValue)
    }

    const decrement = () => {
      const newValue = value <= 0 ? max : value - 1
      onChange(newValue)
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target.value
      // Only allow digits and limit to 2 characters
      const digitsOnly = input.replace(/\D/g, '').slice(0, 2)
      setInputValue(digitsOnly)
    }

    const handleInputBlur = () => {
      setIsEditing(false)
      const numValue = parseInt(inputValue, 10)
      
      // Validate range and set to 00 if invalid
      if (isNaN(numValue) || numValue < 0 || numValue > max) {
        // Reset to 00 for invalid values
        onChange(0)
      } else {
        onChange(numValue)
      }
    }

    const handleInputFocus = () => {
      setIsEditing(true)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        handleInputBlur()
      }
      if (e.key === 'Escape') {
        setInputValue(value.toString().padStart(2, '0'))
        setIsEditing(false)
      }
    }

    return (
      <div className="flex flex-col items-center space-y-3">
        <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
          {label}
        </div>
        
        {/* Up button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 hover:bg-slate-100"
          onClick={increment}
        >
          <ChevronUp className="h-4 w-4" />
        </Button>
        
        {/* Center display box with input */}
        <div className={`w-16 h-12 rounded-lg flex items-center justify-center relative transition-colors ${
          isEditing 
            ? 'bg-white border-2 border-blue-400 shadow-md' 
            : 'bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 hover:border-blue-300'
        }`}>
          {isEditing ? (
            <input
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              onFocus={handleInputFocus}
              onKeyDown={handleKeyDown}
              className="w-full h-full text-center text-lg font-bold text-blue-600 bg-transparent border-none outline-none"
              maxLength={2}
              autoFocus
              placeholder="00"
            />
          ) : (
            <div 
              className="text-lg font-bold text-blue-600 cursor-pointer w-full h-full flex items-center justify-center hover:text-blue-700 transition-colors"
              onClick={() => setIsEditing(true)}
            >
              {value.toString().padStart(2, '0')}
            </div>
          )}
        </div>
        
        {/* Down button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 hover:bg-slate-100"
          onClick={decrement}
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
      </div>
    )
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal bg-white hover:bg-slate-50 transition-colors",
            !value && "text-muted-foreground",
            className
          )}
          disabled={disabled}
        >
          <Clock className="mr-2 h-4 w-4" />
          {value ? formatDisplayTime(hours, minutes) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="p-4">
          <div className="flex items-center space-x-6">
            {/* Hours */}
            <TimeSelector
              value={hours}
              onChange={(newHours) => handleTimeChange(newHours, minutes)}
              label="Hour"
              max={23}
            />

            {/* Separator */}
            <div className="flex items-center justify-center h-[120px]">
              <div className="text-2xl font-bold text-slate-300">:</div>
            </div>

            {/* Minutes */}
            <TimeSelector
              value={minutes}
              onChange={(newMinutes) => handleTimeChange(hours, newMinutes)}
              label="Minute"
              max={59}
            />
          </div>

          {/* Current time display */}
          <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
            <div className="text-center">
              <div className="text-xs font-medium text-slate-600 mb-1">Selected Time</div>
              <div className="text-lg font-bold text-blue-600">
                {formatDisplayTime(hours, minutes)}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 mt-4 pt-3 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="hover:bg-slate-50"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleConfirm}
              className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white"
            >
              Confirm
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
