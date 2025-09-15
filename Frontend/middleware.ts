import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Get user data from cookie
  const userCookie = request.cookies.get("uthsorgo_user")
  let user = null

  if (userCookie) {
    try {
      user = JSON.parse(decodeURIComponent(userCookie.value))
    } catch (error) {
      console.log("Invalid cookie, clearing...")
      // Invalid cookie, redirect to login
      const response = NextResponse.redirect(new URL("/login", request.url))
      response.cookies.delete("uthsorgo_user")
      return response
    }
  }

  // Public routes that don't require authentication
  const publicRoutes = ["/login", "/register", "/forgot-password", "/verify-email"]
  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route))

  // If no user and trying to access protected route
  if (!user && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // If user exists but trying to access public page, redirect to appropriate dashboard
  if (user && isPublicRoute) {
    if (user.role === "doctor") {
      return NextResponse.redirect(new URL("/doctor", request.url))
    } else if (user.role === "patient") {
      return NextResponse.redirect(new URL("/patient", request.url))
    } else if (user.role === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url))
    }
  }

  // Role-based route protection
  if (user) {
    const isConsultationRoute = pathname.startsWith("/consultation")

    // Doctor routes - exact matches and prefixes (exclude shared consultation route)
    const isDoctorRoute = pathname.startsWith("/doctor")

    // Patient routes
    const isPatientRoute = pathname.startsWith("/patient")
    const isAdminRoute = pathname.startsWith("/admin")

    // Redirect if user is accessing wrong role's routes (allow shared consultation route for all)
    if (!isConsultationRoute) {
      if (user.role === "doctor" && (isPatientRoute || isAdminRoute)) {
        return NextResponse.redirect(new URL("/doctor", request.url))
      }

      if (user.role === "patient" && (isDoctorRoute || isAdminRoute)) {
        return NextResponse.redirect(new URL("/patient", request.url))
      }

      if (user.role === "admin" && (isDoctorRoute || isPatientRoute)) {
        return NextResponse.redirect(new URL("/admin", request.url))
      }
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
