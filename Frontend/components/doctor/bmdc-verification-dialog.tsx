"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { ExternalLink, Loader2, RefreshCcw, Search, Copy, Check } from "lucide-react"
import QRCode from "react-qr-code"

type StartResponse = {
  session_id: string
  captcha_image_base64: string
}

type VerifyResponse = {
  found: boolean
  source_url?: string
  data?: {
    kind?: string
    registration_no?: string
    full_name?: string
    reg_year?: string
    reg_valid_till?: string
    portable_card_no?: string
    date_of_birth?: string
    blood_group?: string
    father_name?: string
    mother_name?: string
    registration_status?: string
    generated_on?: string
    photo_url?: string
  }
}

interface BMDCVerificationDialogProps {
  triggerText?: string
  apiBase?: string // default same-origin /bmdc
  onVerified?: (payload: { sourceUrl?: string; photoUrl?: string; registrationNo?: string }) => void
}

export function BMDCVerificationDialog({ triggerText = "Verify BMDC", apiBase = "/bmdc", onVerified }: BMDCVerificationDialogProps) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)

  const [loadingCaptcha, setLoadingCaptcha] = useState(false)
  const [sessionId, setSessionId] = useState<string>("")
  const [captchaB64, setCaptchaB64] = useState<string>("")

  const [regId, setRegId] = useState<string>("")
  const [doctorType, setDoctorType] = useState<string>("MBBS")
  const [captchaCode, setCaptchaCode] = useState<string>("")

  const [verifying, setVerifying] = useState(false)
  const [result, setResult] = useState<VerifyResponse | null>(null)
  const [copied, setCopied] = useState(false)

  const imgSrc = useMemo(() => (captchaB64 ? `data:image/jpeg;base64,${captchaB64}` : ""), [captchaB64])

  const fetchCaptcha = useCallback(async () => {
    setLoadingCaptcha(true)
    setResult(null)
    try {
      const res = await fetch(`${apiBase}/bmdc/start`, { method: "GET" })
      if (!res.ok) throw new Error(`Start failed: ${res.status}`)
      const data: StartResponse = await res.json()
      setSessionId(data.session_id)
      setCaptchaB64(data.captcha_image_base64)
      setCaptchaCode("")
    } catch (e: any) {
      toast({ title: "Failed to get captcha", description: e?.message || "", variant: "destructive" })
    } finally {
      setLoadingCaptcha(false)
    }
  }, [apiBase, toast])

  useEffect(() => {
    if (open) {
      fetchCaptcha()
    } else {
      setSessionId("")
      setCaptchaB64("")
      setCaptchaCode("")
      setRegId("")
      setDoctorType("MBBS")
      setResult(null)
    }
  }, [open, fetchCaptcha])

  const onVerify = useCallback(async () => {
    if (!sessionId) {
      toast({ title: "Start session first", description: "Captcha session missing.", variant: "destructive" })
      return
    }
    if (!regId.trim() || !captchaCode.trim()) {
      toast({ title: "Missing fields", description: "Enter Reg. ID and Captcha code.", variant: "destructive" })
      return
    }

    setVerifying(true)
    setResult(null)
    try {
      const res = await fetch(`${apiBase}/bmdc/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, reg_id: regId.trim(), doctor_type: doctorType, captcha_code: captchaCode.trim() })
      })
      if (!res.ok) throw new Error(`Verify failed: ${res.status}`)
      const data: VerifyResponse = await res.json()
      setResult(data)
      if (!data.found) {
        toast({ title: "No record found", description: "Try a different Reg. ID or refresh captcha." })
      }
      if (data.found) {
        try {
          onVerified?.({ sourceUrl: data.source_url, photoUrl: data.data?.photo_url, registrationNo: data.data?.registration_no })
        } catch {}
      }
    } catch (e: any) {
      toast({ title: "Verification failed", description: e?.message || "" , variant: "destructive" })
    } finally {
      setVerifying(false)
    }
  }, [apiBase, captchaCode, doctorType, regId, sessionId, toast])

  const onCopySource = useCallback(async () => {
    if (!result?.source_url) return
    try {
      await navigator.clipboard.writeText(result.source_url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (e) {
      // Fallback: open new tab if copy fails
      window.open(result.source_url, "_blank", "noopener,noreferrer")
    }
  }, [result?.source_url])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default">{triggerText}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>BMDC Verification</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="md:col-span-3 space-y-3">
            <div className="space-y-1">
              <Label htmlFor="regId">Registration ID</Label>
              <Input id="regId" placeholder="e.g., 92032" value={regId} onChange={(e) => setRegId(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Doctor Type</Label>
              <Select value={doctorType} onValueChange={setDoctorType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MBBS">MBBS</SelectItem>
                  <SelectItem value="BDS">BDS</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="captcha">Captcha Code</Label>
              <div className="flex items-center gap-2">
                <Input id="captcha" placeholder="4 chars" value={captchaCode} onChange={(e) => setCaptchaCode(e.target.value)} maxLength={4} />
                <Button type="button" variant="outline" onClick={fetchCaptcha} disabled={loadingCaptcha}>
                  {loadingCaptcha ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button onClick={onVerify} disabled={verifying || loadingCaptcha || !sessionId}>
                {verifying ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
                Verify
              </Button>
              {result?.source_url && (
                <Button variant="outline" asChild>
                  <a href={result.source_url} target="_blank" rel="noreferrer">
                    Source <ExternalLink className="w-4 h-4 ml-2" />
                  </a>
                </Button>
              )}
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="border rounded-lg p-3 flex items-center justify-center min-h-[140px] bg-muted/30">
              {loadingCaptcha ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : imgSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgSrc} alt="captcha" className="rounded-md border" />
              ) : (
                <div className="text-sm text-muted-foreground">Captcha will appear here</div>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground mt-1 break-all">Session: {sessionId || "-"}</div>
          </div>
        </div>

        <Separator className="my-2" />

        {result && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                Result
                {result.found ? (
                  <Badge variant="default">FOUND</Badge>
                ) : (
                  <Badge variant="secondary">NOT FOUND</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {result.found && result.data ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                  <div className="md:col-span-2 space-y-3 text-sm">
                    <div className="space-y-1">
                      <div className="text-xl font-semibold tracking-tight">{result.data.full_name || "-"}</div>
                      <div className="text-sm text-muted-foreground">Registration No: {result.data.registration_no || "-"}</div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="whitespace-normal break-words"><span className="font-medium">Kind:</span> {result.data.kind || "-"}</div>
                      <div className="whitespace-normal break-words"><span className="font-medium">Year:</span> {result.data.reg_year || "-"}</div>
                      <div className="whitespace-normal break-words"><span className="font-medium">Valid Till:</span> {result.data.reg_valid_till || "-"}</div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="whitespace-normal break-words"><span className="font-medium">Blood:</span> {result.data.blood_group || "-"}</div>
                      <div className="whitespace-normal break-words"><span className="font-medium">Card No:</span> {result.data.portable_card_no || "-"}</div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="whitespace-normal break-words"><span className="font-medium">Father:</span> {result.data.father_name || "-"}</div>
                      <div className="whitespace-normal break-words"><span className="font-medium">Mother:</span> {result.data.mother_name || "-"}</div>
                    </div>
                    <div><span className="font-medium">Status:</span> {result.data.registration_status || "-"}</div>
                    <div className="text-xs text-muted-foreground">Generated: {result.data.generated_on || "-"}</div>

                    {result.source_url && (
                      <div className="flex items-center gap-2 pt-1">
                        <Button variant="outline" asChild>
                          <a href={result.source_url} target="_blank" rel="noreferrer">
                            Source <ExternalLink className="w-4 h-4 ml-2" />
                          </a>
                        </Button>
                        <Button type="button" variant="secondary" onClick={onCopySource} className="gap-2">
                          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {copied ? "Copied" : "Copy link"}
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-center justify-start gap-3">
                    {/* {result.data.photo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={result.data.photo_url} alt="doctor" className="w-32 h-40 object-cover rounded-md border" />
                    )} */}

                    {result.source_url && (
                      <div className="p-3 rounded-md border bg-white">
                        <QRCode value={result.source_url} size={112} level="M" />
                        <div className="text-[10px] text-muted-foreground text-center mt-1">Scan to verify</div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No data returned.</div>
              )}
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default BMDCVerificationDialog


