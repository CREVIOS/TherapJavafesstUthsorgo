"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogHeader } from "@/components/ui/dialog"
import { RotateCcw, Plus, Minus, AlertTriangle, Info, Maximize2, Minimize2, ZoomIn, ZoomOut, Brush, Eraser, Settings, Eye, EyeOff } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface BodyDiagramProps {
  selectedAreas: string[]
  onAreaSelect: (areas: string[]) => void
  selectedPatient?: any
  onAreaDetailsChange?: (details: { painIntensity: Record<string, number>; areaSymptoms: Record<string, string> }) => void
}

interface BodyArea {
  id: string
  name: string
  x: number
  y: number
  symptoms?: string[]
  commonConditions?: string[]
  systemType: 'musculoskeletal' | 'cardiovascular' | 'respiratory' | 'neurological' | 'digestive' | 'other'
}

const bodySystemColors = {
  musculoskeletal: '#8B5CF6', // purple
  cardiovascular: '#EF4444', // red
  respiratory: '#06B6D4', // cyan
  neurological: '#F59E0B', // amber
  digestive: '#10B981', // emerald
  other: '#6B7280' // gray
}

const detailedBodyAreas: Record<string, BodyArea[]> = {
  front: [
    // Head & Neck
    { id: "forehead", name: "Forehead", x: 50, y: 8, systemType: 'neurological', commonConditions: ["Tension headache", "Migraine", "Sinusitis"] },
    { id: "eyes", name: "Eyes", x: 48, y: 12, systemType: 'neurological', commonConditions: ["Eye strain", "Dry eyes", "Conjunctivitis"] },
    { id: "nose", name: "Nose", x: 50, y: 15, systemType: 'respiratory', commonConditions: ["Sinusitis", "Allergic rhinitis", "Common cold"] },
    { id: "mouth", name: "Mouth/Jaw", x: 50, y: 18, systemType: 'other', commonConditions: ["TMJ disorder", "Dental pain", "Oral infection"] },
    { id: "neck-front", name: "Front Neck", x: 50, y: 22, systemType: 'other', commonConditions: ["Sore throat", "Thyroid issues", "Lymph node swelling"] },
    
    // Chest & Upper Body
    { id: "chest-upper", name: "Upper Chest", x: 50, y: 28, systemType: 'respiratory', commonConditions: ["Chest pain", "Pneumonia", "Bronchitis"] },
    { id: "heart", name: "Heart Area", x: 47, y: 32, systemType: 'cardiovascular', commonConditions: ["Chest pain", "Palpitations", "Angina"] },
    { id: "left-lung", name: "Left Lung", x: 42, y: 35, systemType: 'respiratory', commonConditions: ["Pneumonia", "Pleurisy", "Asthma"] },
    { id: "right-lung", name: "Right Lung", x: 58, y: 35, systemType: 'respiratory', commonConditions: ["Pneumonia", "Pleurisy", "Asthma"] },
    { id: "left-shoulder", name: "Left Shoulder", x: 35, y: 30, systemType: 'musculoskeletal', commonConditions: ["Shoulder impingement", "Rotator cuff injury", "Arthritis"] },
    { id: "right-shoulder", name: "Right Shoulder", x: 65, y: 30, systemType: 'musculoskeletal', commonConditions: ["Shoulder impingement", "Rotator cuff injury", "Arthritis"] },
    
    // Arms
    { id: "left-upper-arm", name: "Left Upper Arm", x: 30, y: 38, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Tendinitis", "Nerve compression"] },
    { id: "right-upper-arm", name: "Right Upper Arm", x: 70, y: 38, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Tendinitis", "Nerve compression"] },
    { id: "left-elbow", name: "Left Elbow", x: 25, y: 45, systemType: 'musculoskeletal', commonConditions: ["Tennis elbow", "Golfer's elbow", "Arthritis"] },
    { id: "right-elbow", name: "Right Elbow", x: 75, y: 45, systemType: 'musculoskeletal', commonConditions: ["Tennis elbow", "Golfer's elbow", "Arthritis"] },
    { id: "left-forearm", name: "Left Forearm", x: 22, y: 52, systemType: 'musculoskeletal', commonConditions: ["Carpal tunnel", "Tendinitis", "Fracture"] },
    { id: "right-forearm", name: "Right Forearm", x: 78, y: 52, systemType: 'musculoskeletal', commonConditions: ["Carpal tunnel", "Tendinitis", "Fracture"] },
    { id: "left-hand", name: "Left Hand", x: 18, y: 58, systemType: 'musculoskeletal', commonConditions: ["Arthritis", "Carpal tunnel", "Trigger finger"] },
    { id: "right-hand", name: "Right Hand", x: 82, y: 58, systemType: 'musculoskeletal', commonConditions: ["Arthritis", "Carpal tunnel", "Trigger finger"] },
    
    // Abdomen & Torso
    { id: "upper-abdomen", name: "Upper Abdomen", x: 50, y: 42, systemType: 'digestive', commonConditions: ["Gastritis", "Ulcer", "Gallbladder issues"] },
    { id: "stomach", name: "Stomach", x: 48, y: 45, systemType: 'digestive', commonConditions: ["Gastritis", "Ulcer", "Indigestion"] },
    { id: "liver", name: "Liver Area", x: 55, y: 45, systemType: 'digestive', commonConditions: ["Hepatitis", "Fatty liver", "Cirrhosis"] },
    { id: "lower-abdomen", name: "Lower Abdomen", x: 50, y: 52, systemType: 'digestive', commonConditions: ["Appendicitis", "IBS", "Urinary tract infection"] },
    { id: "pelvis", name: "Pelvis", x: 50, y: 58, systemType: 'other', commonConditions: ["Pelvic pain", "Urinary issues", "Reproductive issues"] },
    
    // Legs
    { id: "left-hip", name: "Left Hip", x: 45, y: 60, systemType: 'musculoskeletal', commonConditions: ["Hip arthritis", "Bursitis", "Hip fracture"] },
    { id: "right-hip", name: "Right Hip", x: 55, y: 60, systemType: 'musculoskeletal', commonConditions: ["Hip arthritis", "Bursitis", "Hip fracture"] },
    { id: "left-thigh", name: "Left Thigh", x: 42, y: 68, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Sciatica", "Blood clot"] },
    { id: "right-thigh", name: "Right Thigh", x: 58, y: 68, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Sciatica", "Blood clot"] },
    { id: "left-knee", name: "Left Knee", x: 42, y: 76, systemType: 'musculoskeletal', commonConditions: ["Arthritis", "Meniscus tear", "Ligament injury"] },
    { id: "right-knee", name: "Right Knee", x: 58, y: 76, systemType: 'musculoskeletal', commonConditions: ["Arthritis", "Meniscus tear", "Ligament injury"] },
    { id: "left-shin", name: "Left Shin", x: 42, y: 84, systemType: 'musculoskeletal', commonConditions: ["Shin splints", "Fracture", "Cellulitis"] },
    { id: "right-shin", name: "Right Shin", x: 58, y: 84, systemType: 'musculoskeletal', commonConditions: ["Shin splints", "Fracture", "Cellulitis"] },
    { id: "left-foot", name: "Left Foot", x: 42, y: 92, systemType: 'musculoskeletal', commonConditions: ["Plantar fasciitis", "Arthritis", "Fracture"] },
    { id: "right-foot", name: "Right Foot", x: 58, y: 92, systemType: 'musculoskeletal', commonConditions: ["Plantar fasciitis", "Arthritis", "Fracture"] },
  ],
  back: [
    // Head & Neck (Back)
    { id: "head-back", name: "Back of Head", x: 50, y: 8, systemType: 'neurological', commonConditions: ["Tension headache", "Migraine", "Occipital neuralgia"] },
    { id: "neck-back", name: "Back of Neck", x: 50, y: 18, systemType: 'musculoskeletal', commonConditions: ["Neck strain", "Cervical arthritis", "Whiplash"] },
    
    // Back & Spine
    { id: "upper-back", name: "Upper Back", x: 50, y: 28, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Herniated disc", "Scoliosis"] },
    { id: "shoulder-blades", name: "Shoulder Blades", x: 50, y: 32, systemType: 'musculoskeletal', commonConditions: ["Muscle knots", "Posture issues", "Referred pain"] },
    { id: "mid-back", name: "Mid Back", x: 50, y: 40, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Herniated disc", "Compression fracture"] },
    { id: "lower-back", name: "Lower Back", x: 50, y: 50, systemType: 'musculoskeletal', commonConditions: ["Lower back strain", "Sciatica", "Herniated disc"] },
    { id: "tailbone", name: "Tailbone", x: 50, y: 58, systemType: 'musculoskeletal', commonConditions: ["Coccydynia", "Bruised tailbone", "Fracture"] },
    
    // Arms (Back)
    { id: "left-shoulder-back", name: "Left Shoulder (Back)", x: 35, y: 30, systemType: 'musculoskeletal', commonConditions: ["Shoulder blade pain", "Rotator cuff injury", "Arthritis"] },
    { id: "right-shoulder-back", name: "Right Shoulder (Back)", x: 65, y: 30, systemType: 'musculoskeletal', commonConditions: ["Shoulder blade pain", "Rotator cuff injury", "Arthritis"] },
    { id: "left-arm-back", name: "Left Arm (Back)", x: 30, y: 40, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Nerve compression", "Tendinitis"] },
    { id: "right-arm-back", name: "Right Arm (Back)", x: 70, y: 40, systemType: 'musculoskeletal', commonConditions: ["Muscle strain", "Nerve compression", "Tendinitis"] },
    
    // Legs (Back)
    { id: "left-buttock", name: "Left Buttock", x: 45, y: 60, systemType: 'musculoskeletal', commonConditions: ["Sciatica", "Piriformis syndrome", "Muscle strain"] },
    { id: "right-buttock", name: "Right Buttock", x: 55, y: 60, systemType: 'musculoskeletal', commonConditions: ["Sciatica", "Piriformis syndrome", "Muscle strain"] },
    { id: "left-hamstring", name: "Left Hamstring", x: 42, y: 70, systemType: 'musculoskeletal', commonConditions: ["Hamstring strain", "Sciatica", "Blood clot"] },
    { id: "right-hamstring", name: "Right Hamstring", x: 58, y: 70, systemType: 'musculoskeletal', commonConditions: ["Hamstring strain", "Sciatica", "Blood clot"] },
    { id: "left-calf", name: "Left Calf", x: 42, y: 82, systemType: 'musculoskeletal', commonConditions: ["Muscle cramp", "Blood clot", "Strain"] },
    { id: "right-calf", name: "Right Calf", x: 58, y: 82, systemType: 'musculoskeletal', commonConditions: ["Muscle cramp", "Blood clot", "Strain"] },
    { id: "left-heel", name: "Left Heel", x: 42, y: 92, systemType: 'musculoskeletal', commonConditions: ["Plantar fasciitis", "Achilles tendinitis", "Heel spur"] },
    { id: "right-heel", name: "Right Heel", x: 58, y: 92, systemType: 'musculoskeletal', commonConditions: ["Plantar fasciitis", "Achilles tendinitis", "Heel spur"] },
  ]
}

export function EnhancedBodyDiagram({ selectedAreas, onAreaSelect, selectedPatient, onAreaDetailsChange }: BodyDiagramProps) {
  const [view, setView] = useState<"front" | "back">("front")
  const [hoveredArea, setHoveredArea] = useState<string | null>(null)
  const [painIntensity, setPainIntensity] = useState<Record<string, number>>({})
  const [areaSymptoms, setAreaSymptoms] = useState<Record<string, string>>({})
  const [showSystems, setShowSystems] = useState<Record<string, boolean>>({
    musculoskeletal: true,
    cardiovascular: true,
    respiratory: true,
    neurological: true,
    digestive: true,
    other: true
  })
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [isDrawMode, setIsDrawMode] = useState(false)
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawPaths, setDrawPaths] = useState<string[]>([])
  const [currentPath, setCurrentPath] = useState<string | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)

  const handleAreaClick = (areaId: string) => {
    const newSelectedAreas = selectedAreas.includes(areaId)
      ? selectedAreas.filter((id) => id !== areaId)
      : [...selectedAreas, areaId]
    onAreaSelect(newSelectedAreas)
  }

  const updatePainIntensity = (areaId: string, intensity: number) => {
    setPainIntensity(prev => ({ ...prev, [areaId]: intensity }))
  }

  const updateAreaSymptoms = (areaId: string, symptoms: string) => {
    setAreaSymptoms(prev => ({ ...prev, [areaId]: symptoms }))
  }

  // Notify parent of details changes
  useEffect(() => {
    onAreaDetailsChange?.({ painIntensity, areaSymptoms })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [painIntensity, areaSymptoms])

  const getAreaName = (areaId: string) => {
    const allAreas = [...detailedBodyAreas.front, ...detailedBodyAreas.back]
    return allAreas.find((area) => area.id === areaId)?.name || areaId
  }

  const getAreaInfo = (areaId: string) => {
    const allAreas = [...detailedBodyAreas.front, ...detailedBodyAreas.back]
    return allAreas.find((area) => area.id === areaId)
  }

  const clearAllSelections = () => {
    onAreaSelect([])
    setPainIntensity({})
    setAreaSymptoms({})
    clearDrawings()
  }

  const clearDrawings = () => {
    setDrawPaths([])
    setCurrentPath(null)
  }

  const hasAnnotations = selectedAreas.length > 0 || drawPaths.length > 0

  const toggleAllSystems = (show: boolean) => {
    setShowSystems(Object.fromEntries(systemsList.map(s => [s, show])) as any)
  }

  const getCircleRadius = (areaId: string) => {
    const intensity = painIntensity[areaId] || 0
    return 3 + (intensity / 10) * 2 // Base size 3, up to 5 based on pain intensity
  }

  const getCircleOpacity = (area: BodyArea) => {
    return showSystems[area.systemType] ? 1 : 0.3
  }

  const systemsList = Object.keys(bodySystemColors) as Array<keyof typeof bodySystemColors>

  const handlePointerDown = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawMode) return
    if (!svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const x = ((ev.clientX - rect.left) / rect.width) * 100
    const y = ((ev.clientY - rect.top) / rect.height) * 100
    const start = `M ${x.toFixed(2)} ${y.toFixed(2)}`
    setCurrentPath(start)
    setIsDrawing(true)
  }

  const handlePointerMove = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawMode || !isDrawing || !svgRef.current || !currentPath) return
    const rect = svgRef.current.getBoundingClientRect()
    const x = ((ev.clientX - rect.left) / rect.width) * 100
    const y = ((ev.clientY - rect.top) / rect.height) * 100
    setCurrentPath(prev => prev ? `${prev} L ${x.toFixed(2)} ${y.toFixed(2)}` : prev)
  }

  const handlePointerUp = () => {
    if (!isDrawMode || !isDrawing || !currentPath) return
    setDrawPaths(prev => [...prev, currentPath])
    setCurrentPath(null)
    setIsDrawing(false)
  }

  const DiagramCanvas = () => (
    <div className="flex justify-center w-full h-full">
      <div className={`relative ${isFullscreen ? 'w-full h-full' : 'w-72 h-[400px]'} bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 rounded-xl border border-slate-200 shadow-lg overflow-hidden`}>
        <svg
          ref={svgRef}
          viewBox="0 0 100 100"
          className="w-full h-full"
          style={{ overflow: "visible" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          <g transform={`translate(${50 * (1 - zoom)} ${50 * (1 - zoom)}) scale(${zoom})`}>
            {/* Enhanced body outline with improved gradients */}
            <defs>
              <linearGradient id="bodyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fefefe" />
                <stop offset="50%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#f1f5f9" />
              </linearGradient>
              <linearGradient id="bodyGradientBack" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="50%" stopColor="#f1f5f9" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
              <filter id="bodyFilter">
                <feDropShadow dx="2" dy="2" stdDeviation="1" floodColor="#475569" floodOpacity="0.2" />
              </filter>
              <filter id="glowFilter">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
              <radialGradient id="selectedGradient" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.1)" />
              </radialGradient>
            </defs>

            {/* Enhanced body outline based on view */}
            {view === "front" ? (
              <g>
                {/* Main body shape - more anatomically accurate */}
                <path
                  d="M50 6 C48 6, 46 7, 45 8.5 C44 10, 43 11.5, 42.5 13 L41 18 C39.5 19.5, 38 21, 37 23 C35.5 25.5, 34 28, 33.5 31 L33 36 C32 37, 31 38.5, 31 41 L31 48 C31 52, 32 55, 34 57 L36 59 C37 61, 38 63, 39 65 L40 75 C40.5 80, 41 85, 42 89 C43 92, 45 94, 47 95 C48.5 95.5, 49.5 95.5, 50 95.5 C50.5 95.5, 51.5 95.5, 53 95 C55 94, 57 92, 58 89 C59 85, 59.5 80, 60 75 L61 65 C62 63, 63 61, 64 59 L66 57 C68 55, 69 52, 69 48 L69 41 C69 38.5, 68 37, 67 36 L66.5 31 C66 28, 64.5 25.5, 63 23 C62 21, 60.5 19.5, 59 18 L57.5 13 C57 11.5, 56 10, 55 8.5 C54 7, 52 6, 50 6 Z"
                  fill="url(#bodyGradient)"
                  stroke="#334155"
                  strokeWidth="0.6"
                  filter="url(#bodyFilter)"
                />
                {/* Enhanced anatomical landmarks */}
                <circle cx="50" cy="12" r="0.8" fill="#64748b" opacity="0.4" />
                <ellipse cx="50" cy="32" rx="8" ry="4" fill="none" stroke="#64748b" strokeWidth="0.4" opacity="0.3" />
                <ellipse cx="50" cy="45" rx="6" ry="3" fill="none" stroke="#64748b" strokeWidth="0.4" opacity="0.3" />
                <line x1="45" y1="32" x2="55" y2="32" stroke="#64748b" strokeWidth="0.3" opacity="0.2" />
                <line x1="47" y1="45" x2="53" y2="45" stroke="#64748b" strokeWidth="0.3" opacity="0.2" />
                {/* Limb outlines */}
                <ellipse cx="35" cy="35" rx="4" ry="15" fill="none" stroke="#64748b" strokeWidth="0.3" opacity="0.15" />
                <ellipse cx="65" cy="35" rx="4" ry="15" fill="none" stroke="#64748b" strokeWidth="0.3" opacity="0.15" />
                <ellipse cx="42" cy="75" rx="6" ry="12" fill="none" stroke="#64748b" strokeWidth="0.3" opacity="0.15" />
                <ellipse cx="58" cy="75" rx="6" ry="12" fill="none" stroke="#64748b" strokeWidth="0.3" opacity="0.15" />
              </g>
            ) : (
              <g>
                {/* Back view - enhanced shape */}
                <path
                  d="M50 6 C48 6, 46 7, 45 8.5 C44 10, 43 11.5, 42.5 13 L41 18 C39.5 19.5, 38 21, 37 23 C35.5 25.5, 34 28, 33.5 31 L33 36 C32 37, 31 38.5, 31 41 L31 48 C31 52, 32 55, 34 57 L36 59 C37 61, 38 63, 39 65 L40 75 C40.5 80, 41 85, 42 89 C43 92, 45 94, 47 95 C48.5 95.5, 49.5 95.5, 50 95.5 C50.5 95.5, 51.5 95.5, 53 95 C55 94, 57 92, 58 89 C59 85, 59.5 80, 60 75 L61 65 C62 63, 63 61, 64 59 L66 57 C68 55, 69 52, 69 48 L69 41 C69 38.5, 68 37, 67 36 L66.5 31 C66 28, 64.5 25.5, 63 23 C62 21, 60.5 19.5, 59 18 L57.5 13 C57 11.5, 56 10, 55 8.5 C54 7, 52 6, 50 6 Z"
                  fill="url(#bodyGradientBack)"
                  stroke="#334155"
                  strokeWidth="0.6"
                  filter="url(#bodyFilter)"
                />
                {/* Enhanced spine indication */}
                <line x1="50" y1="18" x2="50" y2="58" stroke="#64748b" strokeWidth="0.6" opacity="0.4" strokeDasharray="1,1" />
                <circle cx="50" cy="25" r="0.6" fill="#64748b" opacity="0.4" />
                <circle cx="50" cy="35" r="0.6" fill="#64748b" opacity="0.4" />
                <circle cx="50" cy="45" r="0.6" fill="#64748b" opacity="0.4" />
                <circle cx="50" cy="55" r="0.6" fill="#64748b" opacity="0.4" />
                {/* Shoulder blade indication */}
                <ellipse cx="42" cy="32" rx="3" ry="6" fill="none" stroke="#64748b" strokeWidth="0.3" opacity="0.2" />
                <ellipse cx="58" cy="32" rx="3" ry="6" fill="none" stroke="#64748b" strokeWidth="0.3" opacity="0.2" />
              </g>
            )}

            {/* Drawn annotations with enhanced styling */}
            {drawPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="#dc2626"
                strokeWidth={0.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.8}
                filter="url(#glowFilter)"
              />
            ))}
            {currentPath && (
              <path
                d={currentPath}
                fill="none"
                stroke="#dc2626"
                strokeWidth={0.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.8}
                filter="url(#glowFilter)"
              />
            )}

            {/* Enhanced clickable areas */}
            {detailedBodyAreas[view].map((area) => (
              <g key={area.id}>
                <Popover>
                  <PopoverTrigger asChild>
                    <g className="cursor-pointer">
                      {/* Glow effect for selected areas */}
                      {selectedAreas.includes(area.id) && (
                        <circle
                          cx={area.x}
                          cy={area.y}
                          r={getCircleRadius(area.id) + 2}
                          fill={bodySystemColors[area.systemType]}
                          opacity="0.3"
                          className="animate-pulse"
                        />
                      )}
                      {/* Main interactive circle */}
                      <circle
                        cx={area.x}
                        cy={area.y}
                        r={getCircleRadius(area.id)}
                        className="transition-all duration-300 ease-in-out hover:scale-110"
                        fill={selectedAreas.includes(area.id)
                          ? bodySystemColors[area.systemType]
                          : hoveredArea === area.id
                            ? bodySystemColors[area.systemType]
                            : "#ffffff"
                        }
                        stroke={bodySystemColors[area.systemType]}
                        strokeWidth={selectedAreas.includes(area.id) ? "2" : "1.5"}
                        opacity={getCircleOpacity(area)}
                        onMouseEnter={() => setHoveredArea(area.id)}
                        onMouseLeave={() => setHoveredArea(null)}
                        onClick={() => selectedPatient && !isDrawMode && handleAreaClick(area.id)}
                        style={{
                          filter: selectedAreas.includes(area.id)
                            ? "drop-shadow(0 4px 8px rgba(0,0,0,0.25))"
                            : hoveredArea === area.id
                              ? "drop-shadow(0 2px 4px rgba(0,0,0,0.15))"
                              : "none"
                        }}
                      />
                      {/* Inner highlight for selected areas */}
                      {selectedAreas.includes(area.id) && (
                        <circle
                          cx={area.x}
                          cy={area.y}
                          r={getCircleRadius(area.id) * 0.6}
                          fill="url(#selectedGradient)"
                          opacity="0.8"
                          pointerEvents="none"
                        />
                      )}
                      {/* Pain intensity indicator */}
                      {painIntensity[area.id] > 0 && (
                        <text
                          x={area.x}
                          y={area.y + 1}
                          textAnchor="middle"
                          fontSize="2"
                          fill="#ffffff"
                          fontWeight="bold"
                          pointerEvents="none"
                        >
                          {painIntensity[area.id]}
                        </text>
                      )}
                    </g>
                  </PopoverTrigger>
                  {selectedPatient && !isDrawMode && (
                    <PopoverContent className="w-80" side="right">
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-semibold text-lg flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: bodySystemColors[area.systemType] }}
                            />
                            {area.name}
                          </h4>
                          <p className="text-sm text-muted-foreground capitalize">
                            {area.systemType} system
                          </p>
                        </div>

                        {/* Pain Intensity Slider */}
                        <div className="space-y-2">
                          <Label className="text-sm">Pain/Discomfort Level (0-10)</Label>
                          <Slider
                            value={[painIntensity[area.id] || 0]}
                            onValueChange={(value) => updatePainIntensity(area.id, value[0])}
                            max={10}
                            step={1}
                            className="w-full"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>No pain</span>
                            <span className="font-medium">{painIntensity[area.id] || 0}/10</span>
                            <span>Severe pain</span>
                          </div>
                        </div>

                        {/* Symptom Description */}
                        <div className="space-y-2">
                          <Label className="text-sm">Describe symptoms</Label>
                          <Textarea
                            placeholder="Describe pain type, duration, triggers, etc."
                            value={areaSymptoms[area.id] || ""}
                            onChange={(e) => updateAreaSymptoms(area.id, e.target.value)}
                            className="min-h-[80px]"
                          />
                        </div>

                        {/* Common Conditions */}
                        {area.commonConditions && area.commonConditions.length > 0 && (
                          <div className="space-y-2">
                            <Label className="text-sm flex items-center gap-1">
                              <Info className="h-3 w-3" />
                              Common conditions for this area:
                            </Label>
                            <div className="flex flex-wrap gap-1">
                              {area.commonConditions.map((condition) => (
                                <Badge key={condition} variant="outline" className="text-xs">
                                  {condition}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant={selectedAreas.includes(area.id) ? "destructive" : "default"}
                            onClick={() => handleAreaClick(area.id)}
                            className="flex-1"
                          >
                            {selectedAreas.includes(area.id) ? (
                              <>
                                <Minus className="h-3 w-3 mr-1" />
                                Remove
                              </>
                            ) : (
                              <>
                                <Plus className="h-3 w-3 mr-1" />
                                Mark Area
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  )}
                </Popover>
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )

  return (
    <Card className="shadow-lg border-0 bg-gradient-to-br from-white to-slate-50">
      <CardHeader className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-t-lg py-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/20 rounded-lg">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1H5C3.9 1 3 1.9 3 3V21C3 22.1 3.9 23 5 23H19C20.1 23 21 22.1 21 21V9M19 9H14V4H5V21H19V9ZM8 7H11V9H8V7ZM8 11H16V13H8V11ZM8 15H13V17H8V15Z"/>
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Body Diagram</h3>
            </div>
          </div>
          <TooltipProvider>
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setIsDrawMode((v) => !v)}
                    className={`h-8 w-8 ${isDrawMode ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-white/20 hover:bg-white/30 text-white'} transition-all`}
                  >
                    <Brush className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isDrawMode ? "Exit annotation mode" : "Start annotating"}</p>
                </TooltipContent>
              </Tooltip>
              {hasAnnotations && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={clearAllSelections}
                      className="h-8 w-8 bg-red-500 hover:bg-red-600 text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Clear all annotations</p>
                  </TooltipContent>
                </Tooltip>
              )}
              <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DialogTrigger asChild>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 bg-emerald-500 hover:bg-emerald-600 text-white"
                      >
                        <Maximize2 className="h-3 w-3" />
                      </Button>
                    </DialogTrigger>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Open in fullscreen</p>
                  </TooltipContent>
                </Tooltip>
              <DialogContent className="max-w-[95vw] max-h-[95vh] p-4 sm:p-6">
                <DialogHeader className="sr-only">
                  <DialogTitle>Body Diagram - Fullscreen View</DialogTitle>
                </DialogHeader>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant={isDrawMode ? "default" : "outline"}
                      size="sm"
                      onClick={() => setIsDrawMode((v) => !v)}
                      className={isDrawMode ? "bg-orange-500 hover:bg-orange-600 text-white" : ""}
                    >
                      <Brush className="h-4 w-4 mr-2" />
                      {isDrawMode ? "Drawing Mode" : "Draw"}
                    </Button>
                    {drawPaths.length > 0 && (
                      <Button variant="outline" size="sm" onClick={clearDrawings} className="text-red-600 hover:text-red-700">
                        <Eraser className="h-4 w-4 mr-2" />
                        Clear Drawings
                      </Button>
                    )}
                    {hasAnnotations && (
                      <Button variant="outline" size="sm" onClick={clearAllSelections} className="text-red-600 hover:text-red-700">
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Clear All
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Tabs value={view} onValueChange={(v) => setView(v as "front" | "back")}>
                      <TabsList className="grid grid-cols-2 bg-slate-100 p-1">
                        <TabsTrigger value="front" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-xs">
                          Front
                        </TabsTrigger>
                        <TabsTrigger value="back" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-xs">
                          Back
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                    <Button variant="outline" size="sm" onClick={() => setIsFullscreen(false)}>
                      <Minimize2 className="h-4 w-4 mr-2" />
                      Exit Fullscreen
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">Zoom</Label>
                    <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(0.75, parseFloat((z - 0.1).toFixed(2))))}>
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                    <Slider value={[zoom]} onValueChange={(v) => setZoom(v[0])} min={0.75} max={2} step={0.05} className="w-64" />
                    <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.min(2, parseFloat((z + 0.1).toFixed(2))))}>
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                    <Badge variant="outline" className="ml-2 text-xs">{Math.round(zoom * 100)}%</Badge>
                  </div>
                  <div className="w-full h-[calc(85vh-120px)] flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 rounded-lg border">
                    <div className="relative w-full h-full max-w-4xl">
                      <DiagramCanvas />
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            </div>
          </TooltipProvider>
        </CardTitle>
        <div className="mt-1">
          <p className="text-blue-100 text-xs">
            {selectedPatient
              ? `${selectedPatient.name || 'Patient'} • ${selectedAreas.length} areas`
              : "Select a patient to start"
            }
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!selectedPatient && (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            <p className="text-sm text-yellow-800">Please select a patient before using the body diagram</p>
          </div>
        )}

        {/* Enhanced Body System Filters with Dropdown */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold text-slate-700">Body Systems</Label>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {systemsList.filter(s => showSystems[s]).length}/{systemsList.length} visible
              </Badge>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8">
                    <Settings className="h-3 w-3 mr-1" />
                    Systems
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Body Systems</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuCheckboxItem
                    checked={systemsList.every(s => showSystems[s])}
                    onCheckedChange={(checked) => toggleAllSystems(!!checked)}
                    className="font-medium"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Show All Systems
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={systemsList.every(s => !showSystems[s])}
                    onCheckedChange={(checked) => toggleAllSystems(!checked)}
                    className="font-medium"
                  >
                    <EyeOff className="h-4 w-4 mr-2" />
                    Hide All Systems
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  {systemsList.map((systemKey) => (
                    <DropdownMenuCheckboxItem
                      key={systemKey}
                      checked={showSystems[systemKey]}
                      onCheckedChange={(checked) =>
                        setShowSystems(prev => ({ ...prev, [systemKey]: !!checked }))
                      }
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div
                          className="w-3 h-3 rounded-full border border-white shadow-sm"
                          style={{ backgroundColor: bodySystemColors[systemKey] }}
                        />
                        <span className="capitalize">{systemKey}</span>
                      </div>
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            {hasAnnotations && (
              <Button
                size="sm"
                variant="outline"
                onClick={clearAllSelections}
                className="flex-1 bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
              >
                <RotateCcw className="h-3 w-3 mr-2" />
                Clear All
              </Button>
            )}
            {isDrawMode && drawPaths.length > 0 && (
              <Button variant="outline" size="sm" onClick={clearDrawings} className="bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200">
                <Eraser className="h-4 w-4 mr-2" />
                Clear Drawings
              </Button>
            )}
          </div>
        </div>

        <Tabs value={view} onValueChange={(v) => setView(v as "front" | "back")}>
          <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1">
            <TabsTrigger
              value="front"
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium"
            >
              Front 
            </TabsTrigger>
            <TabsTrigger
              value="back"
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium"
            >
              Back
            </TabsTrigger>
          </TabsList>

          <TabsContent value={view} className="mt-6">
            <DiagramCanvas />
          </TabsContent>
        </Tabs>

        {/* Enhanced Selected Areas Summary */}
        {selectedAreas.length > 0 && (
          <div className="space-y-4 p-5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                📍 Selected Areas
                <Badge className="bg-blue-600 text-white">{selectedAreas.length}</Badge>
              </h3>
              <div className="text-xs text-slate-600">
                Total pain score: {Object.values(painIntensity).reduce((sum, val) => sum + val, 0)}/
                {selectedAreas.length * 10}
              </div>
            </div>
            <div className="grid gap-3">
              {selectedAreas.map((areaId) => {
                const areaInfo = getAreaInfo(areaId)
                const intensity = painIntensity[areaId]
                const symptoms = areaSymptoms[areaId]

                return (
                  <div key={areaId} className="flex items-start justify-between p-4 bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div
                          className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: areaInfo ? bodySystemColors[areaInfo.systemType] : '#6B7280' }}
                        />
                        <span className="font-semibold text-slate-800">{getAreaName(areaId)}</span>
                        {intensity && intensity > 0 && (
                          <Badge
                            variant="outline"
                            className={`text-xs ${
                              intensity <= 3
                                ? 'text-green-700 border-green-300 bg-green-50'
                                : intensity <= 6
                                ? 'text-yellow-700 border-yellow-300 bg-yellow-50'
                                : 'text-red-700 border-red-300 bg-red-50'
                            }`}
                          >
                            Pain: {intensity}/10
                          </Badge>
                        )}
                      </div>
                      {areaInfo && (
                        <p className="text-xs text-slate-500 capitalize mb-1">
                          {areaInfo.systemType} system
                        </p>
                      )}
                      {symptoms && (
                        <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded border">
                          {symptoms}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAreaClick(areaId)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-3"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
