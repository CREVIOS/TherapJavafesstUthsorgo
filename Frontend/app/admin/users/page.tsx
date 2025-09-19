"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Table, 
  TableHeader, 
  TableRow, 
  TableHead, 
  TableBody, 
  TableCell 
} from "@/components/ui/table"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
  Search, 
  Plus, 
  MoreHorizontal, 
  Mail, 
  Phone,
  Edit, 
  Trash2, 
  CheckCircle2, 
  XCircle,
  UserPlus,
  Users,
  Shield,
  Stethoscope,
  User,
  Calendar,
  RefreshCw,
  TrendingUp,
  Filter,
  Download,
  Settings,
  Eye,
  ArrowRight,
  Star,
  Clock
} from "lucide-react"
import { useState, useEffect } from "react"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiGet, apiPost, apiDelete } from "@/lib/api"
import { Skeleton } from "@/components/ui/skeleton"
import { AddUserDialog } from "@/components/admin/add-user-dialog"

// User type definition - matches backend UserResponse
interface User {
  id: string
  name: string
  email: string
  role: 'PATIENT' | 'PROVIDER' | 'ADMIN'
  phone?: string
  isActive: boolean
  createdAt: string
  profileUrl?: string
  // Provider specific
  specialization?: string
  licenseNumber?: string
  isVerified?: boolean
  // Patient specific
  dateOfBirth?: string
  gender?: string
  bloodType?: string
  // Admin specific
  accessLevel?: string
  department?: string
}

// Backend API response types
interface UserPageResponse {
  content: User[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
  numberOfElements: number
}

interface UserStatistics {
  totalPatients: number
  totalProviders: number
  totalAdmins: number
  totalActiveUsers: number
  recentRegistrations: number
  incompleteProfiles: number
}


export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRole, setSelectedRole] = useState<string>("all")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [statistics, setStatistics] = useState<UserStatistics | null>(null)
  const [pagination, setPagination] = useState({
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0
  })
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Handle user added callback
  const handleUserAdded = () => {
    setRefreshTrigger(prev => prev + 1)
    loadUsers(0, selectedRole, searchTerm)
    loadStatistics()
  }

  // Load users from backend API
  const loadUsers = async (page = 0, role?: string, search?: string) => {
    try {
      setLoading(true)
      setError(null)
      
      let endpoint = `/users?page=${page}&size=${pagination.size}&sortBy=createdAt&sortDir=desc`
      
      // Add role filter if specified
      if (role && role !== "all") {
        endpoint += `&role=${role}`
      }
      
      // Use search endpoint if search term is provided
      if (search && search.trim()) {
        endpoint = `/users/search?q=${encodeURIComponent(search.trim())}&page=${page}&size=${pagination.size}`
        if (role && role !== "all") {
          endpoint += `&role=${role}`
        }
      }
      
      console.log('Loading users from:', endpoint)
      const response = await apiGet<UserPageResponse>(endpoint)
      
      if (response && response.content) {
        setUsers(response.content)
        setPagination(prev => ({
          ...prev,
          page: response.number,
          totalElements: response.totalElements,
          totalPages: response.totalPages
        }))
      } else {
        console.warn("Unexpected API response structure:", response)
        setUsers([])
      }
    } catch (error) {
      console.error("Error loading users:", error)
      setError(error instanceof Error ? error.message : 'Failed to load users')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  // Load user statistics
  const loadStatistics = async () => {
    try {
      const stats = await apiGet<UserStatistics>("/users/statistics")
      setStatistics(stats)
    } catch (error) {
      console.error("Error loading statistics:", error)
    }
  }

  // Initial load
  useEffect(() => {
    loadUsers()
    loadStatistics()
  }, [])

  // Reload when filters change
  useEffect(() => {
    const role = selectedRole !== "all" ? selectedRole : undefined
    const search = searchTerm.trim() || undefined
    loadUsers(0, role, search)
  }, [selectedRole, searchTerm])

  // Users are already filtered by the backend API
  const filteredUsers = users

  // User management functions
  const handleActivateUser = async (userId: string) => {
    try {
      await apiPost(`/users/${userId}/activate`, {})
      // Reload users after activation
      loadUsers(pagination.page, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)
      loadStatistics()
    } catch (error) {
      console.error("Error activating user:", error)
      setError("Failed to activate user")
    }
  }

  const handleDeactivateUser = async (userId: string) => {
    try {
      await apiPost(`/users/${userId}/deactivate`, {})
      // Reload users after deactivation
      loadUsers(pagination.page, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)
      loadStatistics()
    } catch (error) {
      console.error("Error deactivating user:", error)
      setError("Failed to deactivate user")
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return
    }
    
    try {
      await apiDelete(`/users/${userId}`)
      // Reload users after deletion
      loadUsers(pagination.page, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)
      loadStatistics()
    } catch (error) {
      console.error("Error deleting user:", error)
      setError("Failed to delete user")
    }
  }

  // Get role badge variant
  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'ADMIN': return "destructive"
      case 'PROVIDER': return "default"
      case 'PATIENT': return "secondary"
      default: return "outline"
    }
  }

  // Get role icon
  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'ADMIN': return Shield
      case 'PROVIDER': return Stethoscope
      case 'PATIENT': return User
      default: return User
    }
  }

  // Get user initials
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2)
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <AdminLayout 
      title="User Management" 
      description="Manage all system users, roles, and permissions"
    >
      <div className="space-y-6">
        {/* Error State */}
        {error && (
          <Card className="border-l-4 border-l-red-500 animate-in fade-in slide-in-from-left-4 duration-500 shadow-lg bg-gradient-to-r from-red-50 to-orange-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-red-100 animate-pulse">
                    <XCircle className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <p className="font-medium text-red-700">Failed to load users</p>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                </div>
                <Button 
                  onClick={() => window.location.reload()} 
                  variant="outline" 
                  size="sm"
                  className="gap-2 hover:shadow-md transition-all duration-300 hover:scale-105 border-red-200 hover:border-red-300"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Header with stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 via-white to-blue-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                    <TrendingUp className="h-3 w-3 text-green-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                    {loading ? '--' : statistics?.totalActiveUsers || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 group-hover:from-blue-200 group-hover:to-blue-300 transition-all duration-300">
                  <Users className="h-8 w-8 text-blue-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-green-500 bg-gradient-to-br from-green-50 via-white to-green-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                    <Star className="h-3 w-3 text-green-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
                    {loading ? '--' : statistics?.totalActiveUsers || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-green-100 to-green-200 group-hover:from-green-200 group-hover:to-green-300 transition-all duration-300">
                  <CheckCircle2 className="h-8 w-8 text-green-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 via-white to-purple-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Providers</p>
                    <Settings className="h-3 w-3 text-purple-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
                    {loading ? '--' : statistics?.totalProviders || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 group-hover:from-purple-200 group-hover:to-purple-300 transition-all duration-300">
                  <Stethoscope className="h-8 w-8 text-purple-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-orange-500 bg-gradient-to-br from-orange-50 via-white to-orange-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Patients</p>
                    <Clock className="h-3 w-3 text-orange-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-orange-800 bg-clip-text text-transparent">
                    {loading ? '--' : statistics?.totalPatients || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 group-hover:from-orange-200 group-hover:to-orange-300 transition-all duration-300">
                  <User className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and search */}
        <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-slate-50 via-white to-slate-50/30 overflow-hidden relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <div className="absolute inset-0 bg-gradient-to-r from-slate-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          <CardContent className="p-6 relative">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="flex-1">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5 group-hover:text-blue-600 transition-colors duration-300" />
                  <Input 
                    placeholder="Search users by name, email, or specialization..." 
                    className="pl-12 h-12 border-2 focus:border-blue-300 transition-all duration-300 rounded-xl bg-white/50 backdrop-blur-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="flex gap-3">
                <div className="flex items-center gap-2 px-3 py-2 bg-white/50 rounded-xl border-2 border-slate-200">
                  <Filter className="h-4 w-4 text-slate-600" />
                  <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger className="w-36 border-0 bg-transparent focus:ring-0">
                      <SelectValue placeholder="Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="PROVIDER">Provider</SelectItem>
                      <SelectItem value="PATIENT">Patient</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center gap-2 px-3 py-2 bg-white/50 rounded-xl border-2 border-slate-200">
                  <Settings className="h-4 w-4 text-slate-600" />
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-36 border-0 bg-transparent focus:ring-0">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Button 
                  onClick={() => {
                    loadUsers(pagination.page, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)
                    loadStatistics()
                  }}
                  variant="outline" 
                  className="gap-2 h-12 px-6 hover:shadow-lg transition-all duration-300 hover:scale-105 rounded-xl"
                >
                  <RefreshCw className="h-5 w-5" />
                  Refresh
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Users table */}
        <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-white via-slate-50/30 to-white overflow-hidden relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
          <div className="absolute inset-0 bg-gradient-to-r from-slate-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          <CardHeader className="relative">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="p-2 rounded-full bg-gradient-to-br from-slate-100 to-slate-200">
                <Users className="h-5 w-5 text-slate-600" />
              </div>
              Users ({filteredUsers.length})
            </CardTitle>
            <CardDescription className="text-base">
              Manage all system users and their permissions
            </CardDescription>
          </CardHeader>
          <CardContent className="relative">
            {loading ? (
              <div className="space-y-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center space-x-4 p-4 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100/50">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-3 flex-1">
                      <Skeleton className="h-4 w-1/4" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                    <Skeleton className="h-8 w-20" />
                  </div>
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-16">
                <div className="p-6 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                  <Users className="h-12 w-12 text-slate-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-600 mb-3">
                  {filteredUsers.length === 0 ? 'No users found' : 'No users match your filters'}
                </h3>
                <p className="text-slate-500 mb-6 max-w-md mx-auto">
                  {filteredUsers.length === 0 
                    ? 'There are no users in the system yet.' 
                    : 'Try adjusting your search criteria or filters.'
                  }
                </p>
                {filteredUsers.length === 0 && (
                  <AddUserDialog onUserAdded={handleUserAdded} />
                )}
              </div>
            ) : (
              <div className="rounded-xl border-2 border-slate-200 overflow-hidden bg-white/50 backdrop-blur-sm">
                <Table>
                  <TableHeader className="bg-gradient-to-r from-slate-50 to-slate-100/50">
                    <TableRow className="border-slate-200">
                      <TableHead className="font-semibold text-slate-700">User</TableHead>
                      <TableHead className="font-semibold text-slate-700">Role</TableHead>
                      <TableHead className="font-semibold text-slate-700">Contact</TableHead>
                      <TableHead className="font-semibold text-slate-700">Status</TableHead>
                      <TableHead className="font-semibold text-slate-700">Joined</TableHead>
                      <TableHead className="text-right font-semibold text-slate-700">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user, index) => {
                      const RoleIcon = getRoleIcon(user.role)
                      return (
                        <TableRow 
                          key={user.id} 
                          className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-purple-50/50 transition-all duration-300 group border-slate-100"
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          <TableCell className="py-4">
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <Avatar className="h-12 w-12 ring-2 ring-slate-200 group-hover:ring-blue-300 transition-all duration-300">
                                  <AvatarImage src={user.profileUrl} />
                                  <AvatarFallback className="bg-gradient-to-br from-blue-100 to-purple-100 text-slate-700 font-semibold">
                                    {getInitials(user.name)}
                                  </AvatarFallback>
                                </Avatar>
                                {user.isActive && (
                                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                                )}
                              </div>
                              <div className="space-y-1">
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700 transition-colors duration-300">
                                  {user.name}
                                </div>
                                <div className="text-sm text-slate-500">{user.email}</div>
                                {user.specialization && (
                                  <div className="text-xs text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded-full inline-block">
                                    {user.specialization}
                                  </div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 group-hover:from-blue-100 group-hover:to-blue-200 transition-all duration-300">
                                <RoleIcon className="h-4 w-4 text-slate-600 group-hover:text-blue-600 transition-colors duration-300" />
                              </div>
                              <Badge 
                                variant={getRoleBadgeVariant(user.role)}
                                className="font-medium"
                              >
                                {user.role}
                              </Badge>
                              {user.isVerified && user.role === 'PROVIDER' && (
                                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="space-y-2">
                              {user.phone && (
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                  <Phone className="h-4 w-4 text-slate-400" />
                                  {user.phone}
                                </div>
                              )}
                              <div className="flex items-center gap-2 text-sm text-slate-600">
                                <Mail className="h-4 w-4 text-slate-400" />
                                {user.email}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center gap-2">
                              <div className={`p-1 rounded-full ${
                                user.isActive 
                                  ? 'bg-green-100 text-green-600' 
                                  : 'bg-red-100 text-red-600'
                              }`}>
                                {user.isActive ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  <XCircle className="h-4 w-4" />
                                )}
                              </div>
                              <span className={`font-medium ${
                                user.isActive ? "text-green-700" : "text-red-700"
                              }`}>
                                {user.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                              <Calendar className="h-4 w-4 text-slate-400" />
                              {formatDate(user.createdAt)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right py-4">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-10 w-10 p-0 hover:bg-slate-100 hover:shadow-md transition-all duration-300 rounded-full"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel className="font-semibold">Actions</DropdownMenuLabel>
                                <DropdownMenuItem className="gap-2 hover:bg-blue-50">
                                  <Edit className="h-4 w-4" />
                                  Edit User
                                </DropdownMenuItem>
                                <DropdownMenuItem className="gap-2 hover:bg-green-50">
                                  <Mail className="h-4 w-4" />
                                  Send Message
                                </DropdownMenuItem>
                                <DropdownMenuItem className="gap-2 hover:bg-purple-50">
                                  <Eye className="h-4 w-4" />
                                  View Profile
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {user.isActive ? (
                                  <DropdownMenuItem 
                                    className="gap-2 text-orange-600 hover:bg-orange-50"
                                    onClick={() => handleDeactivateUser(user.id)}
                                  >
                                    <XCircle className="h-4 w-4" />
                                    Deactivate User
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem 
                                    className="gap-2 text-green-600 hover:bg-green-50"
                                    onClick={() => handleActivateUser(user.id)}
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                    Activate User
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem 
                                  className="gap-2 text-red-600 hover:bg-red-50"
                                  onClick={() => handleDeleteUser(user.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Delete User
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {/* Pagination Controls */}
            {!loading && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/50">
                <div className="text-sm text-slate-600">
                  Showing {pagination.page * pagination.size + 1} to {Math.min((pagination.page + 1) * pagination.size, pagination.totalElements)} of {pagination.totalElements} users
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => loadUsers(pagination.page - 1, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)}
                    disabled={pagination.page === 0}
                    className="gap-2"
                  >
                    <ArrowRight className="h-4 w-4 rotate-180" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      const pageNum = pagination.page < 3 ? i : pagination.page - 2 + i
                      if (pageNum >= pagination.totalPages) return null
                      return (
                        <Button
                          key={pageNum}
                          variant={pageNum === pagination.page ? "default" : "outline"}
                          size="sm"
                          onClick={() => loadUsers(pageNum, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)}
                          className="w-8 h-8 p-0"
                        >
                          {pageNum + 1}
                        </Button>
                      )
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => loadUsers(pagination.page + 1, selectedRole !== "all" ? selectedRole : undefined, searchTerm.trim() || undefined)}
                    disabled={pagination.page >= pagination.totalPages - 1}
                    className="gap-2"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}