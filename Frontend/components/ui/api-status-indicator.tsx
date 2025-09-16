"use client"

import { useEffect, useState } from "react"
import { AlertCircle, CheckCircle, Clock } from "lucide-react"
import { Badge } from "./badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip"

interface ApiStatusIndicatorProps {
  apiUrl?: string
}

export function ApiStatusIndicator({ apiUrl }: ApiStatusIndicatorProps) {
  const [status, setStatus] = useState<"checking" | "connected" | "error">("checking")
  const [errorMessage, setErrorMessage] = useState("")
  const url = apiUrl || process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1"

  useEffect(() => {
    const checkApiConnection = async () => {
      try {
        const startTime = Date.now()
        // Use the correct health endpoint path
        const response = await fetch(`${url}/api/v1/debug/health`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          mode: "cors",
          // No credentials to minimize potential issues
        })
        
        const endTime = Date.now()
        
        if (response.ok) {
          setStatus("connected")
          setErrorMessage(`Connected in ${endTime - startTime}ms`)
        } else {
          setStatus("error")
          setErrorMessage(`API responded with status ${response.status}`)
        }
      } catch (error) {
        console.error("API connection check failed:", error)
        setStatus("error")
        setErrorMessage(`Failed to connect: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }
    
    checkApiConnection()
    // Check every minute when tab is visible; pause when hidden to reduce polling
    const maybeSchedule = (): ReturnType<typeof setInterval> | undefined => {
      if (document.visibilityState === 'visible') {
        return setInterval(checkApiConnection, 300000)
      }
      return undefined
    }
    let interval: ReturnType<typeof setInterval> | undefined = maybeSchedule()

    const onVisibility = () => {
      if (interval) clearInterval(interval)
      interval = maybeSchedule()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      if (interval) clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [url])
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant={status === "connected" ? "outline" : "destructive"} 
            className={`h-7 gap-1 ${status === "checking" ? "bg-gray-100" : status === "connected" ? "bg-green-50 text-green-700 hover:bg-green-100" : ""}`}
          >
            {status === "checking" && <Clock className="h-4 w-4" />}
            {status === "connected" && <CheckCircle className="h-4 w-4" />}
            {status === "error" && <AlertCircle className="h-4 w-4" />}
            <span>
              {status === "checking" ? "Checking API..." : 
               status === "connected" ? "API Connected" : 
               "API Connection Error"}
            </span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p className="max-w-xs text-sm break-words">
            {status === "connected" ? (
              `Successfully connected to ${url}`
            ) : status === "error" ? (
              `${errorMessage} (${url})`
            ) : (
              `Checking connection to ${url}...`
            )}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
