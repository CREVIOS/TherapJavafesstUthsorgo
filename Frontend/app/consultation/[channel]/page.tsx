"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useParams } from "next/navigation"
import { Header } from "@/components/layout/header"
import { Sidebar } from "@/components/layout/sidebar"
import { AgoraCall } from "@/components/consultation/agora-call"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator" 
import { Copy, Mic, MicOff, Camera, CameraOff, PhoneOff, Captions, Link as LinkIcon } from "lucide-react"

export default function PatientConsultationCallPage() {
  const params = useParams() as { channel?: string }
  const channel = params?.channel || "consultation-demo"

  const callRef = useRef<any>(null)
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [captionsOn, setCaptionsOn] = useState(false)
  const [captions, setCaptions] = useState<string>("")
  const [joined, setJoined] = useState(false)
  const [callReady, setCallReady] = useState(false)

  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    if (!captionsOn) {
      try {
        recognitionRef.current?.stop?.()
      } catch {}
      return
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setCaptions("Live captions not supported on this browser.")
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event: any) => {
      let transcript = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setCaptions(transcript)
    }

    recognition.onerror = () => {
      setCaptions("Captions error. Try toggling again.")
    }

    recognition.onend = () => {
      // Auto-restart if still toggled on
      if (captionsOn) {
        try { recognition.start() } catch {}
      }
    }

    recognition.start()
    recognitionRef.current = recognition

    return () => {
      try { recognition.stop() } catch {}
    }
  }, [captionsOn])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {}
  }

  // Subscribe to backend SSE for Agora STT when captionsOn is toggled
  useEffect(() => {
    if (!captionsOn) return
    const src = new EventSource(`${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1"}/consultations/agora/stt/stream?channel=${channel}`)
    src.addEventListener("transcript", (e: any) => {
      try {
        const data = JSON.parse(e.data)
        const text = data?.text || data?.data?.text || ""
        if (text) setCaptions((prev) => (prev ? prev + "\n" : "") + text)
      } catch {}
    })
    src.onerror = () => { /* allow reconnect by browser */ }
    return () => src.close()
  }, [captionsOn, channel])

  // Auto-start/stop RT-STT task when captions toggle changes
  useEffect(() => {
    const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1").replace(/\/$/, "")
    const start = async () => {
      try {
        await fetch(`${base}/consultations/agora/stt/start`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channel, language: "en-US", baseCallback: base }),
        })
      } catch {}
    }
    const stop = async () => {
      try {
        await fetch(`${base}/consultations/agora/stt/stop`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: "" }),
        })
      } catch {}
    }
    if (captionsOn) start(); else stop()
  }, [captionsOn, channel])

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className="md:pl-64">
        <Header />
        <main className="py-6">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Telemedicine Session</h1>
                <p className="text-gray-600">Channel: <span className="font-mono">{channel}</span></p>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="bg-green-100 text-green-800">Connected</Badge>
                <Button variant="outline" onClick={copyLink} className="gap-2">
                  <LinkIcon className="w-4 h-4" /> Copy Invite Link
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Video Area */}
              <Card className="lg:col-span-2 shadow-sm">
                <CardContent className="p-4 space-y-4">
                  <div className="rounded-xl overflow-hidden bg-black aspect-video">
                    <Suspense fallback={<div className="h-full w-full grid place-items-center text-white">Loading video…</div>}>
                      <AgoraCall
                        ref={(ref: any) => {
                          callRef.current = ref;
                          setCallReady(!!ref);
                          if (ref) {
                            setJoined(ref.isJoined());
                          }
                        }}
                        channel={channel}
                      />
                    </Suspense>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <Button
                      variant={muted ? "destructive" : "default"}
                      className="gap-2"
                      disabled={!callReady}
                      onClick={async () => { const next = !muted; setMuted(next); await callRef.current?.setMuted(next) }}
                      title={muted ? "Unmute" : "Mute"}
                    >
                      {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      {muted ? "Unmute" : "Mute"}
                    </Button>
                    <Button
                      variant={cameraOff ? "destructive" : "default"}
                      className="gap-2"
                      disabled={!callReady}
                      onClick={async () => { const next = !cameraOff; setCameraOff(next); await callRef.current?.setCameraOff(next) }}
                      title={cameraOff ? "Turn Camera On" : "Turn Camera Off"}
                    >
                      {cameraOff ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                      {cameraOff ? "Camera On" : "Camera Off"}
                    </Button>
                    <Button
                      variant={captionsOn ? "default" : "outline"}
                      className="gap-2"
                      onClick={() => setCaptionsOn((v) => !v)}
                      title="Toggle Live Captions"
                    >
                      <Captions className="w-4 h-4" /> Captions
                    </Button>
                    {!joined ? (
                      <Button
                        className="gap-2"
                        disabled={!callReady}
                        onClick={async () => {
                          try {
                            await callRef.current?.join();
                            setJoined(true);
                          } catch (error) {
                            console.error("Failed to join call:", error);
                          }
                        }}
                      >
                        Join
                      </Button>
                    ) : (
                      <Button
                        variant="destructive"
                        className="gap-2"
                        onClick={async () => {
                          try {
                            await callRef.current?.leave();
                            setJoined(false);
                          } catch (error) {
                            console.error("Failed to leave call:", error);
                          }
                        }}
                      >
                        <PhoneOff className="w-4 h-4" /> Leave
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Side Info */}
              <div className="space-y-6">
                <Card className="shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    <h2 className="font-semibold text-gray-900">Session Tips</h2>
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      <li>Find a quiet, well‑lit place for your call.</li>
                      <li>Use headphones to reduce echo.</li>
                      <li>Keep your ID and recent reports handy.</li>
                    </ul>
                    <Separator className="my-2" />
                    <div className="text-xs text-gray-500">If you experience issues, refresh the page or rejoin.</div>
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    <h2 className="font-semibold text-gray-900">Live Captions</h2>
                    <div className="min-h-[120px] text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 whitespace-pre-wrap">
                      {captionsOn ? (captions || "Listening…") : "Captions are off."}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}


