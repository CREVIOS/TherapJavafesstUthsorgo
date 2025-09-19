"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { motion } from "framer-motion"

function isRecord(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null
}

interface PatientDietaryTabProps {
  dietaryPlan: any
}

export function PatientDietaryTab({ dietaryPlan }: PatientDietaryTabProps) {
  if (!isRecord(dietaryPlan)) {
    return (
      <div className="text-center py-12">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
        </div>
        <p className="text-sm text-gray-500">No dietary plan available.</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Plan Goals Section - Enhanced */}
      {Array.isArray(dietaryPlan.plan_goals) && dietaryPlan.plan_goals.length > 0 && (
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
                  Dietary Goals
                </span>
                <Badge variant="outline" className="ml-auto bg-emerald-100 text-emerald-700 border-emerald-200">
                  {dietaryPlan.plan_goals.length} Goals
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ScrollArea className="max-h-[300px] w-full pr-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dietaryPlan.plan_goals.map((g: string, i: number) => (
                    <motion.div 
                      key={i} 
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                      whileHover={{ scale: 1.05, y: -2 }}
                      className="group p-2"
                    >
                      <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-200 shadow-sm hover:shadow-md transition-all duration-300 group-hover:border-emerald-300">
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2 flex-shrink-0 group-hover:bg-emerald-600 transition-colors"></div>
                          <span className="text-sm font-medium text-gray-800 leading-relaxed">{g}</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* General Guidelines Section - Enhanced */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 xl:grid-cols-2 gap-8"
      >
        {/* Maintain Guidelines - Enhanced */}
        <Card className="border-green-100 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="py-6 bg-gradient-to-r from-green-50 to-emerald-50 group-hover:from-green-100 group-hover:to-emerald-100 transition-all duration-300">
            <CardTitle className="text-lg flex items-center gap-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="bg-gradient-to-r from-green-700 to-emerald-700 bg-clip-text text-transparent">
                Foods to Maintain
              </span>
              {isRecord(dietaryPlan.general_guidelines) && Array.isArray(dietaryPlan.general_guidelines.maintain) && (
                <Badge variant="outline" className="ml-auto bg-green-100 text-green-700 border-green-200">
                  {dietaryPlan.general_guidelines.maintain.length} Items
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ScrollArea className="h-[400px] w-full pr-4">
              {isRecord(dietaryPlan.general_guidelines) && Array.isArray(dietaryPlan.general_guidelines.maintain) ? (
                <div className="space-y-3">
                  {dietaryPlan.general_guidelines.maintain.map((m: string, i: number) => (
                    <motion.div 
                      key={i} 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                      whileHover={{ scale: 1.02, x: 5 }}
                      className="group/item p-2"
                    >
                      <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-green-50/50 to-emerald-50/50 border border-green-100 shadow-sm hover:shadow-md transition-all duration-300 group-hover/item:border-green-200 group-hover/item:bg-gradient-to-r group-hover/item:from-green-50 group-hover/item:to-emerald-50">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0 group-hover/item:bg-green-600 transition-colors"></div>
                        <span className="text-sm text-gray-700 leading-relaxed group-hover/item:text-gray-800 transition-colors">{m}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <div className="w-8 h-8 bg-green-200 rounded-full"></div>
                  </div>
                  <p className="text-sm text-gray-500">No guidelines specified</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Avoid Guidelines - Enhanced */}
        <Card className="border-red-100 hover:shadow-lg transition-all duration-300 group">
          <CardHeader className="py-6 bg-gradient-to-r from-red-50 to-rose-50 group-hover:from-red-100 group-hover:to-rose-100 transition-all duration-300">
            <CardTitle className="text-lg flex items-center gap-3">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="bg-gradient-to-r from-red-700 to-rose-700 bg-clip-text text-transparent">
                Foods to Avoid
              </span>
              {isRecord(dietaryPlan.general_guidelines) && Array.isArray(dietaryPlan.general_guidelines.avoid) && (
                <Badge variant="outline" className="ml-auto bg-red-100 text-red-700 border-red-200">
                  {dietaryPlan.general_guidelines.avoid.length} Items
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ScrollArea className="h-[400px] w-full pr-4">
              {isRecord(dietaryPlan.general_guidelines) && Array.isArray(dietaryPlan.general_guidelines.avoid) ? (
                <div className="space-y-3">
                  {dietaryPlan.general_guidelines.avoid.map((m: string, i: number) => (
                    <motion.div 
                      key={i} 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                      whileHover={{ scale: 1.02, x: 5 }}
                      className="group/item p-2"
                    >
                      <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-red-50/50 to-rose-50/50 border border-red-100 shadow-sm hover:shadow-md transition-all duration-300 group-hover/item:border-red-200 group-hover/item:bg-gradient-to-r group-hover/item:from-red-50 group-hover/item:to-rose-50">
                        <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0 group-hover/item:bg-red-600 transition-colors"></div>
                        <span className="text-sm text-gray-700 leading-relaxed group-hover/item:text-gray-800 transition-colors">{m}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <div className="w-8 h-8 bg-red-200 rounded-full"></div>
                  </div>
                  <p className="text-sm text-gray-500">No restrictions specified</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </motion.div>

      {/* Nutritional Targets Section - Enhanced */}
      {Array.isArray(dietaryPlan.nutritional_targets) && dietaryPlan.nutritional_targets.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="border-blue-100 hover:shadow-lg transition-all duration-300 group">
            <CardHeader className="py-6 bg-gradient-to-r from-blue-50 to-indigo-50 group-hover:from-blue-100 group-hover:to-indigo-100 transition-all duration-300">
              <CardTitle className="text-lg flex items-center gap-3">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
                  Nutritional Targets
                </span>
                <Badge variant="outline" className="ml-auto bg-blue-100 text-blue-700 border-blue-200">
                  {dietaryPlan.nutritional_targets.length} Targets
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ScrollArea className="h-[300px] w-full pr-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  {dietaryPlan.nutritional_targets.map((t: any, i: number) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                      whileHover={{ scale: 1.05, y: -5 }}
                      className="group/target p-2"
                    >
                      <div className="p-5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 shadow-sm hover:shadow-lg transition-all duration-300 group-hover/target:border-blue-200 group-hover/target:bg-gradient-to-br group-hover/target:from-blue-50 group-hover/target:to-indigo-100">
                        <div className="text-center">
                          <div className="text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">{t.nutrient || "—"}</div>
                          <div className="text-2xl font-bold text-blue-600 mb-1 group-hover/target:text-blue-700 transition-colors">
                            {t.target_value ?? "—"}
                          </div>
                          <div className="text-xs text-gray-500 group-hover/target:text-gray-600 transition-colors">
                            {t.unit || "—"}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  )
}
