
"use client"

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import type { IAgoraRTCClient, ICameraVideoTrack, IMicrophoneAudioTrack, IRemoteVideoTrack, IRemoteAudioTrack, ILocalVideoTrack } from "agora-rtc-sdk-ng"

const APP_ID_ENV = process.env.NEXT_PUBLIC_AGORA_APP_ID

type TokenResponse = { appId?: string; token?: string | null; channel: string; uid: string; expireTs: number }

type Props = { channel?: string; uid?: string; appId?: string }

export type AgoraCallHandle = {
  join: () => Promise<void>
  leave: () => Promise<void>
  setMuted: (muted: boolean) => Promise<void>
  setCameraOff: (off: boolean) => Promise<void>
  isJoined: () => boolean
  startScreenShare: () => Promise<void>
  stopScreenShare: () => Promise<void>
  isScreenSharing: () => boolean
}

// Make sure the component is exported as default for dynamic import
const AgoraCall = forwardRef<AgoraCallHandle, Props>(function AgoraCall(
  { channel: channelProp, uid: uidProp, appId: appIdProp },
  ref
) {
  const [client, setClient] = useState<IAgoraRTCClient | null>(null)
  const [agora, setAgora] = useState<any>(null)
  const [joined, setJoined] = useState(false)
  const [screenSharing, setScreenSharing] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const localVideoRef = useRef<HTMLDivElement>(null)
  const remoteVideoRef = useRef<HTMLDivElement>(null)
  const screenVideoRef = useRef<HTMLDivElement>(null)
  const localOverlayRef = useRef<HTMLDivElement>(null)
  const localTracksRef = useRef<{ mic?: IMicrophoneAudioTrack; cam?: ICameraVideoTrack }>({})
  const screenTrackRef = useRef<ILocalVideoTrack | undefined>(undefined)
  const remoteTrackRef = useRef<{ video?: IRemoteVideoTrack; audio?: IRemoteAudioTrack }>({})
  const desiredMuteRef = useRef<boolean>(false)
  const desiredCameraOffRef = useRef<boolean>(false)
  const channelRef = useRef<string>(channelProp || "consultation-demo")
  const uidRef = useRef<string>(uidProp || `u_${Math.random().toString(36).slice(2, 10)}`)

  const resolveChannel = (): string => {
    return channelRef.current
  }

  const resolveUid = (): string => {
    return uidRef.current
  }

  const resolveAppId = (): string | undefined => {
    return appIdProp || APP_ID_ENV
  }

  useEffect(() => {
    setIsClient(true)
    
    if (typeof window !== "undefined") {
      if (!channelProp || !channelProp.trim()) {
        const parts = window.location.pathname.split("/").filter(Boolean)
        const last = parts[parts.length - 1]
        if (last) {
          channelRef.current = last
        }
      }
    }


    let cancelled = false
    import("agora-rtc-sdk-ng").then((mod) => {
      if (cancelled) return
      const AgoraRTC = mod.default
      setAgora(AgoraRTC)
      const c = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" })
      setClient(c)
    }).catch((e) => {
      console.error("Failed to load Agora SDK", e)
    })
    
    return () => {
      cancelled = true
      if (client) {
        client.leave().catch(() => {})
      }
      setClient(null)
    }
  }, [])

  const getTokenViaBackend = async (ch: string, u: string): Promise<TokenResponse> => {
    const base = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1"
    console.log("Requesting token from:", `${base}/consultations/agora/token`)

    try {
      const res = await fetch(`${base}/consultations/agora/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: ch, uid: u })
      })

      console.log("Token response status:", res.status)

      if (!res.ok) {
        const errorText = await res.text()
        console.error("Token request failed:", res.status, errorText)
        throw new Error(`Failed to get token: ${res.status} ${errorText}`)
      }

      const data = await res.json()
      console.log("Token response data:", data)
      return data
    } catch (error) {
      console.error("Token request error:", error)
      throw error
    }
  }

  const join = async () => {
    if (!client) {
      console.error("Agora client not initialized")
      return
    }
    if (joined) {
      console.log("Already joined")
      return
    }

    const ch = resolveChannel()
    const u = resolveUid()

    console.log("Starting join process", { channel: ch, uid: u })

    try {
      let appId = resolveAppId()
      let token: string | null = null

      console.log("App ID from env:", appId)

      if (!appId) {
        console.log("No app ID in env, trying backend token endpoint")
        try {
          const resp = await getTokenViaBackend(ch, u)
          appId = resp.appId
          token = resp.token || null
        } catch (e) {
          console.error("Failed to fetch Agora token from backend. Set NEXT_PUBLIC_AGORA_APP_ID or ensure backend is running.", e)
          throw e
        }
      }

      if (!appId) {
        console.error("No Agora app ID available")
        throw new Error("Agora appId not configured")
      }

      client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType)
        if (mediaType === "video") {
          const vTrack = user.videoTrack
          if (vTrack && remoteVideoRef.current) {
            remoteTrackRef.current.video = vTrack
            vTrack.play(remoteVideoRef.current)
          }
        }
        if (mediaType === "audio") {
          const aTrack = user.audioTrack
          if (aTrack) {
            remoteTrackRef.current.audio = aTrack
            aTrack.play()
          }
        }
      })

      console.log("Joining Agora", { appId, channel: ch, uid: u, hasToken: !!token })
      await client.join(appId, ch, token || null as any, u)

      // Try to get local tracks, but don't fail publish if permissions are denied
      try {
        if (!agora) throw new Error("Agora SDK not loaded")
        const [mic, cam] = await agora.createMicrophoneAndCameraTracks()
        localTracksRef.current.mic = mic
        localTracksRef.current.cam = cam
        await mic.setEnabled(!desiredMuteRef.current)
        await cam.setEnabled(!desiredCameraOffRef.current)
        if (localVideoRef.current) cam.play(localVideoRef.current)
      } catch (e) {
        console.warn("Could not access mic/cam. Proceeding without local publish.", e)
      }

      const tracksToPublish = [] as any[]
      if (localTracksRef.current.mic) tracksToPublish.push(localTracksRef.current.mic)
      if (localTracksRef.current.cam) tracksToPublish.push(localTracksRef.current.cam)
      if (tracksToPublish.length > 0) {
        await client.publish(tracksToPublish)
      }

      setJoined(true)
    } catch (err) {
      console.error("Agora join failed", err)
    }
  }

  const leave = async () => {
    try {
      await client?.unpublish()
      localTracksRef.current.cam?.close()
      localTracksRef.current.mic?.close()
      if (screenTrackRef.current) {
        try { await client?.unpublish(screenTrackRef.current) } catch {}
        try { screenTrackRef.current.close() } catch {}
      }
      remoteTrackRef.current.video?.stop()
      await client?.leave()
    } finally {
      setJoined(false)
      localTracksRef.current = {}
      setScreenSharing(false)
      screenTrackRef.current = undefined
    }
  }

  const setMuted = async (muted: boolean) => {
    desiredMuteRef.current = muted
    if (localTracksRef.current.mic) {
      await localTracksRef.current.mic.setEnabled(!muted)
    }
  }

  const setCameraOff = async (off: boolean) => {
    desiredCameraOffRef.current = off
    if (localTracksRef.current.cam) {
      await localTracksRef.current.cam.setEnabled(!off)
    }
  }

  const startScreenShare = async () => {
    if (!client || !agora || screenTrackRef.current) return
    try {
      // Ensure we are not publishing two video tracks at once
      if (localTracksRef.current.cam) {
        try { await client.unpublish(localTracksRef.current.cam) } catch {}
        try { localTracksRef.current.cam.stop() } catch {}
      }
      // createScreenVideoTrack supports different capture sources; 'auto' lets browser choose
      const screen = await agora.createScreenVideoTrack({}, "auto")
      screenTrackRef.current = screen
      await client.publish(screen)
      // Stop automatically when user ends sharing from browser UI
      ;(screen as any).on?.("track-ended", async () => {
        await stopScreenShare()
      })
      // Play local preview of the shared screen in the main canvas
      try {
        if (screenVideoRef.current) {
          screen.play(screenVideoRef.current)
        }
      } catch {}
      setScreenSharing(true)
    } catch (e) {
      console.error("Failed to start screen sharing", e)
    }
  }

  const stopScreenShare = async () => {
    if (!client || !screenTrackRef.current) { setScreenSharing(false); return }
    try {
      await client.unpublish(screenTrackRef.current)
    } catch {}
    try { screenTrackRef.current.stop?.() } catch {}
    try { screenTrackRef.current.close() } catch {}
    screenTrackRef.current = undefined
    setScreenSharing(false)
    // Restore camera publication if available
    const cam = localTracksRef.current.cam
    if (cam) {
      try { await cam.setEnabled(!desiredCameraOffRef.current) } catch {}
      try { if (localVideoRef.current) cam.play(localVideoRef.current) } catch {}
      try { await client.publish(cam) } catch {}
    }
  }

  useImperativeHandle(ref, () => ({
    join,
    leave,
    setMuted,
    setCameraOff,
    isJoined: () => joined,
    startScreenShare,
    stopScreenShare,
    isScreenSharing: () => screenSharing,
  }))

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden">
      {/* Main canvas: show remote video normally; when screen sharing, show local screen preview instead */}
      <div className="absolute inset-0 bg-black">
        <div ref={remoteVideoRef} className="w-full h-full" style={{ display: screenSharing ? 'none' : 'block' }} />
        <div ref={screenVideoRef} className="w-full h-full" style={{ display: screenSharing ? 'block' : 'none' }} />
      </div>
      <div
        ref={localOverlayRef}
        className="absolute bottom-3 right-3 w-40 sm:w-52 aspect-video rounded-lg overflow-hidden shadow-lg ring-1 ring-white/20 bg-black/60 backdrop-blur-[1px]"
      >
        <div ref={localVideoRef} className="w-full h-full" />
      </div>
    </div>
  )
})

export { AgoraCall }
export default AgoraCall
