"use client"

import type React from "react"
import { createContext, useContext, useReducer, type ReactNode } from "react"

interface Medication {
  id: string
  name: string
  genericName: string
  dosage: string
  frequency: string
  status: "active" | "inactive" | "discontinued"
  nextDose: string
  startDate: Date
  endDate?: Date
  sideEffects?: string[]
  interactions?: string[]
}

interface Diagnostic {
  id: string
  symptoms: string
  bodyAreas: string[]
  urgencyLevel: "low" | "medium" | "high" | "critical"
  conditions: Array<{
    name: string
    confidence: number
    description: string
  }>
  recommendations: string[]
  createdAt: Date
}

interface Alert {
  id: string
  type: "interaction" | "missed_dose" | "side_effect" | "refill"
  title: string
  message: string
  severity: "info" | "warning" | "error"
  createdAt: Date
  read: boolean
}

interface MedicalState {
  medications: Medication[]
  diagnostics: Diagnostic[]
  alerts: Alert[]
  isAnalyzing: boolean
  analysisProgress: number
}

type MedicalAction =
  | { type: "ADD_MEDICATION"; payload: Medication }
  | { type: "UPDATE_MEDICATION"; payload: { id: string; updates: Partial<Medication> } }
  | { type: "DELETE_MEDICATION"; payload: string }
  | { type: "ADD_DIAGNOSTIC"; payload: Diagnostic }
  | { type: "ADD_ALERT"; payload: Alert }
  | { type: "MARK_ALERT_READ"; payload: string }
  | { type: "SET_ANALYZING"; payload: boolean }
  | { type: "SET_ANALYSIS_PROGRESS"; payload: number }

const initialState: MedicalState = {
  medications: [
    {
      id: "1",
      name: "Lisinopril",
      genericName: "ACE Inhibitor",
      dosage: "10mg",
      frequency: "Once daily",
      status: "active",
      nextDose: "8:00 AM",
      startDate: new Date("2024-01-01"),
      sideEffects: ["Dry cough", "Dizziness"],
      interactions: ["NSAIDs", "Potassium supplements"],
    },
    {
      id: "2",
      name: "Metformin",
      genericName: "Biguanide",
      dosage: "500mg",
      frequency: "Twice daily",
      status: "active",
      nextDose: "12:00 PM",
      startDate: new Date("2024-01-15"),
      sideEffects: ["Nausea", "Diarrhea"],
      interactions: ["Alcohol", "Contrast dye"],
    },
    {
      id: "3",
      name: "Aspirin",
      genericName: "Salicylate",
      dosage: "81mg",
      frequency: "Once daily",
      status: "active",
      nextDose: "8:00 AM",
      startDate: new Date("2024-02-01"),
      sideEffects: ["Stomach upset", "Bleeding risk"],
      interactions: ["Warfarin", "NSAIDs"],
    },
  ],
  diagnostics: [],
  alerts: [
    {
      id: "1",
      type: "interaction",
      title: "Drug Interaction Alert",
      message: "Potential interaction between Aspirin and Warfarin detected.",
      severity: "warning",
      createdAt: new Date(),
      read: false,
    },
  ],
  isAnalyzing: false,
  analysisProgress: 0,
}

function medicalReducer(state: MedicalState, action: MedicalAction): MedicalState {
  switch (action.type) {
    case "ADD_MEDICATION":
      return {
        ...state,
        medications: [...state.medications, action.payload],
      }
    case "UPDATE_MEDICATION":
      return {
        ...state,
        medications: state.medications.map((med) =>
          med.id === action.payload.id ? { ...med, ...action.payload.updates } : med,
        ),
      }
    case "DELETE_MEDICATION":
      return {
        ...state,
        medications: state.medications.filter((med) => med.id !== action.payload),
      }
    case "ADD_DIAGNOSTIC":
      return {
        ...state,
        diagnostics: [...state.diagnostics, action.payload],
      }
    case "ADD_ALERT":
      return {
        ...state,
        alerts: [...state.alerts, action.payload],
      }
    case "MARK_ALERT_READ":
      return {
        ...state,
        alerts: state.alerts.map((alert) => (alert.id === action.payload ? { ...alert, read: true } : alert)),
      }
    case "SET_ANALYZING":
      return {
        ...state,
        isAnalyzing: action.payload,
      }
    case "SET_ANALYSIS_PROGRESS":
      return {
        ...state,
        analysisProgress: action.payload,
      }
    default:
      return state
  }
}

const MedicalContext = createContext<{
  state: MedicalState
  dispatch: React.Dispatch<MedicalAction>
} | null>(null)

export function MedicalProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(medicalReducer, initialState)

  return <MedicalContext.Provider value={{ state, dispatch }}>{children}</MedicalContext.Provider>
}

export function useMedical() {
  const context = useContext(MedicalContext)
  if (!context) {
    throw new Error("useMedical must be used within a MedicalProvider")
  }
  return context
}
