"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
  Calendar, 
  Search, 
  Star, 
  ArrowRight, 
  Stethoscope, 
  Heart, 
  Brain, 
  Eye, 
  Baby, 
  Play,
  Users,
  TrendingUp,
  DollarSign,
  Award,
  MapPin,
  Mail,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  ChevronRight
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"

export default function UthsorgoLandingPage() {
  const specialists = [
    { name: "Cardiologist", icon: Heart, color: "bg-red-100 text-red-600" },
    { name: "Neurologist", icon: Brain, color: "bg-purple-100 text-purple-600" },
    { name: "Dermatologist", icon: Eye, color: "bg-green-100 text-green-600" },
    { name: "Pediatrics", icon: Baby, color: "bg-blue-100 text-blue-600" },
    { name: "Dental Care", icon: Star, color: "bg-yellow-100 text-yellow-600" }
  ]

  const teamMembers = [
    { name: "Dr. Sarah Johnson", role: "Cardiologist", image: "/api/placeholder/48/48" },
    { name: "Dr. Michael Chen", role: "Neurologist", image: "/api/placeholder/48/48" },
    { name: "Dr. Emily Davis", role: "Dermatologist", image: "/api/placeholder/48/48" },
    { name: "Dr. Ahmed Rahman", role: "Pediatrician", image: "/api/placeholder/48/48" },
    { name: "Dr. Lisa Wilson", role: "Dentist", image: "/api/placeholder/48/48" }
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="relative">
        <nav className="flex items-center justify-between px-6 lg:px-12 py-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">Uthsorgo</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <Link href="/" className="text-gray-700 hover:text-blue-600">Home</Link>
            <Link href="/services" className="text-gray-700 hover:text-blue-600">Services</Link>
            <Link href="/doctors" className="text-gray-700 hover:text-blue-600">Doctors</Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">EN</span>
            <Button variant="outline" size="sm">Log in</Button>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">Register</Button>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 lg:px-12 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Side */}
            <div className="space-y-8">
              {/* Stats */}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>WE PROVIDE A COMPREHENSIVE RANGE OF</span>
                <div className="w-20 h-px bg-gray-300"></div>
              </div>
              <div className="text-sm text-gray-600">
                MEDICAL SERVICES TO MEET ALL YOUR HEALTHCARE NEEDS.
              </div>

              {/* User Stats */}
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {[1, 2, 3].map((i) => (
                    <Avatar key={i} className="w-12 h-12 border-2 border-white">
                      <AvatarImage src={`/api/placeholder/48/48`} />
                      <AvatarFallback>U{i}</AvatarFallback>
                    </Avatar>
                  ))}
                </div>
                <div>
                  <div className="text-2xl font-bold">125k+</div>
                  <div className="text-sm text-gray-600">TRUSTED USER</div>
                </div>
              </div>

              {/* Main Heading */}
              <div className="space-y-4">
                <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                  Trusted Specialist
                  <br />
                  for Every <span className="text-blue-600">Medical</span>
                  <br />
                  <span className="flex items-center gap-4">
                    Need
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <ChevronRight className="w-6 h-6 text-blue-600" />
                    </div>
                  </span>
                </h1>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4">
                <Button className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-3 rounded-full flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Schedule an Appointment
                </Button>
                <Button variant="outline" className="px-6 py-3 rounded-full flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Find Doctor
                </Button>
              </div>
            </div>

            {/* Right Side - Floating Cards */}
            <div className="relative">
              {/* Main Doctor Card */}
              <div className="relative z-10">
                <div className="bg-white rounded-3xl p-6 shadow-2xl border max-w-md mx-auto">
                  <div className="aspect-square bg-gray-100 rounded-2xl mb-4 relative overflow-hidden">
                    <Image
                      src="/api/placeholder/400/400"
                      alt="Doctor"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="text-center space-y-2">
                    <h3 className="font-semibold text-lg">We'll Help You Plan Extraordinary Medical Services.</h3>
                    <div className="flex items-center gap-2 justify-center">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src="/api/placeholder/32/32" />
                        <AvatarFallback>AM</AvatarFallback>
                      </Avatar>
                      <div className="text-left">
                        <div className="font-medium text-sm">Alex Mtaba</div>
                        <div className="text-xs text-gray-600">Dentist</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Specialty Cards */}
              <div className="absolute -top-8 -left-8 z-20">
                <div className="bg-white rounded-2xl p-4 shadow-xl border">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center">
                      <Heart className="w-6 h-6 text-pink-600" />
                    </div>
                    <div>
                      <div className="font-medium">Orthopedics</div>
                      <div className="flex -space-x-1">
                        {[1, 2, 3].map((i) => (
                          <Avatar key={i} className="w-6 h-6 border border-white">
                            <AvatarImage src={`/api/placeholder/24/24`} />
                            <AvatarFallback>D{i}</AvatarFallback>
                          </Avatar>
                        ))}
                      </div>
                      <div className="text-xs text-gray-600">12pm - 4 pm</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specialty Pills */}
              <div className="absolute -bottom-16 -right-4 z-20">
                <div className="flex flex-wrap gap-2 max-w-xs">
                  {specialists.map((spec, index) => (
                    <Badge key={index} variant="secondary" className="px-4 py-2 bg-gray-900 text-white hover:bg-gray-800">
                      {spec.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="px-6 lg:px-12 py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl lg:text-5xl font-bold text-gray-900 mb-2">30M+</div>
              <div className="text-gray-600">Global Users</div>
            </div>
            <div>
              <div className="text-4xl lg:text-5xl font-bold text-gray-900 mb-2">30%</div>
              <div className="text-gray-600">Upto Savings rate</div>
            </div>
            <div>
              <div className="text-4xl lg:text-5xl font-bold text-gray-900 mb-2">$100M</div>
              <div className="text-gray-600">Capital raised</div>
            </div>
            <div>
              <div className="text-4xl lg:text-5xl font-bold text-gray-900 mb-2">60+</div>
              <div className="text-gray-600">Team Members</div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="px-6 lg:px-12 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Insight Card */}
            <div>
              <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
                <div className="aspect-video bg-gradient-to-br from-teal-400 to-cyan-500 relative">
                  <div className="absolute top-4 left-4">
                    <Badge className="bg-white text-gray-900">INSIGHT</Badge>
                  </div>
                  <div className="absolute bottom-4 left-4 text-white">
                    <div className="text-2xl font-bold mb-2">30/11/2024</div>
                    <div className="text-lg">We are here to support your health</div>
                  </div>
                  <Button className="absolute bottom-4 right-4 bg-white text-gray-900 hover:bg-gray-100 rounded-full w-12 h-12 p-0">
                    <Play className="w-4 h-4" />
                  </Button>
                </div>
                <div className="p-6">
                  <Button variant="outline" className="rounded-full">
                    Learn More
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            </div>

            {/* About Content */}
            <div className="space-y-6">
              <Badge variant="outline" className="text-blue-600 border-blue-600">About us</Badge>
              <h2 className="text-4xl font-bold text-gray-900 leading-tight">
                Our team of highly trained 
                <span className="text-blue-600"> medical</span> professionals is 
                here to provide the best 
                possible care.
              </h2>
              <Button className="bg-blue-600 hover:bg-blue-700 rounded-full px-6 py-3 flex items-center gap-2">
                LEARN MORE
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="px-6 lg:px-12 py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Team Card */}
            <div>
              <Card className="bg-white rounded-3xl p-8">
                <div className="flex items-center gap-2 mb-4">
                  <Badge variant="outline" className="text-blue-600 border-blue-600">OUR TEAM</Badge>
                </div>
                <h3 className="text-xl font-bold mb-6">Our team can help you get best everything.</h3>
                <div className="flex -space-x-4 mb-4">
                  {teamMembers.map((member, index) => (
                    <Avatar key={index} className="w-12 h-12 border-4 border-white">
                      <AvatarImage src={member.image} />
                      <AvatarFallback>{member.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                  ))}
                </div>
              </Card>
            </div>

            {/* Get Bonus Card */}
            <div>
              <Card className="bg-gradient-to-br from-blue-600 to-blue-800 text-white rounded-3xl p-8">
                <Badge className="bg-white text-blue-600 mb-4">GET A BONUS</Badge>
                <h3 className="text-xl font-bold mb-4">Discover our latest medical features.</h3>
                <div className="space-y-4">
                  <Input 
                    placeholder="Email" 
                    className="bg-white text-gray-900 border-0 rounded-xl"
                  />
                  <Button className="w-full bg-blue-500 hover:bg-blue-400 rounded-xl">
                    Subscribe
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Support Section */}
      <section className="px-6 lg:px-12 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-blue-600 border-blue-600">NEW</Badge>
                <span className="text-sm text-gray-600">Reach out to us with any questions or to schedule a visit</span>
              </div>
              <h2 className="text-4xl font-bold text-gray-900">
                We are here to support your health at every stage and look forward
              </h2>
              
              {/* Feature Cards */}
              <div className="grid gap-4">
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Brain className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-semibold">NEUROLOGIST</div>
                    <div className="text-sm text-gray-600">EXPERT IN TREATING DISORDERS OF THE NERVOUS SYSTEM, INCLUDING THE BRAIN AND SPINAL CORD</div>
                    <Button variant="link" className="p-0 text-blue-600">Learn More</Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Support Image */}
            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-blue-100 to-blue-200 rounded-3xl overflow-hidden">
                <Image
                  src="/api/placeholder/600/600"
                  alt="Healthcare Professional"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partners */}
      <section className="px-6 lg:px-12 py-8 border-t border-gray-100">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between opacity-60">
            <div className="text-lg font-semibold">deliveroo</div>
            <div className="text-lg font-semibold">asana</div>
            <div className="text-lg font-semibold">amazon</div>
            <div className="text-lg font-semibold">Spotify</div>
          </div>
        </div>
      </section>

      {/* Blog Section */}
      <section className="px-6 lg:px-12 py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Feel free to explore our content & join with us</h2>
            <p className="text-gray-600">FEEL TO EXPLORE OUR CONTENT AND JOIN WITH OUR COMMUNITY AND ENJOY YOUR LIFE BETTER EXPERIENCE.</p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-8">
            {[1, 2].map((i) => (
              <Card key={i} className="bg-white rounded-3xl overflow-hidden">
                <div className="aspect-video bg-gradient-to-br from-blue-400 to-cyan-500 relative">
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-white text-gray-900">BLOG/ARTICLE</Badge>
                  </div>
                  <Button className="absolute bottom-4 right-4 bg-white text-gray-900 hover:bg-gray-100 rounded-full w-12 h-12 p-0">
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
                <div className="p-6">
                  <h3 className="font-bold text-lg mb-2">{i === 1 ? "5 Essential Health Screenings Everyone" : "Understanding Medical Technology"}</h3>
                  <Button variant="outline" className="rounded-full">
                    Learn More
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 lg:px-12 py-16 bg-white border-t">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Join Our Team Of Dedicated Healthcare Professionals
            </h2>
          </div>

          <div className="grid lg:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold mb-4">PRODUCT</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div>PATIENT RESOURCES</div>
                <div>APPOINTMENTS</div>
                <div>SERVICES</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">COMPANY</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div>ABOUT</div>
                <div>MISSION</div>
                <div>CAREER</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">NEWSLETTER</h4>
              <div className="space-y-4">
                <Input placeholder="Email" />
                <Button className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl">Send</Button>
              </div>
            </div>
            <div className="flex justify-center lg:justify-end">
              <div className="flex gap-4">
                <Button variant="outline" size="icon" className="rounded-full">
                  <Facebook className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Twitter className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Instagram className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Linkedin className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row justify-between items-center pt-8 border-t border-gray-100 text-sm text-gray-600">
            <div>2024 All Rights Reserved</div>
            <div className="flex gap-6 mt-4 lg:mt-0">
              <Link href="/terms">TERMS & CONDITIONS</Link>
              <Link href="/privacy">PRIVACY POLICY</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}