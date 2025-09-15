"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Eye, EyeOff, Mail, Lock, AlertCircle } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { supabase } from "@/lib/supabaseClient"
import { useToast } from "@/hooks/use-toast"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const { login } = useAuth()
  const router = useRouter()
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        setError(signInError.message)
        toast({ title: "Login failed", description: signInError.message, variant: "destructive" })
        return
      }

      const supaUser = signInData.user
      if (!supaUser) {
        setError("Login failed. Please try again.")
        toast({ title: "Login failed", description: "Please try again.", variant: "destructive" })
        return
      }

      const { data: profileData, error: profileError } = await supabase
        .from("users")
        .select("id,email,name,role,phone")
        .eq("id", supaUser.id)
        .single()

      let effectiveProfile = profileData
      if (profileError || !effectiveProfile) {
        // Attempt to create a minimal profile if missing
        const { error: createErr } = await supabase
          .from("users")
          .insert({ id: supaUser.id, email: supaUser.email, name: supaUser.user_metadata?.name || "User", role: "PATIENT" })
        if (createErr) {
          setError("No profile found for this user.")
          toast({ title: "Profile missing", description: "Please contact support.", variant: "destructive" })
          return
        }
        const { data: created } = await supabase
          .from("users")
          .select("id,email,name,role,phone")
          .eq("id", supaUser.id)
          .single()
        if (!created) {
          setError("Profile could not be loaded.")
          toast({ title: "Profile error", description: "Please contact support.", variant: "destructive" })
          return
        }
        effectiveProfile = created
      }

      const roleMapped = effectiveProfile.role === "PROVIDER" ? "doctor" : effectiveProfile.role === "PATIENT" ? "patient" : "admin"

      const userData = {
        id: effectiveProfile.id,
        email: effectiveProfile.email,
        name: effectiveProfile.name,
        role: roleMapped as "doctor" | "patient" | "admin",
        phone: effectiveProfile.phone ?? undefined,
      }

        login(userData)

        await new Promise((resolve) => setTimeout(resolve, 100))

      toast({ title: "Login successful", description: `Welcome back, ${userData.name}` })

      if (userData.role === "doctor") {
        window.location.href = "/doctor"
      } else if (userData.role === "patient") {
        window.location.href = "/patient"
      } else {
        window.location.href = "/admin"
      }
    } catch (err) {
      setError("Login failed. Please try again.")
      toast({ title: "Login failed", description: "Please try again.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center">
            <span className="text-white font-bold">U</span>
          </div>
          <span className="text-2xl font-bold text-gray-900">Uthsorgo</span>
        </div>
        <h2 className="text-3xl font-bold text-gray-900">Welcome back</h2>
        <p className="text-gray-600 mt-2">Sign in to your account to continue</p>
      </div>

      <Card className="shadow-xl border-0">
        <CardHeader className="space-y-1">
          <CardTitle className="text-xl">Sign in</CardTitle>
          <CardDescription>Enter your credentials to access your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="text-center text-sm text-gray-600">
        <p>
          Don't have an account?{" "}
          <a href="/register" className="text-blue-600 hover:underline">
            Create one
          </a>
        </p>
      </div>
    </div>
  )
}
