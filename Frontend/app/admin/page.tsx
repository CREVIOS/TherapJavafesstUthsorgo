"use client"

import { useEffect } from "react"

export default function AdminDashboardPage() {
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.location.replace("/admin/reports")
    }
  }, [])
  return null
}


