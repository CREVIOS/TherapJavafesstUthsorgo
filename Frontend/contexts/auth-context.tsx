"use client"

import { createContext, useContext, useReducer, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"

interface User {
  id: string
  email: string
  name: string
  role: "doctor" | "patient" | "admin"
  avatar?: string
  phone?: string
  dateOfBirth?: string
  gender?: string
  address?: string
}

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
}

type AuthAction = { type: "LOGIN"; payload: User } | { type: "LOGOUT" } | { type: "SET_LOADING"; payload: boolean }

const initialState: AuthState = {
  user: null,
  isLoading: true,
  isAuthenticated: false,
}

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "LOGIN":
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
      }
    case "LOGOUT":
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      }
    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      }
    default:
      return state
  }
}

const AuthContext = createContext<{
  state: AuthState
  login: (user: User) => void
  logout: () => void
} | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState)
  const router = useRouter()

  useEffect(() => {
    // Check for stored auth data on mount
    const storedUser = localStorage.getItem("uthsorgo_user")
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser)
        dispatch({ type: "LOGIN", payload: user })
        // Set cookie for middleware with proper encoding
        document.cookie = `uthsorgo_user=${encodeURIComponent(storedUser)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
      } catch (error) {
        console.error("Error parsing stored user:", error)
        localStorage.removeItem("uthsorgo_user")
        document.cookie = "uthsorgo_user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
      }
    }
    dispatch({ type: "SET_LOADING", payload: false })

    // Set up Supabase auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Supabase auth state changed:', event, session ? 'session present' : 'no session')
      
      if (event === 'SIGNED_IN' && session) {
        // User signed in - ensure we have the user data
        const storedUser = localStorage.getItem("uthsorgo_user")
        if (!storedUser) {
          // If we don't have stored user data, try to get it from Supabase
          try {
            const { data: profileData } = await supabase
              .from("users")
              .select("id,email,name,role,phone")
              .eq("id", session.user.id)
              .single()
            
            if (profileData) {
              const roleMapped = profileData.role === "PROVIDER" ? "doctor" : profileData.role === "PATIENT" ? "patient" : "admin"
              const userData = {
                id: profileData.id,
                email: profileData.email,
                name: profileData.name,
                role: roleMapped as "doctor" | "patient" | "admin",
                phone: profileData.phone ?? undefined,
              }
              login(userData)
            }
          } catch (error) {
            console.error("Error fetching user profile on auth state change:", error)
          }
        }
      } else if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        // User signed out or token refreshed
        if (event === 'SIGNED_OUT') {
          // Clear local storage and redirect to login
          localStorage.removeItem("uthsorgo_user")
          document.cookie = "uthsorgo_user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
          dispatch({ type: "LOGOUT" })
          router.push("/login")
        } else if (event === 'TOKEN_REFRESHED' && session) {
          console.log("Supabase token refreshed successfully")
        }
      }
    })

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const login = (user: User) => {
    const userString = JSON.stringify(user)
    localStorage.setItem("uthsorgo_user", userString)
    // Set cookie with proper encoding
    document.cookie = `uthsorgo_user=${encodeURIComponent(userString)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
    dispatch({ type: "LOGIN", payload: user })
  }

  const logout = async () => {
    localStorage.removeItem("uthsorgo_user")
    document.cookie = "uthsorgo_user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
    await supabase.auth.signOut()
    dispatch({ type: "LOGOUT" })
    router.push("/login")
  }

  return <AuthContext.Provider value={{ state, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
