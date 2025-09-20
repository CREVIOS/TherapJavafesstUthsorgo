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
          <TabsList className="grid w-full sm:w-auto grid-cols-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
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
      </Tabs>
    </div>
  )
}
