"use client"

import { ReportStats } from "./report-stats"
import { ReportCharts } from "./report-charts"
import { ReportFilters } from "./report-filters"
import { ReportExport } from "./report-export"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"
import { useState } from "react"

export function ReportsManagement() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs defaultValue="overview" className="w-full sm:w-auto">
          <TabsList className="grid w-full sm:w-auto grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="patients">Patients</TabsTrigger>
            <TabsTrigger value="financials">Financials</TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh} 
            disabled={isRefreshing}
            className="h-9 px-3"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
          </Button>
          <ReportExport />
        </div>
      </div>

      {/* Main content */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsContent value="overview" className="mt-0 space-y-6">
          {/* Filters */}
          <ReportFilters />

          {/* Stats Overview */}
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
            <ReportStats />
          </div>

          {/* Charts and Analytics */}
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <ReportCharts />
          </div>
        </TabsContent>
        
        <TabsContent value="patients" className="mt-0">
          <Card className="p-6">
            <div className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-blue-100 p-3 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-blue-600">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium">Patient Analytics</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm mt-2">
                Detailed patient analytics and demographic reports will be available in the next update.
              </p>
              <Button className="mt-4">Coming Soon</Button>
            </div>
          </Card>
        </TabsContent>
        
        <TabsContent value="financials" className="mt-0">
          <Card className="p-6">
            <div className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-green-100 p-3 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-green-600">
                  <line x1="12" y1="1" x2="12" y2="23"></line>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium">Financial Reports</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm mt-2">
                Financial analytics, billing summaries, and revenue reports will be available in the next update.
              </p>
              <Button className="mt-4">Coming Soon</Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
