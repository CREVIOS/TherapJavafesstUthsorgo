"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { supabase } from "@/lib/supabaseClient"
import { useToast } from "@/hooks/use-toast"

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  )
}

function VerifyEmailContent() {
  const params = useSearchParams()
  const emailParam = params.get("email") || ""
  const [email, setEmail] = useState(emailParam)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    setEmail(emailParam)
  }, [emailParam])

  const resend = async () => {
    if (!email) return
    setIsSending(true)
    setError("")
    try {
      const { error: err } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/login` },
      })
      if (err) {
        setError(err.message)
        toast({ title: "Resend failed", description: err.message, variant: "destructive" })
        return
      }
      toast({ title: "Email sent", description: "Check your inbox for the confirmation email." })
    } catch (e) {
      setError("Could not resend confirmation email.")
      toast({ title: "Resend failed", description: "Please try again.", variant: "destructive" })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg">
        <Card className="shadow-xl border-0">
          <CardHeader>
            <CardTitle>Confirm your email</CardTitle>
            <CardDescription>
              We sent a confirmation link to {email || "your email"}. Please check your inbox and click the link to
              activate your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="flex items-center gap-3">
              <Button onClick={resend} disabled={!email || isSending}>
                {isSending ? "Sending..." : "Resend confirmation email"}
              </Button>
              <Button variant="ghost" asChild>
                <a href="/login">Back to login</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


