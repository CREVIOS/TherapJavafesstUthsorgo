"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts"

export function ReportCharts() {
  const appointmentData = [
    { month: "Jan", appointments: 45, completed: 42 },
    { month: "Feb", appointments: 52, completed: 48 },
    { month: "Mar", appointments: 48, completed: 45 },
    { month: "Apr", appointments: 58, completed: 55 },
    { month: "May", appointments: 62, completed: 59 },
    { month: "Jun", appointments: 67, completed: 63 },
  ]

  const diagnosticData = [
    { month: "Jan", diagnostics: 28, accuracy: 89 },
    { month: "Feb", diagnostics: 35, accuracy: 91 },
    { month: "Mar", diagnostics: 32, accuracy: 88 },
    { month: "Apr", diagnostics: 41, accuracy: 93 },
    { month: "May", diagnostics: 38, accuracy: 90 },
    { month: "Jun", diagnostics: 45, accuracy: 94 },
  ]

  const conditionData = [
    { name: "Hypertension", value: 35, color: "#3b82f6" },
    { name: "Diabetes", value: 28, color: "#10b981" },
    { name: "Asthma", value: 18, color: "#f59e0b" },
    { name: "Heart Disease", value: 12, color: "#ef4444" },
    { name: "Other", value: 7, color: "#8b5cf6" },
  ]

  const medicationAdherenceData = [
    { week: "Week 1", adherence: 92 },
    { week: "Week 2", adherence: 89 },
    { week: "Week 3", adherence: 94 },
    { week: "Week 4", adherence: 91 },
    { week: "Week 5", adherence: 96 },
    { week: "Week 6", adherence: 93 },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Appointment Trends */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Appointment Trends</CardTitle>
          <CardDescription>Monthly appointment scheduling and completion rates</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              appointments: {
                label: "Scheduled",
                color: "hsl(var(--chart-1))",
              },
              completed: {
                label: "Completed",
                color: "hsl(var(--chart-2))",
              },
            }}
            className="h-[300px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appointmentData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="appointments" fill="var(--color-appointments)" name="Scheduled" />
                <Bar dataKey="completed" fill="var(--color-completed)" name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* AI Diagnostic Performance */}
      <Card>
        <CardHeader>
          <CardTitle>AI Diagnostic Performance</CardTitle>
          <CardDescription>Monthly diagnostic volume and accuracy rates</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              diagnostics: {
                label: "Diagnostics",
                color: "hsl(var(--chart-1))",
              },
              accuracy: {
                label: "Accuracy %",
                color: "hsl(var(--chart-2))",
              },
            }}
            className="h-[250px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={diagnosticData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar yAxisId="left" dataKey="diagnostics" fill="var(--color-diagnostics)" name="Diagnostics" />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="accuracy"
                  stroke="var(--color-accuracy)"
                  strokeWidth={2}
                  name="Accuracy %"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Common Conditions */}
      <Card>
        <CardHeader>
          <CardTitle>Common Conditions</CardTitle>
          <CardDescription>Distribution of diagnosed conditions</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              conditions: {
                label: "Conditions",
              },
            }}
            className="h-[250px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={conditionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {conditionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
          <div className="flex flex-wrap gap-2 mt-4">
            {conditionData.map((condition) => (
              <div key={condition.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: condition.color }} />
                <span className="text-sm">{condition.name}</span>
                <span className="text-sm text-muted-foreground">({condition.value}%)</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Medication Adherence */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Medication Adherence Trends</CardTitle>
          <CardDescription>Weekly medication adherence rates across all patients</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              adherence: {
                label: "Adherence %",
                color: "hsl(var(--chart-1))",
              },
            }}
            className="h-[200px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={medicationAdherenceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis domain={[80, 100]} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="adherence"
                  stroke="var(--color-adherence)"
                  strokeWidth={3}
                  dot={{ fill: "var(--color-adherence)", strokeWidth: 2, r: 4 }}
                  name="Adherence %"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
