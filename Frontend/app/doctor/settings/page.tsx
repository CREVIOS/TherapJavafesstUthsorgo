"use client"

import { DoctorLayout } from "@/components/layout/doctor-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { 
  AlertCircle, 
  Smartphone, 
  Globe, 
  LockKeyhole, 
  EyeOff, 
  BellRing, 
  CalendarClock,
  Mail,
  User,
  Settings,
  Shield
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
import { useState } from "react"

export default function DoctorSettingsPage() {
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: true,
    inAppNotifications: true,
    appointmentReminders: true,
    scheduleUpdates: true,
    systemAnnouncements: true
  })
  
  const handleNotificationChange = (setting: string, value: boolean) => {
    setNotificationSettings(prev => ({
      ...prev,
      [setting]: value
    }))
  }

  return (
    <DoctorLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account preferences and settings</p>
        </div>

        <Tabs defaultValue="notifications" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>
          
          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <BellRing className="h-5 w-5 text-blue-600" />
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
                      checked={notificationSettings.emailNotifications}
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
                      checked={notificationSettings.smsNotifications}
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
                      checked={notificationSettings.inAppNotifications}
                      onCheckedChange={(checked) => handleNotificationChange('inAppNotifications', checked)}
                    />
                  </div>
                </div>
                
                <Separator />
                
                {/* Notification Types */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Notification Types</h3>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <CalendarClock className="h-5 w-5 text-muted-foreground" />
                      <div className="flex-1 space-y-1">
                        <p className="font-medium">Appointment Reminders</p>
                        <p className="text-sm text-muted-foreground">Get notified about upcoming appointments</p>
                      </div>
                    </div>
                    <Switch 
                      checked={notificationSettings.appointmentReminders}
                      onCheckedChange={(checked) => handleNotificationChange('appointmentReminders', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <CalendarClock className="h-5 w-5 text-muted-foreground" />
                      <div className="flex-1 space-y-1">
                        <p className="font-medium">Schedule Updates</p>
                        <p className="text-sm text-muted-foreground">Receive alerts when your schedule changes</p>
                      </div>
                    </div>
                    <Switch 
                      checked={notificationSettings.scheduleUpdates}
                      onCheckedChange={(checked) => handleNotificationChange('scheduleUpdates', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <AlertCircle className="h-5 w-5 text-muted-foreground" />
                      <div className="flex-1 space-y-1">
                        <p className="font-medium">System Announcements</p>
                        <p className="text-sm text-muted-foreground">Important updates about the Uthsorgo platform</p>
                      </div>
                    </div>
                    <Switch 
                      checked={notificationSettings.systemAnnouncements}
                      onCheckedChange={(checked) => handleNotificationChange('systemAnnouncements', checked)}
                    />
                  </div>
                </div>
                
                <div className="pt-4">
                  <Button className="bg-blue-600 hover:bg-blue-700">Save Notification Settings</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Account Settings Tab */}
          <TabsContent value="account" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <CardTitle>Account Status</CardTitle>
                </div>
                <CardDescription>View your verification status and account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Verification Status</span>
                  <Badge variant="default" className="bg-green-500">Verified</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Account Type</span>
                  <span className="text-sm">Healthcare Provider</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Member Since</span>
                  <span className="text-sm">Jan 2023</span>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-5 w-5 text-blue-600" />
                  <CardTitle>Account Activity</CardTitle>
                </div>
                <CardDescription>Recent logins and activities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Today, 10:30 AM</p>
                      <p className="text-sm text-muted-foreground">Login from Chrome on macOS</p>
                    </div>
                    <Badge variant="outline" className="border-green-200 text-green-700">Current</Badge>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Yesterday, 4:45 PM</p>
                      <p className="text-sm text-muted-foreground">Login from Chrome on macOS</p>
                    </div>
                    <Badge variant="outline" className="border-gray-200">Success</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" />
                  <CardTitle>Account Information</CardTitle>
                </div>
                <CardDescription>
                  Update your account details and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" defaultValue="Dr. John Smith" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" defaultValue="john.smith@uthsorgo.com" readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select defaultValue="english">
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="english">English</SelectItem>
                        <SelectItem value="spanish">Spanish</SelectItem>
                        <SelectItem value="bengali">Bengali</SelectItem>
                        <SelectItem value="hindi">Hindi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Time Zone</Label>
                    <Select defaultValue="asia_dhaka">
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="asia_dhaka">Asia/Dhaka (GMT+6)</SelectItem>
                        <SelectItem value="asia_kolkata">Asia/Kolkata (GMT+5:30)</SelectItem>
                        <SelectItem value="utc">UTC (GMT+0)</SelectItem>
                        <SelectItem value="america_new_york">America/New York (GMT-5)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Separator className="my-4" />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Preferences
                  </h3>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Appointment Reminders</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive reminders about upcoming appointments
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Analytics Collection</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow system to collect usage data to improve services
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
                
                <div className="pt-4">
                  <Button className="bg-blue-600 hover:bg-blue-700">Save Account Settings</Button>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-5 w-5 text-blue-600" />
                  <CardTitle>Calendar Integration</CardTitle>
                </div>
                <CardDescription>
                  Connect your calendar to sync appointments
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup defaultValue="google" className="space-y-3">
                  <div className="flex items-center space-x-2 rounded-md border p-3">
                    <RadioGroupItem value="google" id="google" />
                    <Label htmlFor="google" className="flex flex-1 items-center gap-2 font-normal">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg" className="h-5 w-5" />
                      <div className="flex-1">
                        <p>Google Calendar</p>
                        <p className="text-sm text-muted-foreground">Connected</p>
                      </div>
                      <Badge variant="outline" className="ml-auto">Connected</Badge>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-md border p-3">
                    <RadioGroupItem value="apple" id="apple" />
                    <Label htmlFor="apple" className="flex flex-1 items-center gap-2 font-normal">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/ICloud_logo.svg" className="h-5 w-5" />
                      <div className="flex-1">
                        <p>Apple Calendar</p>
                        <p className="text-sm text-muted-foreground">Connect your Apple calendar</p>
                      </div>
                      <Button size="sm" variant="outline">Connect</Button>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-md border p-3">
                    <RadioGroupItem value="outlook" id="outlook" />
                    <Label htmlFor="outlook" className="flex flex-1 items-center gap-2 font-normal">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/d/df/Microsoft_Office_Outlook_%282018%E2%80%93present%29.svg" className="h-5 w-5" />
                      <div className="flex-1">
                        <p>Microsoft Outlook</p>
                        <p className="text-sm text-muted-foreground">Connect your Outlook calendar</p>
                      </div>
                      <Button size="sm" variant="outline">Connect</Button>
                    </Label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Appearance Tab */}
          <TabsContent value="appearance" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-blue-600" />
                  <CardTitle>Appearance Settings</CardTitle>
                </div>
                <CardDescription>
                  Customize the look and feel of your interface
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Theme</h3>
                  <RadioGroup defaultValue="light" className="grid grid-cols-3 gap-4">
                    <div>
                      <RadioGroupItem
                        value="light"
                        id="light"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="light"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-white p-4 hover:bg-gray-100 hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                      >
                        <div className="h-16 w-16 rounded-md border border-gray-200 bg-[#FFFFFF]" />
                        <span className="mt-2">Light</span>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem
                        value="dark"
                        id="dark"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="dark"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-white p-4 hover:bg-gray-100 hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                      >
                        <div className="h-16 w-16 rounded-md bg-gray-950" />
                        <span className="mt-2">Dark</span>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem
                        value="system"
                        id="system"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="system"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-white p-4 hover:bg-gray-100 hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                      >
                        <div className="h-16 w-16 rounded-md bg-[conic-gradient(at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-purple-900 to-slate-900" />
                        <span className="mt-2">System</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Text Size</h3>
                  <RadioGroup defaultValue="medium" className="grid grid-cols-3 gap-4">
                    <div>
                      <RadioGroupItem
                        value="small"
                        id="small"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="small"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-white p-4 hover:bg-gray-100 hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                      >
                        <span className="text-xs">Aa</span>
                        <span className="mt-2">Small</span>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem
                        value="medium"
                        id="medium"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="medium"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-white p-4 hover:bg-gray-100 hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                      >
                        <span className="text-base">Aa</span>
                        <span className="mt-2">Medium</span>
                      </Label>
                    </div>
                    <div>
                      <RadioGroupItem
                        value="large"
                        id="large"
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor="large"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-white p-4 hover:bg-gray-100 hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                      >
                        <span className="text-lg">Aa</span>
                        <span className="mt-2">Large</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
                
                <div className="pt-4">
                  <Button className="bg-blue-600 hover:bg-blue-700">Save Appearance Settings</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <CardTitle>Password</CardTitle>
                </div>
                <CardDescription>
                  Update your password to keep your account secure
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input id="currentPassword" type="password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input id="newPassword" type="password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input id="confirmPassword" type="password" />
                </div>
                <Button className="bg-blue-600 hover:bg-blue-700">Update Password</Button>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <LockKeyhole className="h-5 w-5 text-blue-600" />
                  <CardTitle>Two-Factor Authentication</CardTitle>
                </div>
                <CardDescription>
                  Add an extra layer of security to your account
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <LockKeyhole className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1 space-y-1">
                    <p className="font-medium">Two-Factor Authentication</p>
                    <p className="text-sm text-muted-foreground">
                      Add an extra layer of security to your account by requiring an authentication code
                    </p>
                  </div>
                  <Button variant="outline">Enable</Button>
                </div>
                
                <Alert variant="warning" className="bg-amber-50 text-amber-900 border-amber-200">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Two-factor authentication is strongly recommended for all healthcare professionals to ensure patient data security.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <EyeOff className="h-5 w-5 text-blue-600" />
                  <CardTitle>Privacy Settings</CardTitle>
                </div>
                <CardDescription>
                  Manage how your information is displayed to others
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <EyeOff className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1 space-y-1">
                    <p className="font-medium">Profile Privacy</p>
                    <p className="text-sm text-muted-foreground">Control who can view your full profile information</p>
                  </div>
                  <Select defaultValue="staff">
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staff">Staff Only</SelectItem>
                      <SelectItem value="patients">Patients & Staff</SelectItem>
                      <SelectItem value="public">Public</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="pt-4">
                  <Button className="bg-blue-600 hover:bg-blue-700">Save Privacy Settings</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DoctorLayout>
  )
}