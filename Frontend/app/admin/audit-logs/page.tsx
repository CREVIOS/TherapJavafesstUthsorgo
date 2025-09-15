"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useState } from "react"
import { format, parseISO, subDays } from "date-fns"
import { 
  Search, 
  Filter, 
  Download, 
  AlertTriangle, 
  Info, 
  ShieldAlert, 
  FileText, 
  UserCog,
  UserPlus,
  LogIn,
  LogOut,
  Lock,
  Settings,
  Trash,
  Edit,
  Eye,
  Calendar,
  MoreHorizontal
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Sample audit log data with more details
const sampleLogs = [
  { 
    id: 1, 
    user: "Robert Brown", 
    email: "admin@uthsorgo.com", 
    action: "User Login", 
    description: "Successful login from recognized device",
    category: "auth",
    severity: "info",
    timestamp: "2025-09-11T09:30:45", 
    ip: "192.168.1.1",
    userAgent: "Chrome/120.0.0.0 (Windows NT 10.0)"
  },
  { 
    id: 2, 
    user: "Dr. Jane Smith", 
    email: "jane.smith@uthsorgo.com", 
    action: "Patient Record Access", 
    description: "Accessed medical records for patient #12345",
    category: "data",
    severity: "info",
    timestamp: "2025-09-11T10:15:22", 
    ip: "192.168.1.2",
    userAgent: "Safari/615.1 (Macintosh; Intel Mac OS X 10_15_7)"
  },
  { 
    id: 3, 
    user: "Sarah Williams", 
    email: "sarah.williams@uthsorgo.com", 
    action: "Medication Updated", 
    description: "Updated medication dosage for patient #54321",
    category: "data",
    severity: "info",
    timestamp: "2025-09-11T11:05:17", 
    ip: "192.168.1.3",
    userAgent: "Firefox/120.0 (Windows NT 10.0)"
  },
  { 
    id: 4, 
    user: "System", 
    email: "system@uthsorgo.com", 
    action: "Backup Completed", 
    description: "Daily database backup completed successfully",
    category: "system",
    severity: "info",
    timestamp: "2025-09-11T02:00:03", 
    ip: "127.0.0.1",
    userAgent: "BackupService/1.0"
  },
  { 
    id: 5, 
    user: "Robert Brown", 
    email: "admin@uthsorgo.com", 
    action: "User Created", 
    description: "Created new user account for Dr. Michael Johnson",
    category: "admin",
    severity: "info",
    timestamp: "2025-09-10T14:22:31", 
    ip: "192.168.1.1",
    userAgent: "Chrome/120.0.0.0 (Windows NT 10.0)"
  },
  { 
    id: 6, 
    user: "System", 
    email: "system@uthsorgo.com", 
    action: "Failed Login Attempt", 
    description: "Multiple failed login attempts for user james.wilson@uthsorgo.com",
    category: "auth",
    severity: "warning",
    timestamp: "2025-09-10T08:45:12", 
    ip: "203.0.113.42",
    userAgent: "Chrome/120.0.0.0 (Linux)"
  },
  { 
    id: 7, 
    user: "Robert Brown", 
    email: "admin@uthsorgo.com", 
    action: "Permission Changed", 
    description: "Modified access permissions for role 'Nurse'",
    category: "admin",
    severity: "warning",
    timestamp: "2025-09-09T16:33:27", 
    ip: "192.168.1.1",
    userAgent: "Chrome/120.0.0.0 (Windows NT 10.0)"
  },
  { 
    id: 8, 
    user: "System", 
    email: "system@uthsorgo.com", 
    action: "System Error", 
    description: "Database connection timeout during report generation",
    category: "system",
    severity: "error",
    timestamp: "2025-09-09T10:12:05", 
    ip: "127.0.0.1",
    userAgent: "ReportService/1.0"
  },
];

// Get icon based on log category
const getCategoryIcon = (category: string) => {
  switch(category) {
    case "auth": return <LogIn className="h-4 w-4" />;
    case "data": return <FileText className="h-4 w-4" />;
    case "admin": return <UserCog className="h-4 w-4" />;
    case "system": return <Settings className="h-4 w-4" />;
    default: return <Info className="h-4 w-4" />;
  }
};

// Get badge variant based on severity
const getSeverityBadge = (severity: string) => {
  switch(severity) {
    case "error": return <Badge variant="destructive">Error</Badge>;
    case "warning": return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">Warning</Badge>;
    case "info": 
    default: return <Badge variant="secondary">Info</Badge>;
  }
};

// Get action icon based on action type
const getActionIcon = (action: string) => {
  if (action.includes("Login")) return <LogIn className="h-4 w-4" />;
  if (action.includes("Logout")) return <LogOut className="h-4 w-4" />;
  if (action.includes("Created") || action.includes("Added")) return <UserPlus className="h-4 w-4" />;
  if (action.includes("Access") || action.includes("View")) return <Eye className="h-4 w-4" />;
  if (action.includes("Updated") || action.includes("Modified") || action.includes("Changed")) return <Edit className="h-4 w-4" />;
  if (action.includes("Deleted") || action.includes("Removed")) return <Trash className="h-4 w-4" />;
  if (action.includes("Permission") || action.includes("Security")) return <Lock className="h-4 w-4" />;
  if (action.includes("Backup")) return <ShieldAlert className="h-4 w-4" />;
  if (action.includes("Error")) return <AlertTriangle className="h-4 w-4" />;
  if (action.includes("Schedule")) return <Calendar className="h-4 w-4" />;
  return <Info className="h-4 w-4" />;
};

// Get user initials for avatar
const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

export default function AdminAuditLogsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [severityFilter, setSeverityFilter] = useState("all")
  const [selectedLogs, setSelectedLogs] = useState<number[]>([])
  const [timeRange, setTimeRange] = useState("all")
  
  // Filter logs based on search term, category, severity and time range
  const filteredLogs = sampleLogs.filter(log => {
    // Search filter
    const matchesSearch = 
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) || 
      log.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Category filter
    const matchesCategory = categoryFilter === "all" || log.category === categoryFilter;
    
    // Severity filter
    const matchesSeverity = severityFilter === "all" || log.severity === severityFilter;
    
    // Time range filter
    let matchesTimeRange = true;
    const logDate = parseISO(log.timestamp);
    
    if (timeRange === "today") {
      matchesTimeRange = logDate >= subDays(new Date(), 1);
    } else if (timeRange === "week") {
      matchesTimeRange = logDate >= subDays(new Date(), 7);
    } else if (timeRange === "month") {
      matchesTimeRange = logDate >= subDays(new Date(), 30);
    }
    
    return matchesSearch && matchesCategory && matchesSeverity && matchesTimeRange;
  });
  
  // Handle select all checkbox
  const handleSelectAll = () => {
    if (selectedLogs.length === filteredLogs.length) {
      setSelectedLogs([]);
    } else {
      setSelectedLogs(filteredLogs.map(log => log.id));
    }
  };
  
  // Handle individual log selection
  const handleSelectLog = (id: number) => {
    if (selectedLogs.includes(id)) {
      setSelectedLogs(selectedLogs.filter(logId => logId !== id));
    } else {
      setSelectedLogs([...selectedLogs, id]);
    }
  };

  return (
    <AdminLayout 
      title="Audit Logs" 
      description="Monitor system activity and security events"
    >
      <div className="space-y-6">
        <Tabs defaultValue="all" className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <TabsList className="grid w-full sm:w-auto grid-cols-4">
              <TabsTrigger value="all" className="text-xs sm:text-sm">All Logs</TabsTrigger>
              <TabsTrigger value="security" className="text-xs sm:text-sm">Security</TabsTrigger>
              <TabsTrigger value="user" className="text-xs sm:text-sm">User Activity</TabsTrigger>
              <TabsTrigger value="system" className="text-xs sm:text-sm">System</TabsTrigger>
            </TabsList>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="h-8">
                <Filter className="h-3.5 w-3.5 mr-1" />
                Advanced Filters
              </Button>
              <Button variant="outline" size="sm" className="h-8">
                <Download className="h-3.5 w-3.5 mr-1" />
                Export
              </Button>
            </div>
          </div>
          
          <Card className="shadow-sm transition-all hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle>System Activity Logs</CardTitle>
                  <CardDescription>
                    Comprehensive audit trail of system events and user actions
                  </CardDescription>
                </div>
                
                <Select value={timeRange} onValueChange={setTimeRange}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Time range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Last 24 Hours</SelectItem>
                    <SelectItem value="week">Last 7 Days</SelectItem>
                    <SelectItem value="month">Last 30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-b">
                <div className="relative w-full sm:max-w-sm">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input 
                    placeholder="Search logs..." 
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-[130px]">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="auth">Authentication</SelectItem>
                      <SelectItem value="data">Data Access</SelectItem>
                      <SelectItem value="admin">Administrative</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={severityFilter} onValueChange={setSeverityFilter}>
                    <SelectTrigger className="w-[130px]">
                      <SelectValue placeholder="Severity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Severities</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40px]">
                        <Checkbox 
                          checked={selectedLogs.length === filteredLogs.length && filteredLogs.length > 0}
                          onCheckedChange={handleSelectAll}
                          aria-label="Select all logs"
                        />
                      </TableHead>
                      <TableHead className="w-[80px]">ID</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead className="hidden md:table-cell">Description</TableHead>
                      <TableHead className="hidden sm:table-cell">Timestamp</TableHead>
                      <TableHead className="hidden lg:table-cell">IP Address</TableHead>
                      <TableHead className="w-[70px]">Severity</TableHead>
                      <TableHead className="w-[70px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.length > 0 ? (
                      filteredLogs.map((log) => (
                        <TableRow key={log.id} className="group">
                          <TableCell>
                            <Checkbox 
                              checked={selectedLogs.includes(log.id)}
                              onCheckedChange={() => handleSelectLog(log.id)}
                              aria-label={`Select log ${log.id}`}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{log.id}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-xs bg-blue-100 text-blue-800">
                                  {getInitials(log.user)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium text-sm">{log.user}</div>
                                <div className="text-xs text-muted-foreground">{log.email}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="bg-gray-100 p-1 rounded-full">
                                {getActionIcon(log.action)}
                              </div>
                              <span>{log.action}</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-[300px] truncate">
                            {log.description}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-sm">
                            {format(parseISO(log.timestamp), 'MMM d, h:mm a')}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                            {log.ip}
                          </TableCell>
                          <TableCell>
                            {getSeverityBadge(log.severity)}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Open menu</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem>View Details</DropdownMenuItem>
                                <DropdownMenuItem>Export Log Entry</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-red-600">Delete Log</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-10">
                          <div className="flex flex-col items-center justify-center text-muted-foreground">
                            <div className="rounded-full bg-gray-100 p-3 mb-3">
                              <FileText className="h-6 w-6 text-gray-400" />
                            </div>
                            <h3 className="font-medium">No logs found</h3>
                            <p className="text-sm mt-1">Try adjusting your search or filters</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
            
            <CardFooter className="flex items-center justify-between border-t p-4">
              <div className="text-sm text-muted-foreground">
                Showing <span className="font-medium">{filteredLogs.length}</span> of{" "}
                <span className="font-medium">{sampleLogs.length}</span> logs
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled>
                  Next
                </Button>
        </div>
            </CardFooter>
          </Card>
        </Tabs>
      </div>
    </AdminLayout>
  )
}


