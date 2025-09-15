"use client"

import type React from "react"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: ("doctor" | "patient" | "admin")[]
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { state } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!state.isLoading) {
      if (!state.isAuthenticated) {
        router.push("/login")
        return
      }

      if (allowedRoles && !allowedRoles.includes(state.user!.role)) {
        if (state.user!.role === "doctor") {
          router.push("/doctor")
        } else if (state.user!.role === "patient") {
          router.push("/patient")
        } else if (state.user!.role === "admin") {
          router.push("/admin")
        }
        return
      }
    }
  }, [state.isLoading, state.isAuthenticated, state.user, allowedRoles, router])

  if (state.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!state.isAuthenticated) {
    return null
  }

  if (allowedRoles && !allowedRoles.includes(state.user!.role)) {
    return null
  }

  return <>{children}</>
}
