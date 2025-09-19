"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { motion } from "framer-motion"

function isRecord(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null
}

interface PatientMonitoringTabProps {
  monitoringSchedule: any
}

export function PatientMonitoringTab({ monitoringSchedule }: PatientMonitoringTabProps) {
  const [selectedParameter, setSelectedParameter] = useState<any>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleParameterClick = (parameter: any) => {
    setSelectedParameter(parameter)
    setIsDialogOpen(true)
  }

  if (!isRecord(monitoringSchedule) || !Array.isArray(monitoringSchedule.parameters)) {
    return (
      <div className="text-center py-12">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
        </div>
        <p className="text-sm text-gray-500">No monitoring schedule available.</p>
      </div>
    )
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-emerald-100 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 shadow-lg hover:shadow-xl transition-all duration-300">
        <CardHeader className="py-6 bg-gradient-to-r from-emerald-100/30 to-teal-100/30">
          <CardTitle className="text-xl flex items-center gap-3">
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent">
              Health Monitoring Schedule
            </span>
            <Badge variant="outline" className="ml-auto bg-emerald-100 text-emerald-700 border-emerald-200">
              {monitoringSchedule.parameters.length} Metrics
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ScrollArea className="max-h-[400px] w-full pr-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {monitoringSchedule.parameters.map((p: any, i: number) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                whileHover={{ scale: 1.05, y: -2 }}
                className="group cursor-pointer p-2"
                onClick={() => handleParameterClick(p)}
              >
                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-200 shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-emerald-300 group-hover:bg-gradient-to-br group-hover:from-emerald-100 group-hover:to-emerald-200/50">
                  <div className="text-center">
                    <div className="text-sm font-medium text-gray-800 mb-1">{p.metric_name || "—"}</div>
                    <div className="text-xs text-gray-600 mb-2">{p.unit || "—"}</div>
                    <Badge variant="outline" className="text-xs bg-emerald-100 text-emerald-700 border-emerald-200">
                      {p.frequency || "—"}
                    </Badge>
                  </div>
                </div>
              </motion.div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Parameter Details Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-3">
              <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
              {selectedParameter?.metric_name || "Parameter Details"}
            </DialogTitle>
          </DialogHeader>
          {selectedParameter && (
            <div className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-600">Unit</div>
                  <div className="text-lg font-semibold">{selectedParameter.unit || "—"}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-600">Frequency</div>
                  <div className="text-lg font-semibold">{selectedParameter.frequency || "—"}</div>
                </div>
                <div className="space-y-2 col-span-2">
                  <div className="text-sm font-medium text-gray-600">Timing</div>
                  <div className="text-lg font-semibold">{selectedParameter.timing || "—"}</div>
                </div>
              </div>

              {/* Instructions */}
              {selectedParameter.instructions && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-600">Instructions</div>
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                    <p className="text-sm text-gray-700 leading-relaxed">{selectedParameter.instructions}</p>
                  </div>
                </div>
              )}

              {/* Target Range */}
              {Array.isArray(selectedParameter.target_range) && selectedParameter.target_range.length > 0 && (
                <div className="space-y-3">
                  <div className="text-sm font-medium text-gray-600">Target Range</div>
                  <div className="space-y-2">
                    {selectedParameter.target_range.map((t: any, ti: number) => (
                      <div key={ti} className="p-3 rounded-lg bg-green-50 border border-green-100">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-800 capitalize">{t.component || "—"}</span>
                          <div className="text-right">
                            <div className="text-lg font-bold text-green-600">
                              {t.min != null ? `${t.min}` : ""}
                              {t.min != null && t.max != null ? " - " : ""}
                              {t.max != null ? `${t.max}` : ""}
                              {t.min == null && t.max == null ? "—" : ""}
                            </div>
                            <div className="text-xs text-gray-500">{selectedParameter.unit || ""}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Critical Thresholds */}
              {isRecord(selectedParameter.critical_range) && Array.isArray(selectedParameter.critical_range.thresholds) && selectedParameter.critical_range.thresholds.length > 0 && (
                <div className="space-y-3">
                  <div className="text-sm font-medium text-gray-600">Critical Thresholds</div>
                  <div className="space-y-2">
                    {selectedParameter.critical_range.thresholds.map((t: any, ti: number) => (
                      <div key={ti} className="p-3 rounded-lg bg-red-50 border border-red-100">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-800 capitalize">{t.component || "—"}</span>
                          <div className="text-right">
                            <div className="text-lg font-bold text-red-600">
                              {t.min != null ? `≥ ${t.min}` : ""}
                              {t.min != null && t.max != null ? " or " : ""}
                              {t.max != null ? `≤ ${t.max}` : ""}
                              {t.min == null && t.max == null ? "—" : ""}
                            </div>
                            <div className="text-xs text-gray-500">{selectedParameter.unit || ""}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {selectedParameter.critical_range.action && (
                    <div className="p-4 rounded-lg bg-amber-50 border border-amber-100">
                      <div className="text-sm font-semibold text-gray-800 mb-1">Emergency Action Required</div>
                      <div className="text-sm text-gray-700 leading-relaxed">{selectedParameter.critical_range.action}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
