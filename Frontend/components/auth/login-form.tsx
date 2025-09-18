"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, EyeOff, Mail, AlertCircle } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { supabase } from "@/lib/supabaseClient"
import { useToast } from "@/hooks/use-toast"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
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

  const handleGoogleSignIn = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      })
      if (error) {
        toast({ title: "Google Sign-in failed", description: error.message, variant: "destructive" })
      }
    } catch (err) {
      toast({ title: "Google Sign-in failed", description: "Please try again.", variant: "destructive" })
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-6">
          <span className="text-white font-bold text-2xl">U</span>
        </div>
      </div>

      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Hello Again!</h1>
        {/* <p className="text-gray-500">
          Aliquam consectetur et tincidunt praesent enim massa
        </p>
        <p className="text-gray-500">
          pellentesque velit odio neque
        </p> */}
      </div>

      {/* Login Form */}
      <Card className="border-0 shadow-none">
        <CardContent className="p-0">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                Email
              </Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 pl-4 pr-12 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500"
                  required
                />
                <Mail className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pl-4 pr-12 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-blue-500"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-transparent"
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

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="remember" 
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                  className="border-gray-300"
                />
                <Label 
                  htmlFor="remember" 
                  className="text-sm text-gray-600 cursor-pointer"
                >
                  Remember Me
                </Label>
              </div>
              <Button
                type="button"
                variant="link"
                className="text-sm text-blue-600 hover:text-blue-700 p-0 h-auto font-medium"
              >
                Recovery Password
              </Button>
            </div>

            {/* Error Alert */}
            {error && (
              <Alert variant="destructive" className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-red-700">{error}</AlertDescription>
              </Alert>
            )}

            {/* Login Button */}
            <Button 
              type="submit" 
              disabled={isLoading}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors"
            >
              {isLoading ? "Signing in..." : "Login"}
            </Button>

            {/* Google Sign In */}
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              className="w-full h-12 border-gray-300 hover:bg-gray-50 rounded-xl flex items-center justify-center gap-3 font-medium"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Sign in with Google
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Sign Up Link */}
      <div className="text-center mt-8">
        <p className="text-sm text-gray-600">
          Don't have an account yet?{" "}
          <a href="/register" className="text-blue-600 hover:text-blue-700 font-medium">
            Sign Up
          </a>
        </p>
      </div>
    </div>
  )
}