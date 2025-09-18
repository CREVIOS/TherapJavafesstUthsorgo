// "use client"

// import { useState } from "react"
// import { Button } from "@/components/ui/button"
// import { Badge } from "@/components/ui/badge"
// import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

// interface BodyDiagramProps {
//   selectedAreas: string[]
//   onAreaSelect: (areas: string[]) => void
// }

// export function BodyDiagram({ selectedAreas, onAreaSelect }: BodyDiagramProps) {
//   const [view, setView] = useState<"front" | "back">("front")

//   const bodyAreas = {
//     front: [
//       { id: "head", name: "Head", x: 50, y: 10 },
//       { id: "neck", name: "Neck", x: 50, y: 18 },
//       { id: "chest", name: "Chest", x: 50, y: 30 },
//       { id: "abdomen", name: "Abdomen", x: 50, y: 45 },
//       { id: "left-arm", name: "Left Arm", x: 25, y: 35 },
//       { id: "right-arm", name: "Right Arm", x: 75, y: 35 },
//       { id: "left-leg", name: "Left Leg", x: 40, y: 70 },
//       { id: "right-leg", name: "Right Leg", x: 60, y: 70 },
//     ],
//     back: [
//       { id: "head-back", name: "Head (Back)", x: 50, y: 10 },
//       { id: "neck-back", name: "Neck (Back)", x: 50, y: 18 },
//       { id: "upper-back", name: "Upper Back", x: 50, y: 30 },
//       { id: "lower-back", name: "Lower Back", x: 50, y: 45 },
//       { id: "left-arm-back", name: "Left Arm (Back)", x: 25, y: 35 },
//       { id: "right-arm-back", name: "Right Arm (Back)", x: 75, y: 35 },
//       { id: "left-leg-back", name: "Left Leg (Back)", x: 40, y: 70 },
//       { id: "right-leg-back", name: "Right Leg (Back)", x: 60, y: 70 },
//     ],
//   }

//   const handleAreaClick = (areaId: string) => {
//     const newSelectedAreas = selectedAreas.includes(areaId)
//       ? selectedAreas.filter((id) => id !== areaId)
//       : [...selectedAreas, areaId]
//     onAreaSelect(newSelectedAreas)
//   }

//   const getAreaName = (areaId: string) => {
//     const allAreas = [...bodyAreas.front, ...bodyAreas.back]
//     return allAreas.find((area) => area.id === areaId)?.name || areaId
//   }

//   return (
//     <div className="space-y-4">
//       {/* View Toggle */}
//       <div className="flex justify-center">
//         <div className="flex bg-gray-100 rounded-lg p-1">
//           <Button variant={view === "front" ? "default" : "ghost"} size="sm" onClick={() => setView("front")}>
//             Front View
//           </Button>
//           <Button variant={view === "back" ? "default" : "ghost"} size="sm" onClick={() => setView("back")}>
//             Back View
//           </Button>
//         </div>
//       </div>

//       {/* Body Diagram */}
//       <div className="flex justify-center">
//         <div className="relative w-64 h-96 bg-gray-50 rounded-lg border-2 border-gray-200">
//           <svg viewBox="0 0 100 100" className="w-full h-full" style={{ overflow: "visible" }}>
//             {/* Simple body outline */}
//             <path
//               d="M50 5 C45 5, 40 10, 40 15 L40 25 C35 25, 30 30, 30 35 L30 50 C30 55, 35 60, 40 60 L40 85 C40 90, 45 95, 50 95 C55 95, 60 90, 60 85 L60 60 C65 60, 70 55, 70 50 L70 35 C70 30, 65 25, 60 25 L60 15 C60 10, 55 5, 50 5 Z"
//               fill="none"
//               stroke="#e5e7eb"
//               strokeWidth="1"
//             />

//             {/* Clickable areas */}
//             {bodyAreas[view].map((area) => (
//               <Popover key={area.id}>
//                 <PopoverTrigger asChild>
//                   <circle
//                     cx={area.x}
//                     cy={area.y}
//                     r="4"
//                     className={`cursor-pointer transition-colors ${
//                       selectedAreas.includes(area.id)
//                         ? "fill-red-500 stroke-red-600"
//                         : "fill-blue-500 stroke-blue-600 hover:fill-blue-600"
//                     }`}
//                     onClick={() => handleAreaClick(area.id)}
//                   />
//                 </PopoverTrigger>
//                 <PopoverContent className="w-48">
//                   <div className="space-y-2">
//                     <h4 className="font-medium">{area.name}</h4>
//                     <p className="text-sm text-muted-foreground">
//                       Click to {selectedAreas.includes(area.id) ? "remove" : "mark"} this area
//                     </p>
//                     <Button
//                       size="sm"
//                       variant={selectedAreas.includes(area.id) ? "destructive" : "default"}
//                       onClick={() => handleAreaClick(area.id)}
//                       className="w-full"
//                     >
//                       {selectedAreas.includes(area.id) ? "Remove" : "Mark Area"}
//                     </Button>
//                   </div>
//                 </PopoverContent>
//               </Popover>
//             ))}
//           </svg>
//         </div>
//       </div>

//       {/* Selected Areas */}
//       {selectedAreas.length > 0 && (
//         <div className="space-y-2">
//           <p className="text-sm font-medium">Selected areas:</p>
//           <div className="flex flex-wrap gap-2">
//             {selectedAreas.map((areaId) => (
//               <Badge
//                 key={areaId}
//                 variant="secondary"
//                 className="cursor-pointer"
//                 onClick={() => handleAreaClick(areaId)}
//               >
//                 {getAreaName(areaId)} ×
//               </Badge>
//             ))}
//           </div>
//         </div>
//       )}
//     </div>
//   )
// }
