import { LoginForm } from "@/components/auth/login-form"

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex min-h-screen">
        {/* Left Side - Branding & Features */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 relative overflow-hidden">
          {/* Background Elements */}
          <div className="absolute inset-0">
            {/* Floating Orbs */}
            <div className="absolute top-16 left-16 w-12 h-12 bg-orange-400 rounded-full opacity-70 animate-float"></div>
            <div className="absolute top-24 right-24 w-6 h-6 bg-green-400 rounded-full opacity-60 animate-float-delayed"></div>
            <div className="absolute bottom-32 left-12 w-8 h-8 bg-yellow-400 rounded-full opacity-80 animate-float"></div>
            <div className="absolute bottom-16 right-16 w-16 h-16 bg-red-400 rounded-full opacity-40 animate-float-delayed"></div>
            <div className="absolute top-1/2 left-1/4 w-4 h-4 bg-purple-400 rounded-full opacity-70 animate-float"></div>
            <div className="absolute top-2/3 right-1/3 w-10 h-10 bg-pink-400 rounded-full opacity-50 animate-float-delayed"></div>
          </div>

          <div className="relative z-10 flex flex-col justify-between h-full px-8 py-12 text-white">
            {/* Top Section with Cards */}
            <div className="flex-1 relative">
              {/* AI Diagnostics Card */}
              <div className="absolute top-8 left-0 bg-white/10 backdrop-blur-sm rounded-2xl p-4 w-64 shadow-lg border border-white/20 animate-float">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">AI Diagnostics</h4>
                    <p className="text-xs text-blue-100">Advanced AI Analysis</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-100">Accuracy Rate</span>
                    <span className="font-semibold">98.5%</span>
                  </div>
                  <div className="w-full bg-white/20 rounded-full h-1.5">
                    <div className="bg-green-400 h-1.5 rounded-full" style={{width: '98.5%'}}></div>
                  </div>
                </div>
              </div>

              {/* Patient Management Card */}
              <div className="absolute top-32 right-4 bg-white/10 backdrop-blur-sm rounded-2xl p-4 w-56 shadow-lg border border-white/20 animate-float-delayed">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Patient Care</h4>
                    <p className="text-xs text-blue-100">Comprehensive Management</p>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-center">
                    <p className="text-xl font-bold">1,247</p>
                    <p className="text-xs text-blue-100">Active Patients</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold">89</p>
                    <p className="text-xs text-blue-100">Providers</p>
                  </div>
                </div>
              </div>

              {/* Prescription Card */}
              <div className="absolute top-56 left-8 bg-white/10 backdrop-blur-sm rounded-2xl p-4 w-60 shadow-lg border border-white/20 animate-float">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 2a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm">Smart Prescriptions</h4>
                    <p className="text-xs text-blue-100">Intelligent Medication</p>
                  </div>
                </div>
                <p className="text-xs text-blue-100">Automated drug interaction checks and dosage optimization</p>
              </div>
            </div>

            {/* Bottom Content */}
            <div className="mt-8">
              <h1 className="text-3xl lg:text-4xl font-bold mb-4 leading-tight">
                AI-Powered Healthcare
                <br />
                Management System
              </h1>
              <p className="text-lg text-blue-100 mb-6 max-w-sm leading-relaxed">
                Streamline patient care with advanced AI diagnostics and comprehensive healthcare management tools.
              </p>
              
              {/* Progress Dots */}
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-white rounded-full"></div>
                <div className="w-2 h-2 bg-white/50 rounded-full"></div>
                <div className="w-2 h-2 bg-white/30 rounded-full"></div>
              </div>
            </div>
          </div>

          {/* Additional Decorative Elements */}
          <div className="absolute top-1/4 right-16 w-24 h-24 bg-white/5 rounded-full blur-xl animate-pulse"></div>
          <div className="absolute bottom-1/3 left-16 w-20 h-20 bg-white/5 rounded-full blur-xl animate-pulse"></div>
        </div>

        {/* Right Side - Login Form */}
        <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-12">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}