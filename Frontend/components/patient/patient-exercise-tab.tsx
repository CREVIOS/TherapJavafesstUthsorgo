"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { motion } from "framer-motion"

function isRecord(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null
}

interface PatientExerciseTabProps {
  exercisePlan: any
}

export function PatientExerciseTab({ exercisePlan }: PatientExerciseTabProps) {
  if (!isRecord(exercisePlan)) {
    return (
      <div className="text-center py-12">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
        </div>
        <p className="text-sm text-gray-500">No exercise plan available.</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Exercise Goals Section - Enhanced */}
      {(Array.isArray(exercisePlan.plan_goals) && exercisePlan.plan_goals.length > 0) || 
       (Array.isArray(exercisePlan.goals) && exercisePlan.goals.length > 0) ? (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="border-purple-100 bg-gradient-to-r from-purple-50/50 to-violet-50/50 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="py-6 bg-gradient-to-r from-purple-100/30 to-violet-100/30">
              <CardTitle className="text-xl flex items-center gap-3">
                <div className="w-3 h-3 bg-purple-500 rounded-full animate-pulse"></div>
                <span className="bg-gradient-to-r from-purple-700 to-violet-700 bg-clip-text text-transparent">
                  Exercise Goals & Targets
                </span>
                <Badge variant="outline" className="ml-auto bg-purple-100 text-purple-700 border-purple-200">
                  {(exercisePlan.plan_goals?.length || 0) + (exercisePlan.goals?.length || 0)} Goals
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ScrollArea className="h-[400px] w-full pr-4">
                <div className="space-y-6">
                  {/* Plan Goals */}
                  {Array.isArray(exercisePlan.plan_goals) && exercisePlan.plan_goals.length > 0 && (
                    <div className="mb-6">
                      <div className="text-base font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        Primary Exercise Goals
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {exercisePlan.plan_goals.map((g: string, i: number) => (
                          <motion.div 
                            key={i} 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                            whileHover={{ scale: 1.05, y: -2 }}
                            className="group p-2"
                          >
                            <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-purple-100/50 border border-purple-200 shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-purple-300">
                              <div className="flex items-start gap-3">
                                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0 group-hover:bg-purple-600 transition-colors"></div>
                                <span className="text-sm font-medium text-gray-800 leading-relaxed">{g}</span>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Goals */}
                  {Array.isArray(exercisePlan.goals) && exercisePlan.goals.length > 0 && (
                    <div>
                      <div className="text-base font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                        Specific Targets
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {exercisePlan.goals.map((g: string, i: number) => (
                          <motion.div 
                            key={`goals-${i}`} 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                            whileHover={{ scale: 1.05, y: -2 }}
                            className="group p-2"
                          >
                            <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/50 border border-indigo-200 shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-indigo-300">
                              <div className="flex items-start gap-3">
                                <div className="w-2 h-2 bg-indigo-500 rounded-full mt-2 flex-shrink-0 group-hover:bg-indigo-600 transition-colors"></div>
                                <span className="text-sm font-medium text-gray-800 leading-relaxed">{g}</span>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      ) : null}

      {/* Guidelines and Schedule Section - Enhanced */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="space-y-6"
      >
        {/* Guidelines Card - Enhanced */}
        <Card className="border-amber-100 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="py-6 bg-gradient-to-r from-amber-50 to-yellow-50 group-hover:from-amber-100 group-hover:to-yellow-100 transition-all duration-300">
            <CardTitle className="text-lg flex items-center gap-3">
              <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
              <span className="bg-gradient-to-r from-amber-700 to-yellow-700 bg-clip-text text-transparent">
                Exercise Guidelines
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ScrollArea className="h-[400px] w-full pr-4">
              <div className="space-y-6">
                {/* Warm Up */}
                <div>
                  <div className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    Warm Up
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-r from-green-50/50 to-emerald-50/50 border border-green-100 text-sm text-gray-700 leading-relaxed">
                    {exercisePlan.general_guidelines?.warm_up || "No warm-up specified"}
                  </div>
                </div>
                
                {/* Cool Down */}
                <div>
                  <div className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                    Cool Down
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50/50 to-indigo-50/50 border border-blue-100 text-sm text-gray-700 leading-relaxed">
                    {exercisePlan.general_guidelines?.cool_down || "No cool-down specified"}
                  </div>
                </div>
                
                {/* Avoid List */}
                {Array.isArray(exercisePlan.general_guidelines?.avoid) && exercisePlan.general_guidelines.avoid.length > 0 && (
                  <div>
                    <div className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div>
                      Things to Avoid
                    </div>
                    <div className="space-y-2">
                      {exercisePlan.general_guidelines.avoid.map((a: string, i: number) => (
                        <motion.div 
                          key={i} 
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                          whileHover={{ scale: 1.02, x: 5 }}
                          className="group/item p-2"
                        >
                          <div className="flex items-start gap-3 p-3 rounded-xl bg-gradient-to-r from-red-50/50 to-rose-50/50 border border-red-100 shadow-sm hover:shadow transition-all duration-300 group-hover/item:border-red-200">
                            <div className="w-1.5 h-1.5 bg-red-500 rounded-full mt-2 flex-shrink-0 group-hover/item:bg-red-600 transition-colors"></div>
                            <span className="text-sm text-gray-700 leading-relaxed group-hover/item:text-gray-800 transition-colors">{a}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Weekly Schedule Card - Enhanced */}
        <Card className="border-blue-100 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="py-6 bg-gradient-to-r from-blue-50 to-indigo-50 group-hover:from-blue-100 group-hover:to-indigo-100 transition-all duration-300">
            <CardTitle className="text-lg flex items-center gap-3">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
                Weekly Exercise Schedule
              </span>
              {Array.isArray(exercisePlan.weekly_schedule) && exercisePlan.weekly_schedule.length > 0 && (
                <Badge variant="outline" className="ml-auto bg-blue-100 text-blue-700 border-blue-200">
                  {exercisePlan.weekly_schedule.length} Focus Areas
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {Array.isArray(exercisePlan.weekly_schedule) && exercisePlan.weekly_schedule.length > 0 ? (
              <ScrollArea className="h-[600px] w-full pr-4">
                <div className="space-y-6">
                  {exercisePlan.weekly_schedule.map((w: any, i: number) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                      className="group/schedule p-2"
                    >
                      <Card className="border-blue-100 shadow-sm hover:shadow-lg transition-all duration-300 group-hover/schedule:border-blue-200 group-hover/schedule:shadow-lg">
                        <CardHeader className="py-4 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 group-hover/schedule:from-blue-50 group-hover/schedule:to-indigo-50 transition-all duration-300">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                              <div className="font-semibold text-gray-800 text-lg">{w.focus || "—"}</div>
                            </div>
                            <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200 shadow-sm">
                              {w.no_of_day_in_week || "—"} days/week
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4">
                          {Array.isArray(w.activities) && w.activities.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {w.activities.map((a: any, ai: number) => (
                                  <motion.div 
                                    key={ai}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: ai * 0.05, type: "spring", stiffness: 100 }}
                                    whileHover={{ scale: 1.02, y: -2 }}
                                    className="group/activity p-1"
                                  >
                                    <div className="p-3 rounded-lg bg-gradient-to-br from-white to-blue-50/50 border border-blue-100 shadow-sm hover:shadow-md transition-all duration-300 group-hover/activity:border-blue-200 group-hover/activity:shadow-md">
                                      <div className="space-y-2">
                                        <div className="font-semibold text-gray-800 text-sm">{a.name || "—"}</div>
                                        
                                        <div className="flex items-center gap-2 flex-wrap">
                                          {a.type && (
                                            <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700 border-blue-200">
                                              {a.type}
                                            </Badge>
                                          )}
                                          {a.intensity && (
                                            <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700 border-purple-200">
                                              {a.intensity}
                                            </Badge>
                                          )}
                                        </div>
                                        
                                        {a.notes && (
                                          <div className="text-xs text-gray-600 leading-relaxed italic bg-gray-50/50 p-2 rounded border border-gray-100">
                                            {a.notes}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                          ) : (
                            <div className="text-center py-8">
                              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                <div className="w-6 h-6 bg-blue-200 rounded-full"></div>
                              </div>
                              <p className="text-sm text-gray-500">No activities specified</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <div className="w-8 h-8 bg-blue-200 rounded-full"></div>
                </div>
                <p className="text-sm text-gray-500">No weekly schedule available.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
