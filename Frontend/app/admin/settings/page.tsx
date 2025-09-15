"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { 
  Bell, 
  Mail, 
  Smartphone, 
  Globe, 
  Settings, 
  Keyboard, 
  Shield, 
  AlertTriangle, 
  User, 
  Lock,
  Eye,
  EyeOff,
  Save,
  Calendar
} from "lucide-react"
import { useState } from "react"

export default function AdminSettingsPage() {
  const [saving, setSaving] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  
  // Notification preferences state based on the design
  const [notificationPreferences, setNotificationPreferences] = useState({
    emailNotifications: true,
    smsNotifications: true,
    inAppNotifications: true,
    loginAlerts: true,
    systemAlerts: true,
    userRegistrationAlerts: true,
    maintenanceNotifications: true,
    securityAlerts: true
  })
  
  const handleNotificationChange = (setting: string, value: boolean) => {
    setNotificationPreferences(prev => ({
      ...prev,
      [setting]: value
    }))
  }
  
  const handleSave = () => {
    setSaving(true)
    setTimeout(() => setSaving(false), 1000)
  }
  
  return (
    <AdminLayout title="Settings" description="Configure system and account preferences">
      <Tabs defaultValue="notifications" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-4 mb-6">
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        
        {/* Notification Settings Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-indigo-600" />
                <CardTitle>Notification Preferences</CardTitle>
              </div>
              <CardDescription>
                Manage how you receive alerts and notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              {/* Email Notifications */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  Email Notifications
                </h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive notifications about appointments and patient updates</p>
                  </div>
                  <Switch 
                    checked={notificationPreferences.emailNotifications}
                    onCheckedChange={(checked) => handleNotificationChange('emailNotifications', checked)}
                  />
                </div>
              </div>
              
              <Separator />
              
              {/* SMS Notifications */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-muted-foreground" />
                  SMS Notifications
                </h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">SMS Notifications</p>
                    <p className="text-sm text-muted-foreground">Get text message alerts for urgent matters</p>
                  </div>
                  <Switch 
                    checked={notificationPreferences.smsNotifications}
                    onCheckedChange={(checked) => handleNotificationChange('smsNotifications', checked)}
                  />
                </div>
              </div>
              
              <Separator />
              
              {/* In-App Notifications */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  In-App Notifications
                </h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">In-App Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive notifications within the application</p>
                  </div>
                  <Switch 
                    checked={notificationPreferences.inAppNotifications}
                    onCheckedChange={(checked) => handleNotificationChange('inAppNotifications', checked)}
                  />
                </div>
              </div>
              
              <Separator />
              
              {/* Admin Specific Notifications */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Admin Notification Categories</h3>
                
                <div className="grid gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Login Alerts</p>
                      <p className="text-sm text-muted-foreground">Notify about suspicious login attempts</p>
                    </div>
                    <Switch 
                      checked={notificationPreferences.loginAlerts}
                      onCheckedChange={(checked) => handleNotificationChange('loginAlerts', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">System Alerts</p>
                      <p className="text-sm text-muted-foreground">Updates about system performance and issues</p>
                    </div>
                    <Switch 
                      checked={notificationPreferences.systemAlerts}
                      onCheckedChange={(checked) => handleNotificationChange('systemAlerts', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">User Registration</p>
                      <p className="text-sm text-muted-foreground">New user registrations requiring approval</p>
                    </div>
                    <Switch 
                      checked={notificationPreferences.userRegistrationAlerts}
                      onCheckedChange={(checked) => handleNotificationChange('userRegistrationAlerts', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Maintenance Notifications</p>
                      <p className="text-sm text-muted-foreground">Scheduled system maintenance alerts</p>
                    </div>
                    <Switch 
                      checked={notificationPreferences.maintenanceNotifications}
                      onCheckedChange={(checked) => handleNotificationChange('maintenanceNotifications', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Security Alerts</p>
                      <p className="text-sm text-muted-foreground">Important security-related notifications</p>
                    </div>
                    <Switch 
                      checked={notificationPreferences.securityAlerts}
                      onCheckedChange={(checked) => handleNotificationChange('securityAlerts', checked)}
                    />
                  </div>
                </div>
              </div>
              
              <Button className="bg-indigo-600 hover:bg-indigo-700">
                <Save className="w-4 h-4 mr-2" />
                Save Notification Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* General Settings Tab */}
        <TabsContent value="general" className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <CardTitle>Account Activity</CardTitle>
              </div>
              <CardDescription>Recent account access</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Today, 10:30 AM</p>
                    <p className="text-sm text-muted-foreground">192.168.1.1 • Chrome on macOS</p>
                  </div>
                  <Badge variant="outline" className="border-green-200 text-green-700">Current</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Yesterday, 4:45 PM</p>
                    <p className="text-sm text-muted-foreground">192.168.1.1 • Chrome on macOS</p>
                  </div>
                  <Badge variant="outline" className="border-gray-200">Success</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Sep 9, 2:15 PM</p>
                    <p className="text-sm text-muted-foreground">192.168.1.1 • Chrome on macOS</p>
                  </div>
                  <Badge variant="outline" className="border-gray-200">Success</Badge>
                </div>
              </div>
              <Button variant="link" className="px-0 mt-2 h-auto">View full login history</Button>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                <CardTitle>Platform Settings</CardTitle>
              </div>
              <CardDescription>Manage your system-wide settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Label htmlFor="maintenance">Maintenance mode</Label>
                  <p className="text-sm text-muted-foreground">Put the system in maintenance mode</p>
                </div>
                <Switch id="maintenance" className="transition-transform duration-200" />
              </div>
              
              <Separator />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Label htmlFor="emailAlerts">Email alerts</Label>
                  <p className="text-sm text-muted-foreground">Send email notifications for system events</p>
                </div>
                <Switch id="emailAlerts" defaultChecked className="transition-transform duration-200" />
              </div>
              
              <Separator />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Label htmlFor="analytics">Analytics</Label>
                  <p className="text-sm text-muted-foreground">Collect anonymous usage data</p>
                </div>
                <Switch id="analytics" defaultChecked className="transition-transform duration-200" />
              </div>
              
              <Separator />
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="language">System Language</Label>
                  <Select defaultValue="en">
                    <SelectTrigger id="language">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="bn">Bengali</SelectItem>
                      <SelectItem value="hi">Hindi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="timeZone">System Timezone</Label>
                  <Select defaultValue="asia_dhaka">
                    <SelectTrigger id="timeZone">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asia_dhaka">Asia/Dhaka (GMT+6)</SelectItem>
                      <SelectItem value="asia_kolkata">Asia/Kolkata (GMT+5:30)</SelectItem>
                      <SelectItem value="utc">UTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <Button className="bg-indigo-600 hover:bg-indigo-700">
                <Save className="w-4 h-4 mr-2" />
                Save General Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Appearance Tab */}
        <TabsContent value="appearance" className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Keyboard className="w-5 h-5 text-indigo-600" />
                <CardTitle>Appearance Settings</CardTitle>
              </div>
              <CardDescription>Customize the admin interface appearance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Theme</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="border-2 border-muted hover:border-indigo-500 rounded-md p-4 cursor-pointer transition-all data-[state=active]:border-indigo-500">
                    <div className="h-16 w-full rounded-md border bg-white mb-2"></div>
                    <p className="text-center text-sm">Light</p>
                  </div>
                  <div className="border-2 border-muted hover:border-indigo-500 rounded-md p-4 cursor-pointer transition-all data-[state=active]:border-indigo-500">
                    <div className="h-16 w-full rounded-md bg-gray-900 mb-2"></div>
                    <p className="text-center text-sm">Dark</p>
                  </div>
                  <div className="border-2 border-indigo-500 rounded-md p-4 cursor-pointer transition-all data-[state=active]:border-indigo-500">
                    <div className="h-16 w-full rounded-md bg-gradient-to-br from-indigo-500 to-purple-500 mb-2"></div>
                    <p className="text-center text-sm">Indigo</p>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Admin Dashboard Layout</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="border-2 border-indigo-500 rounded-md p-4 cursor-pointer transition-all">
                    <div className="h-24 w-full flex mb-2">
                      <div className="w-1/4 h-full bg-gray-100"></div>
                      <div className="w-3/4 h-full bg-white border-l"></div>
                    </div>
                    <p className="text-center text-sm">Sidebar Layout</p>
                  </div>
                  <div className="border-2 border-muted hover:border-indigo-500 rounded-md p-4 cursor-pointer transition-all">
                    <div className="h-24 w-full flex flex-col mb-2">
                      <div className="h-1/4 w-full bg-gray-100"></div>
                      <div className="h-3/4 w-full bg-white border-t"></div>
                    </div>
                    <p className="text-center text-sm">Top Navigation</p>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Data Display Density</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="border-2 border-muted hover:border-indigo-500 rounded-md p-4 cursor-pointer transition-all">
                    <div className="space-y-1 mb-2">
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                    </div>
                    <p className="text-center text-sm">Compact</p>
                  </div>
                  <div className="border-2 border-indigo-500 rounded-md p-4 cursor-pointer transition-all">
                    <div className="space-y-2 mb-2">
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                    </div>
                    <p className="text-center text-sm">Default</p>
                  </div>
                  <div className="border-2 border-muted hover:border-indigo-500 rounded-md p-4 cursor-pointer transition-all">
                    <div className="space-y-3 mb-2">
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                      <div className="h-2 w-full bg-gray-200 rounded-full"></div>
                    </div>
                    <p className="text-center text-sm">Comfortable</p>
                  </div>
                </div>
              </div>
              
              <Button className="bg-indigo-600 hover:bg-indigo-700">
                <Save className="w-4 h-4 mr-2" />
                Save Appearance Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Security Settings Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-indigo-600" />
                <CardTitle>Security Settings</CardTitle>
              </div>
              <CardDescription>Manage system security preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Label htmlFor="2fa">Two-factor authentication</Label>
                  <p className="text-sm text-muted-foreground">Require 2FA for all admin users</p>
                </div>
                <Switch id="2fa" defaultChecked className="transition-transform duration-200" />
              </div>
              
              <Separator />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Label htmlFor="session">Session timeout (minutes)</Label>
                  <p className="text-sm text-muted-foreground">Auto logout after inactivity</p>
                </div>
                <Input id="session" type="number" defaultValue="30" className="w-24" />
              </div>
              
              <Separator />
              
              <div>
                <h3 className="font-semibold mb-4">Password Policy</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center justify-between border p-3 rounded-md">
                    <div>
                      <p className="font-medium">Minimum Length</p>
                      <p className="text-sm text-muted-foreground">Password character minimum</p>
                    </div>
                    <Input type="number" defaultValue="12" className="w-20" />
                  </div>
                  
                  <div className="flex items-center justify-between border p-3 rounded-md">
                    <div>
                      <p className="font-medium">Special Characters</p>
                      <p className="text-sm text-muted-foreground">Require special characters</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between border p-3 rounded-md">
                    <div>
                      <p className="font-medium">Password Expiry</p>
                      <p className="text-sm text-muted-foreground">Days until password expires</p>
                    </div>
                    <Input type="number" defaultValue="90" className="w-20" />
                  </div>
                  
                  <div className="flex items-center justify-between border p-3 rounded-md">
                    <div>
                      <p className="font-medium">Login Attempts</p>
                      <p className="text-sm text-muted-foreground">Failed attempts before lockout</p>
                    </div>
                    <Input type="number" defaultValue="5" className="w-20" />
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="font-semibold mb-4">Change Admin Password</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showCurrentPassword ? "text" : "password"}
                        placeholder="Enter current password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Enter new password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input id="confirmPassword" type="password" placeholder="Confirm new password" />
                  </div>
                  <Button className="bg-indigo-600 hover:bg-indigo-700">Update Password</Button>
                </div>
              </div>
              
              <Separator />
              
              <Alert variant="warning" className="bg-amber-50 border-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  As an admin, your security settings impact the entire system. Always use strong passwords and enable 2FA.
                </AlertDescription>
              </Alert>
              
              <Button className="bg-indigo-600 hover:bg-indigo-700">
                <Save className="w-4 h-4 mr-2" />
                Save Security Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  )
}