"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { apiGet } from "@/lib/api"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

type Provider = {
  id: string
  name: string
  email?: string
  phone?: string
  specialization?: string
  verified?: boolean
  location?: string
}

// Simple availability heat per day (0..6) based on schedules count
function AvailabilityHeat({ days }: { days: number[] }) {
  const scale = (v: number) => v >= 4 ? "bg-emerald-600" : v === 3 ? "bg-emerald-500" : v === 2 ? "bg-emerald-400" : v === 1 ? "bg-emerald-300" : "bg-gray-100"
  return (
    <div className="flex gap-1">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className={`h-3 w-3 rounded ${scale(days[i] || 0)}`} title={`Day ${i+1}: ${days[i]||0} slots`} />
      ))}
    </div>
  )
}

export default function AdminProvidersPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [providers, setProviders] = useState<Provider[]>([])
  const [availability, setAvailability] = useState<Record<string, number[]>>({})
  const [currentMonth, setCurrentMonth] = useState(() => new Date())

  useEffect(() => {
    const load = async () => {
      // List active providers (public)
      const page = await apiGet<{ content: any[] }>(`/providers?size=200`)
      const rows = (page?.content || []).map(p => ({
        id: String(p.id),
        name: p.name || p.email || "Provider",
        email: p.email,
        phone: p.phone,
        specialization: p.specialization,
        verified: p.verified,
        location: p.location,
      })) as Provider[]
      setProviders(rows)

      // Load weekly schedules per provider to compute simple heat
      const all: Record<string, number[]> = {}
      await Promise.all(rows.map(async (r) => {
        const schedules = await apiGet<any[]>(`/providers/${r.id}/schedules/public`)
        const dayCounts = [0,0,0,0,0,0,0]
        for (const s of schedules) {
          const d = (s.day_of_week ?? s.dayOfWeek) as number
          if (d >=1 && d <=7) dayCounts[d-1]++
        }
        all[r.id] = dayCounts
      }))
      setAvailability(all)
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase()
    return providers.filter(p => (
      (p.name || "").toLowerCase().includes(q) ||
      (p.specialization || "").toLowerCase().includes(q) ||
      (p.email || "").toLowerCase().includes(q)
    ))
  }, [providers, searchTerm])

  // Helpers for calendar
  const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
  const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
  const startWeekday = (startOfMonth.getDay() + 6) % 7 // convert Sun(0) to 6, Mon(1) to 0
  const daysInMonth = endOfMonth.getDate()

  const providerNamesById: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = {}
    for (const p of providers) map[p.id] = p.name
    return map
  }, [providers])

  function providersAvailableOn(date: Date): string[] {
    const weekday = ((date.getDay() + 6) % 7) // 0..6 Mon..Sun
    const ids: string[] = []
    for (const p of providers) {
      const days = availability[p.id] || []
      if ((days[weekday] || 0) > 0) ids.push(p.id)
    }
    return ids
  }

  function colorForCount(count: number): string {
    if (count === 0) return "bg-gray-100"
    if (count <= 3) return "bg-emerald-200"
    if (count <= 6) return "bg-emerald-400"
    if (count <= 10) return "bg-emerald-500"
    return "bg-emerald-600"
  }

  return (
    <AdminLayout title="Providers">
      <Card className="shadow-none border-slate-200">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between space-y-2 sm:space-y-0">
          {/* <div>
            <CardTitle>Healthcare Providers</CardTitle>
            <CardDescription>Doctors list and weekly availability overview</CardDescription>
          </div> */}
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input 
                placeholder="Search providers..." 
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {/* <div className="text-sm text-muted-foreground">
              Showing {filtered.length} of {providers.length} providers
            </div> */}
          </div>

          {/* Monthly Availability Heatmap */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-medium">
                {currentMonth.toLocaleString('default', { month: 'long' })} {currentMonth.getFullYear()}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth()-1, 1))}>Prev</Button>
                <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth()+1, 1))}>Next</Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d) => (
                <div key={d} className="text-xs text-muted-foreground text-center py-1">{d}</div>
              ))}
              {Array.from({ length: startWeekday }).map((_, i) => (
                <div key={`pad-${i}`} className="h-10" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i+1)
                const ids = providersAvailableOn(date)
                const count = ids.length
                return (
                  <TooltipProvider key={i}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className={`h-10 rounded-md flex items-center justify-center cursor-default ${colorForCount(count)} text-[11px] font-medium text-white/90`}>{i+1}</div>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <div className="text-xs font-medium mb-1">{date.toDateString()}</div>
                        <div className="text-xs mb-1">Available doctors: {count}</div>
                        {count > 0 && (
                          <ul className="text-xs max-h-40 overflow-auto list-disc pl-4">
                            {ids.slice(0, 20).map((id) => (
                              <li key={id}>{providerNamesById[id] || id}</li>
                            ))}
                            {ids.length > 20 && <li>+{ids.length - 20} more</li>}
                          </ul>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )
              })}
            </div>
            {/* Legend */}
            <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
              <span>Legend:</span>
              <div className="h-3 w-3 rounded bg-gray-100 border" /> <span>0</span>
              <div className="h-3 w-3 rounded bg-emerald-200" /> <span>1-3</span>
              <div className="h-3 w-3 rounded bg-emerald-400" /> <span>4-6</span>
              <div className="h-3 w-3 rounded bg-emerald-500" /> <span>7-10</span>
              <div className="h-3 w-3 rounded bg-emerald-600" /> <span>10+</span>
            </div>
          </div>
          
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Specialization</TableHead>
                  <TableHead className="hidden md:table-cell">Contact</TableHead>
                  <TableHead>Availability (Mon-Sun)</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((provider) => (
                  <TableRow key={provider.id} className="transition-colors hover:bg-muted/30">
                    <TableCell className="font-medium">{provider.name}</TableCell>
                    <TableCell className="hidden sm:table-cell">{provider.specialization || "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{provider.email || provider.phone || "—"}</TableCell>
                    <TableCell>
                      <AvailabilityHeat days={availability[provider.id] || [0,0,0,0,0,0,0]} />
                    </TableCell>
                    <TableCell>
                      {provider.verified ? (
                        <Badge className="bg-emerald-100 text-emerald-700">Verified</Badge>
                      ) : (
                        <Badge variant="secondary">Unverified</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </AdminLayout>
  )
}


