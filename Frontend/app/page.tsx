"use client"

import { ProtectedRoute } from "@/components/auth/protected-route"
import { Header } from "@/components/layout/header"
import { Sidebar } from "@/components/layout/sidebar"
import { DashboardOverview } from "@/components/dashboard/overview"
import { useAuth } from "@/contexts/auth-context"
import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function DashboardPage() {
  const { state } = useAuth()
  const router = useRouter()
  useEffect(() => {
    if (state.user?.role === "doctor") {
      router.replace("/doctor")
    } else if (state.user?.role === "patient") {
      router.replace("/patient")
    } else if (state.user?.role === "admin") {
      router.replace("/admin")
    }
  }, [state.user, router])

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50" />
    </ProtectedRoute>
  )
}
