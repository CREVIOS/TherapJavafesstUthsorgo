"use client"

import { useEffect, useMemo, useState } from "react"

type DecodedPayload = {
  v: number
  id: string
  name: string
  email: string
  phone?: string | null
  dob?: string | null
  gender?: string | null
  bloodType?: string | null
  allergies?: string[]
  emergencyContact?: { name?: string; phone?: string; email?: string }
  insurance?: { provider?: string; number?: string }
  ts?: number
}

function base64urlDecode(input: string): string {
  const pad = input.length % 4 === 2 ? "==" : input.length % 4 === 3 ? "=" : ""
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/") + pad
  if (typeof window === 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8')
  }
  try {
    // atob expects standard base64
    const str = atob(b64)
    // Convert binary string to UTF-8
    const bytes = Uint8Array.from(str, c => c.charCodeAt(0))
    const decoder = new TextDecoder('utf-8')
    return decoder.decode(bytes)
  } catch {
    return ""
  }
}

export default function MedicalIdViewerPage() {
  const [payload, setPayload] = useState<DecodedPayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try {
      const hash = window.location.hash.replace(/^#/, "")
      if (!hash) {
        setError("No Medical ID data found.")
        return
      }
      const json = base64urlDecode(hash)
      const obj = JSON.parse(json)
      setPayload(obj)
    } catch (e) {
      setError("Invalid or corrupted Medical ID.")
    }
  }, [])

  const formattedTime = useMemo(() => {
    if (!payload?.ts) return null
    try { return new Date(payload.ts).toLocaleString() } catch { return null }
  }, [payload?.ts])

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6">
          <h1 className="text-white text-2xl font-bold">Medical ID</h1>
          <p className="text-white/80 text-sm">Uthsorgo Health</p>
        </div>
        <div className="bg-white p-6 space-y-4">
          {error && (
            <div className="text-red-600 text-sm">{error}</div>
          )}
          {!error && !payload && (
            <div className="text-gray-500 text-sm">Loading…</div>
          )}
          {!error && payload && (
            <div className="space-y-4">
              <div>
                <div className="text-xs text-gray-500">Name</div>
                <div className="text-gray-900 font-medium">{payload.name}</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500">ID</div>
                  <div className="text-gray-900">{payload.id}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Email</div>
                  <div className="text-gray-900">{payload.email}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Phone</div>
                  <div className="text-gray-900">{payload.phone || '-'}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">DOB</div>
                  <div className="text-gray-900">{payload.dob || '-'}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Gender</div>
                  <div className="text-gray-900">{payload.gender || '-'}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Blood Type</div>
                  <div className="text-gray-900">{payload.bloodType || '-'}</div>
                </div>
              </div>
              {payload.allergies && payload.allergies.length > 0 && (
                <div>
                  <div className="text-xs text-gray-500">Allergies</div>
                  <div className="text-gray-900">{payload.allergies.join(', ')}</div>
                </div>
              )}
              {payload.emergencyContact && (payload.emergencyContact.name || payload.emergencyContact.phone || payload.emergencyContact.email) && (
                <div>
                  <div className="text-xs text-gray-500">Emergency Contact</div>
                  <div className="text-gray-900">
                    {payload.emergencyContact.name || '-'}
                    {payload.emergencyContact.phone ? ` | ${payload.emergencyContact.phone}` : ''}
                    {payload.emergencyContact.email ? ` | ${payload.emergencyContact.email}` : ''}
                  </div>
                </div>
              )}
              {(payload.insurance?.provider || payload.insurance?.number) && (
                <div>
                  <div className="text-xs text-gray-500">Insurance</div>
                  <div className="text-gray-900">
                    {payload.insurance?.provider || '-'}
                    {payload.insurance?.number ? ` | ${payload.insurance?.number}` : ''}
                  </div>
                </div>
              )}
              {formattedTime && (
                <div className="text-xs text-gray-400">Generated {formattedTime}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}


