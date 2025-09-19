"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogHeader } from "@/components/ui/dialog"
import { RotateCcw, Plus, Minus, AlertTriangle, Info, Maximize2, Settings, Eye, EyeOff, Activity, User } from "lucide-react"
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
  musculoskeletal: '#8B5CF6',
  cardiovascular: '#EF4444',
  respiratory: '#06B6D4',
  neurological: '#F59E0B',
  digestive: '#10B981',
  other: '#6B7280'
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

const bioDigitalModels = [
  {
    id: "male",
    name: "Male Anatomy",
    url: "https://human.biodigital.com/viewer/?id=6R9t&ui-anatomy-descriptions=true&ui-anatomy-pronunciations=true&ui-anatomy-labels=true&ui-audio=true&ui-chapter-list=false&ui-fullscreen=true&ui-help=true&ui-info=true&ui-label-list=true&ui-layers=true&ui-skin-layers=true&ui-loader=circle&ui-media-controls=full&ui-menu=true&ui-nav=true&ui-search=true&ui-tools=true&ui-tutorial=false&ui-undo=true&ui-whiteboard=true&initial.none=true&disable-scroll=false&uaid=MEHfu&paid=o_1651c1cb"
  },
  {
    id: "female",
    name: "Female Anatomy",
    url: "https://human.biodigital.com/viewer/?id=6RAG&ui-anatomy-descriptions=true&ui-anatomy-pronunciations=true&ui-anatomy-labels=true&ui-audio=true&ui-chapter-list=false&ui-fullscreen=true&ui-help=true&ui-info=true&ui-label-list=true&ui-layers=true&ui-skin-layers=true&ui-loader=circle&ui-media-controls=full&ui-menu=true&ui-nav=true&ui-search=true&ui-tools=true&ui-tutorial=false&ui-undo=true&ui-whiteboard=true&initial.none=true&disable-scroll=false&uaid=MEHos&paid=o_1651c1cb"
  }
]

export default function EnhancedBodyDiagram({ selectedAreas, onAreaSelect, selectedPatient, onAreaDetailsChange }: BodyDiagramProps) {
  const [view, setView] = useState<"front" | "back" | "3d">("front")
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
  const [selected3DModel, setSelected3DModel] = useState<string>("male")
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null)

  const handleAreaClick = (e: React.MouseEvent, areaId: string) => {
    e.stopPropagation()
    const newSelectedAreas = selectedAreas.includes(areaId)
      ? selectedAreas.filter((id) => id !== areaId)
      : [...selectedAreas, areaId]
    onAreaSelect(newSelectedAreas)
    setOpenPopoverId(areaId)
  }

  const updatePainIntensity = (areaId: string, intensity: number) => {
    setPainIntensity(prev => ({ ...prev, [areaId]: intensity }))
  }

  const updateAreaSymptoms = (areaId: string, symptoms: string) => {
    setAreaSymptoms(prev => ({ ...prev, [areaId]: symptoms }))
  }

  useEffect(() => {
    onAreaDetailsChange?.({ painIntensity, areaSymptoms })
  }, [painIntensity, areaSymptoms])

  const getAreaInfo = (areaId: string) => {
    const allAreas = [...detailedBodyAreas.front, ...detailedBodyAreas.back]
    return allAreas.find((area) => area.id === areaId)
  }

  const clearAllSelections = () => {
    onAreaSelect([])
    setPainIntensity({})
    setAreaSymptoms({})
    setOpenPopoverId(null)
  }

  const toggleAllSystems = (show: boolean) => {
    const systemsList = Object.keys(bodySystemColors) as Array<keyof typeof bodySystemColors>
    setShowSystems(Object.fromEntries(systemsList.map(s => [s, show])))
  }

  const getCircleRadius = (areaId: string) => {
    const intensity = painIntensity[areaId] || 0
    return 4 + (intensity / 10) * 2
  }

  const getCircleOpacity = (area: BodyArea) => {
    return showSystems[area.systemType] ? 1 : 0.3
  }

  const systemsList = Object.keys(bodySystemColors) as Array<keyof typeof bodySystemColors>

  const DiagramCanvas = () => (
    <div className="relative w-full h-[500px] bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-center">
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full max-w-[400px]"
        style={{ overflow: "visible" }}
      >
        {/* Body outline */}
        <defs>
          <linearGradient id="bodyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>
        </defs>

        {/* Enhanced body outline based on view */}
        {view === "front" ? (
          <g>
            <path
              d="M50 6 C48 6, 46 7, 45 8.5 C44 10, 43 11.5, 42.5 13 L41 18 C39.5 19.5, 38 21, 37 23 C35.5 25.5, 34 28, 33.5 31 L33 36 C32 37, 31 38.5, 31 41 L31 48 C31 52, 32 55, 34 57 L36 59 C37 61, 38 63, 39 65 L40 75 C40.5 80, 41 85, 42 89 C43 92, 45 94, 47 95 C48.5 95.5, 49.5 95.5, 50 95.5 C50.5 95.5, 51.5 95.5, 53 95 C55 94, 57 92, 58 89 C59 85, 59.5 80, 60 75 L61 65 C62 63, 63 61, 64 59 L66 57 C68 55, 69 52, 69 48 L69 41 C69 38.5, 68 37, 67 36 L66.5 31 C66 28, 64.5 25.5, 63 23 C62 21, 60.5 19.5, 59 18 L57.5 13 C57 11.5, 56 10, 55 8.5 C54 7, 52 6, 50 6 Z"
              fill="url(#bodyGradient)"
              stroke="#94a3b8"
              strokeWidth="1"
            />
            {/* Anatomical landmarks */}
            <circle cx="50" cy="12" r="0.8" fill="#cbd5e1" opacity="0.5" />
            <ellipse cx="50" cy="32" rx="8" ry="4" fill="none" stroke="#cbd5e1" strokeWidth="0.5" opacity="0.3" />
            <ellipse cx="50" cy="45" rx="6" ry="3" fill="none" stroke="#cbd5e1" strokeWidth="0.5" opacity="0.3" />
          </g>
        ) : view === "back" ? (
          <g>
            <path
              d="M50 6 C48 6, 46 7, 45 8.5 C44 10, 43 11.5, 42.5 13 L41 18 C39.5 19.5, 38 21, 37 23 C35.5 25.5, 34 28, 33.5 31 L33 36 C32 37, 31 38.5, 31 41 L31 48 C31 52, 32 55, 34 57 L36 59 C37 61, 38 63, 39 65 L40 75 C40.5 80, 41 85, 42 89 C43 92, 45 94, 47 95 C48.5 95.5, 49.5 95.5, 50 95.5 C50.5 95.5, 51.5 95.5, 53 95 C55 94, 57 92, 58 89 C59 85, 59.5 80, 60 75 L61 65 C62 63, 63 61, 64 59 L66 57 C68 55, 69 52, 69 48 L69 41 C69 38.5, 68 37, 67 36 L66.5 31 C66 28, 64.5 25.5, 63 23 C62 21, 60.5 19.5, 59 18 L57.5 13 C57 11.5, 56 10, 55 8.5 C54 7, 52 6, 50 6 Z"
              fill="url(#bodyGradient)"
              stroke="#94a3b8"
              strokeWidth="1"
            />
            {/* Spine indication */}
            <line x1="50" y1="18" x2="50" y2="58" stroke="#cbd5e1" strokeWidth="0.8" opacity="0.5" strokeDasharray="2,2" />
            {/* Shoulder blades */}
            <ellipse cx="42" cy="32" rx="3" ry="6" fill="none" stroke="#cbd5e1" strokeWidth="0.5" opacity="0.3" />
            <ellipse cx="58" cy="32" rx="3" ry="6" fill="none" stroke="#cbd5e1" strokeWidth="0.5" opacity="0.3" />
          </g>
        ) : null}

        {/* Clickable areas */}
        {view !== "3d" && detailedBodyAreas[view].map((area) => (
          <g key={area.id}>
            <Popover open={openPopoverId === area.id} onOpenChange={(open) => setOpenPopoverId(open ? area.id : null)}>
              <PopoverTrigger asChild>
                <g className="cursor-pointer">
                  {/* Selected area glow */}
                  {selectedAreas.includes(area.id) && (
                    <circle
                      cx={area.x}
                      cy={area.y}
                      r={getCircleRadius(area.id) + 3}
                      fill={bodySystemColors[area.systemType]}
                      opacity="0.2"
                      className="animate-pulse"
                    />
                  )}
                  {/* Main circle */}
                  <circle
                    cx={area.x}
                    cy={area.y}
                    r={getCircleRadius(area.id)}
                    className={cn(
                      "transition-all duration-200",
                      selectedPatient && "hover:scale-110"
                    )}
                    fill={selectedAreas.includes(area.id)
                      ? bodySystemColors[area.systemType]
                      : hoveredArea === area.id
                        ? bodySystemColors[area.systemType]
                        : "#ffffff"
                    }
                    stroke={bodySystemColors[area.systemType]}
                    strokeWidth={selectedAreas.includes(area.id) ? "2" : "1"}
                    opacity={getCircleOpacity(area)}
                    onMouseEnter={() => setHoveredArea(area.id)}
                    onMouseLeave={() => setHoveredArea(null)}
                    onClick={(e) => selectedPatient && handleAreaClick(e, area.id)}
                  />
                  {/* Pain intensity number */}
                  {painIntensity[area.id] > 0 && (
                    <text
                      x={area.x}
                      y={area.y + 1}
                      textAnchor="middle"
                      fontSize="3"
                      fill="#ffffff"
                      fontWeight="bold"
                      pointerEvents="none"
                    >
                      {painIntensity[area.id]}
                    </text>
                  )}
                </g>
              </PopoverTrigger>
              {selectedPatient && (
                <PopoverContent className="w-80 border border-slate-200" side="right">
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

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Pain Level (0-10)</Label>
                      <Slider
                        value={[painIntensity[area.id] || 0]}
                        onValueChange={(value) => updatePainIntensity(area.id, value[0])}
                        max={10}
                        step={1}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>None</span>
                        <span className="font-semibold text-base">{painIntensity[area.id] || 0}</span>
                        <span>Severe</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Symptoms</Label>
                      <Textarea
                        placeholder="Describe pain type, duration, triggers..."
                        value={areaSymptoms[area.id] || ""}
                        onChange={(e) => updateAreaSymptoms(area.id, e.target.value)}
                        className="min-h-[80px] resize-none border-slate-200"
                      />
                    </div>

                    {area.commonConditions && area.commonConditions.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-sm flex items-center gap-1 font-medium">
                          <Info className="h-3 w-3" />
                          Common conditions
                        </Label>
                        <div className="flex flex-wrap gap-1">
                          {area.commonConditions.map((condition) => (
                            <Badge key={condition} variant="outline" className="text-xs border-slate-200">
                              {condition}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <Button
                      size="sm"
                      variant={selectedAreas.includes(area.id) ? "destructive" : "default"}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleAreaClick(e, area.id)
                        setOpenPopoverId(null)
                      }}
                      className="w-full"
                    >
                      {selectedAreas.includes(area.id) ? (
                        <>
                          <Minus className="h-3 w-3 mr-1" />
                          Remove Selection
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3 mr-1" />
                          Mark Area
                        </>
                      )}
                    </Button>
                  </div>
                </PopoverContent>
              )}
            </Popover>
          </g>
        ))}
      </svg>
    </div>
  )

  return (
    <Card className="border border-slate-200 bg-white">
      <CardHeader className="bg-slate-50 border-b border-slate-200">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-slate-700" />
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Body Diagram</h3>
              {selectedPatient && (
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedPatient.name || 'Patient'} • {selectedAreas.length} areas selected
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectedAreas.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllSelections}
                className="h-8 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
              >
                <RotateCcw className="h-3 w-3 mr-1" />
                Clear
              </Button>
            )}
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 border-slate-200"
                >
                  <Maximize2 className="h-3 w-3 mr-1" />
                  Expand
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[90vw] max-h-[90vh] overflow-auto">
                <DialogHeader>
                  <DialogTitle>Body Diagram - Full View</DialogTitle>
                </DialogHeader>
                <div className="mt-4">
                  <Tabs value={view} onValueChange={(v) => setView(v as any)} className="w-full">
                    <TabsList className="grid grid-cols-3 w-full bg-slate-100">
                      <TabsTrigger value="front" className="data-[state=active]:bg-white">Front</TabsTrigger>
                      <TabsTrigger value="back" className="data-[state=active]:bg-white">Back</TabsTrigger>
                      <TabsTrigger value="3d" className="data-[state=active]:bg-white">3D Model</TabsTrigger>
                    </TabsList>
                    <TabsContent value="front" className="mt-4">
                      <div className="h-[70vh] flex items-center justify-center">
                        <DiagramCanvas />
                      </div>
                    </TabsContent>
                    <TabsContent value="back" className="mt-4">
                      <div className="h-[70vh] flex items-center justify-center">
                        <DiagramCanvas />
                      </div>
                    </TabsContent>
                    <TabsContent value="3d" className="mt-4">
                      <div className="space-y-4">
                        <div className="flex gap-2">
                          {bioDigitalModels.map((model) => (
                            <Button
                              key={model.id}
                              variant={selected3DModel === model.id ? "default" : "outline"}
                              size="sm"
                              onClick={() => setSelected3DModel(model.id)}
                              className="flex items-center gap-2"
                            >
                              <User className="h-3 w-3" />
                              {model.name}
                            </Button>
                          ))}
                        </div>
                        <div className="h-[65vh] border border-slate-200 rounded-lg overflow-hidden">
                          <iframe
                            frameBorder="0"
                            style={{ width: '100%', height: '100%' }}
                            allowFullScreen={true}
                            loading="lazy"
                            src={bioDigitalModels.find(m => m.id === selected3DModel)?.url}
                          />
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-4 space-y-4">
        {!selectedPatient && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <p className="text-sm text-amber-800">Select a patient to use the body diagram</p>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">Body Systems</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 border-slate-200">
                  <Settings className="h-3 w-3 mr-1" />
                  Filter
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 border-slate-200">
                <DropdownMenuLabel>Visibility</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={systemsList.every(s => showSystems[s])}
                  onCheckedChange={(checked) => toggleAllSystems(!!checked)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Show All
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={systemsList.every(s => !showSystems[s])}
                  onCheckedChange={(checked) => toggleAllSystems(!checked)}
                >
                  <EyeOff className="h-4 w-4 mr-2" />
                  Hide All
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
                        className="w-3 h-3 rounded-full"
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

        <Tabs value={view} onValueChange={(v) => setView(v as any)}>
          <TabsList className="grid w-full grid-cols-3 bg-slate-100">
            <TabsTrigger value="front" className="data-[state=active]:bg-white">
              Front View
            </TabsTrigger>
            <TabsTrigger value="back" className="data-[state=active]:bg-white">
              Back View
            </TabsTrigger>
            <TabsTrigger value="3d" className="data-[state=active]:bg-white">
              3D Model
            </TabsTrigger>
          </TabsList>

          <TabsContent value="front" className="mt-4">
            <DiagramCanvas />
          </TabsContent>
          <TabsContent value="back" className="mt-4">
            <DiagramCanvas />
          </TabsContent>
          <TabsContent value="3d" className="mt-4">
            <div className="space-y-4">
              <div className="flex gap-2">
                {bioDigitalModels.map((model) => (
                  <Button
                    key={model.id}
                    variant={selected3DModel === model.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelected3DModel(model.id)}
                    className="flex items-center gap-2"
                  >
                    <User className="h-3 w-3" />
                    {model.name}
                  </Button>
                ))}
              </div>
              <div className="h-[500px] border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                <iframe
                  frameBorder="0"
                  style={{ width: '100%', height: '100%' }}
                  allowFullScreen={true}
                  loading="lazy"
                  src={bioDigitalModels.find(m => m.id === selected3DModel)?.url}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {selectedAreas.length > 0 && (
          <div className="space-y-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Selected Areas ({selectedAreas.length})</h3>
              <span className="text-xs text-slate-600">
                Total pain: {Object.values(painIntensity).reduce((sum, val) => sum + val, 0)}
              </span>
            </div>
            <div className="space-y-2">
              {selectedAreas.map((areaId) => {
                const areaInfo = getAreaInfo(areaId)
                const intensity = painIntensity[areaId]
                const symptoms = areaSymptoms[areaId]

                return (
                  <div key={areaId} className="flex items-start justify-between p-3 bg-white rounded border border-slate-200">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: areaInfo ? bodySystemColors[areaInfo.systemType] : '#6B7280' }}
                        />
                        <span className="font-medium text-sm">{areaInfo?.name}</span>
                        {intensity && intensity > 0 && (
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs",
                              intensity <= 3 && "text-green-700 border-green-300",
                              intensity > 3 && intensity <= 6 && "text-amber-700 border-amber-300",
                              intensity > 6 && "text-red-700 border-red-300"
                            )}
                          >
                            {intensity}/10
                          </Badge>
                        )}
                      </div>
                      {symptoms && (
                        <p className="text-xs text-slate-600 mt-1">{symptoms}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAreaClick(new MouseEvent('click') as any, areaId)}
                      className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Minus className="h-3 w-3" />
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