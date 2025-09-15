"use client"

import { PatientList } from "./patient-list"


export function PatientManagement() {
  return (
    <div className="space-y-8">
      <div className="bg-white/90 rounded-xl border border-slate-200 shadow-md p-6 backdrop-blur-sm transition-all duration-300 hover:shadow-lg">
        <PatientList />
      </div>
    </div>
  )
}