"use client"

import { useMemo, useRef, useState } from "react"
import QRCode from "react-qr-code"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { CalendarIcon, Clock, MapPin, Video, Phone, QrCode } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

type Props = {
  id: string
  doctor: string
  specialty?: string
  date: string
  time: string
  type: "video" | "phone" | "in-person" | "audio" | "chat" | "emergency" | "person"
  status?: string
  iconOnly?: boolean
  tooltipLabel?: string
}

export function AppointmentQR(props: Props) {
  const { id, doctor, specialty, date, time, type, status, iconOnly, tooltipLabel } = props
  const [open, setOpen] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)

  const qrPayload = useMemo(() => {
    // Encodes essential details for quick check-in or share
    return JSON.stringify({
      id,
      doctor,
      specialty,
      date,
      time,
      type,
      status,
      url: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001"}/appointment/${id}`,
    })
  }, [id, doctor, specialty, date, time, type, status])

  const handleDownload = () => {
    try {
      const svg = svgRef.current
      if (!svg) return
      const serializer = new XMLSerializer()
      const source = serializer.serializeToString(svg)
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `appointment-${id}.svg`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {}
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {iconOnly ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-lg border-gray-200">
                <QrCode className="w-4 h-4" />
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>{tooltipLabel || "Show QR"}</p>
          </TooltipContent>
        </Tooltip>
      ) : (
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="rounded-lg border-gray-200 gap-1.5">
            <QrCode className="w-4 h-4" />
            Show QR
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Appointment QR</DialogTitle>
          <DialogDescription>Scan to view details or check in quickly</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <Card className="shadow-sm border border-gray-100">
            <CardContent className="p-5">
              <div className="flex items-center justify-center p-4 bg-white rounded-xl border border-gray-100">
                <QRCode ref={svgRef as any} value={qrPayload} size={192} level="M" fgColor="#111827" />
              </div>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-gray-500" />
                  <span>{date}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span>{time}</span>
                </div>
                <div className="flex items-center gap-2">
                  {(type === "video") && <Video className="w-4 h-4 text-blue-600" />}
                  {(type === "phone" || type === "audio") && <Phone className="w-4 h-4 text-green-600" />}
                  {(type === "in-person" || type === "person") && <MapPin className="w-4 h-4 text-purple-600" />}
                  <span className="capitalize">{type.replace("-", " ")}</span>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <Button className="flex-1" onClick={handleDownload}>Download</Button>
                <Button variant="outline" className="flex-1" onClick={() => window.print?.()}>Print</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AppointmentQR

