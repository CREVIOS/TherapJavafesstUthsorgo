"use client"

import { useState, useCallback, useEffect } from "react"
import { motion, AnimatePresence, PanInfo } from "framer-motion"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Sparkles,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle,
  XCircle,
  Brain,
  Shuffle,
  Loader2,
  RefreshCcw,
} from "lucide-react"
import { DoctorLayout } from "@/components/layout/doctor-layout"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface Flashcard {
  id: string
  question: string
  answer: string
  category: string
  difficulty: "easy" | "medium" | "hard"
  tags: string[]
  mastered: boolean
}

const mockFlashcards: Flashcard[] = [
  {
    id: "1",
    question: "What is the first-line treatment for Type 2 Diabetes?",
    answer:
      "Metformin remains first-line for Type 2 Diabetes. Begin at 500 mg once daily with meals and titrate every 1–2 weeks toward 1,000 mg twice daily as tolerated to minimize GI effects.",
    category: "Endocrinology",
    difficulty: "easy",
    tags: ["diabetes", "pharmacology"],
    mastered: false,
  },
  {
    id: "2",
    question: "List the diagnostic criteria for metabolic syndrome.",
    answer:
      "Meet ≥3 of the following: abdominal obesity, triglycerides ≥150 mg/dL, HDL <40 mg/dL (men) or <50 mg/dL (women), BP ≥130/85 mmHg, fasting glucose ≥100 mg/dL.",
    category: "Cardiology",
    difficulty: "medium",
    tags: ["metabolic syndrome", "diagnosis"],
    mastered: false,
  },
  {
    id: "3",
    question: "What imaging is preferred for suspected pulmonary embolism in pregnancy?",
    answer:
      "Ventilation–perfusion (V/Q) scan is first-line when the chest X-ray is normal. CT pulmonary angiography is preferred if the chest X-ray is abnormal or the V/Q scan is nondiagnostic.",
    category: "Pulmonology",
    difficulty: "hard",
    tags: ["imaging", "pregnancy"],
    mastered: false,
  },
]

const cardVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 120 : -120,
    opacity: 0,
    scale: 0.9,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 120 : -120,
    opacity: 0,
    scale: 0.9,
  }),
}

const cloneCards = (deck: Flashcard[]) => deck.map((card) => ({ ...card, mastered: false }))

const prebuiltDecks: {
  id: string
  name: string
  description: string
  cards: Flashcard[]
}[] = [
  {
    id: "cardiology",
    name: "Cardiology",
    description: "High-yield cardiology essentials",
    cards: [
      {
        id: "c1",
        question: "What are the diagnostic criteria for acute pericarditis?",
        answer: "2 of 4 criteria:\n• Chest pain (sharp, pleuritic, relieved by leaning forward)\n• Pericardial friction rub\n• ECG: Diffuse ST elevation with PR depression\n• Pericardial effusion",
        category: "Cardiology",
        difficulty: "medium",
        tags: ["pericarditis", "diagnosis"],
        mastered: false
      },
      {
        id: "c2",
        question: "First-line therapy for HFrEF?",
        answer: "Quadruple therapy:\n• ACEi/ARB/ARNI\n• Beta-blocker (carvedilol, bisoprolol, metoprolol)\n• MRA (spironolactone/eplerenone)\n• SGLT2 inhibitor (dapagliflozin/empagliflozin)",
        category: "Cardiology",
        difficulty: "easy",
        tags: ["heart failure", "treatment"],
        mastered: false
      },
      {
        id: "c3",
        question: "CHA₂DS₂-VASc scoring for AFib?",
        answer: "C: CHF/LV dysfunction (1)\nH: Hypertension (1)\nA₂: Age ≥75 (2)\nD: Diabetes (1)\nS₂: Stroke/TIA/TE (2)\nV: Vascular disease (1)\nA: Age 65-74 (1)\nSc: Sex category female (1)\n\nScore ≥2 men, ≥3 women: anticoagulate",
        category: "Cardiology",
        difficulty: "medium",
        tags: ["atrial fibrillation", "scoring"],
        mastered: false
      },
      {
        id: "c4",
        question: "STEMI criteria on ECG?",
        answer: "ST elevation at J point:\n• ≥2 contiguous leads\n• ≥2mm in men V2-V3\n• ≥1.5mm in women V2-V3\n• ≥1mm in other leads\n\nOR new LBBB",
        category: "Cardiology",
        difficulty: "medium",
        tags: ["STEMI", "ECG"],
        mastered: false
      },
      {
        id: "c5",
        question: "Duke criteria for endocarditis?",
        answer: "Major criteria:\n• 2 positive blood cultures\n• Echo evidence (vegetation, abscess, dehiscence)\n\nMinor criteria:\n• Predisposition\n• Fever >38°C\n• Vascular phenomena\n• Immunologic phenomena\n• Microbiologic evidence\n\nDefinite: 2 major OR 1 major + 3 minor OR 5 minor",
        category: "Cardiology",
        difficulty: "hard",
        tags: ["endocarditis", "criteria"],
        mastered: false
      },
      {
        id: "c6",
        question: "Hypertensive emergency vs urgency?",
        answer: "Emergency:\n• SBP >180 or DBP >120 WITH end-organ damage\n• IV antihypertensives\n• Reduce BP by 10-20% in first hour\n\nUrgency:\n• SBP >180 or DBP >120 WITHOUT end-organ damage\n• Oral antihypertensives\n• Reduce BP gradually over 24-48h",
        category: "Cardiology",
        difficulty: "medium",
        tags: ["hypertension", "emergency"],
        mastered: false
      },
      {
        id: "c7",
        question: "Wells criteria for PE?",
        answer: "• Clinical signs DVT: 3 points\n• PE likely diagnosis: 3 points\n• HR >100: 1.5 points\n• Immobilization/surgery: 1.5 points\n• Previous DVT/PE: 1.5 points\n• Hemoptysis: 1 point\n• Malignancy: 1 point\n\n>6: High risk\n2-6: Moderate\n<2: Low risk",
        category: "Cardiology",
        difficulty: "medium",
        tags: ["PE", "scoring"],
        mastered: false
      },
      {
        id: "c8",
        question: "TIMI risk score components?",
        answer: "• Age ≥65: 1 point\n• ≥3 CAD risk factors: 1 point\n• Known CAD (≥50% stenosis): 1 point\n• ASA use in past 7 days: 1 point\n• Severe angina (≥2 episodes/24h): 1 point\n• ST changes ≥0.5mm: 1 point\n• Positive cardiac marker: 1 point\n\nScore 0-2: Low, 3-4: Intermediate, 5-7: High risk",
        category: "Cardiology",
        difficulty: "hard",
        tags: ["ACS", "risk stratification"],
        mastered: false
      }
    ]
  },
  {
    id: "endocrinology",
    name: "Endocrinology",
    description: "Endocrine care essentials",
    cards: [
      {
        id: "e1",
        question: "First-line treatment for Type 2 Diabetes?",
        answer: "Metformin 500mg daily, titrate to 1000mg BID\n\nContraindications:\n• eGFR <30\n• Acute illness\n• Contrast exposure\n\nSide effects: GI upset, B12 deficiency, lactic acidosis (rare)",
        category: "Endocrinology",
        difficulty: "easy",
        tags: ["diabetes", "pharmacology"],
        mastered: false
      },
      {
        id: "e2",
        question: "Diagnostic criteria for diabetes?",
        answer: "Any of:\n• A1C ≥6.5%\n• Fasting glucose ≥126 mg/dL\n• 2-hour OGTT ≥200 mg/dL\n• Random glucose ≥200 mg/dL with symptoms\n\n*Confirm with repeat testing unless unequivocal hyperglycemia",
        category: "Endocrinology",
        difficulty: "easy",
        tags: ["diabetes", "diagnosis"],
        mastered: false
      },
      {
        id: "e3",
        question: "DKA management priorities?",
        answer: "1. Fluids: NS 15-20 mL/kg/hr initially\n2. Insulin: 0.1 units/kg/hr infusion\n3. Potassium: Replace if <5.3 mEq/L\n4. Monitor: Glucose hourly, BMP q2-4h\n5. Anion gap closure before stopping insulin\n6. Overlap SubQ insulin 2 hours before stopping IV",
        category: "Endocrinology",
        difficulty: "medium",
        tags: ["DKA", "emergency"],
        mastered: false
      },
      {
        id: "e4",
        question: "Thyroid function interpretation?",
        answer: "Primary hypothyroid: ↑TSH, ↓T4\nSubclinical hypothyroid: ↑TSH, normal T4\nPrimary hyperthyroid: ↓TSH, ↑T4/T3\nSubclinical hyperthyroid: ↓TSH, normal T4/T3\nCentral hypothyroid: ↓TSH, ↓T4\nThyroiditis: Variable TSH, ↑T4 → ↓T4",
        category: "Endocrinology",
        difficulty: "medium",
        tags: ["thyroid", "interpretation"],
        mastered: false
      },
      {
        id: "e5",
        question: "Cushing's syndrome screening?",
        answer: "Initial tests (need 2 abnormal):\n• 24h urine free cortisol (>2x ULN)\n• Late-night salivary cortisol\n• 1mg overnight dexamethasone suppression (cortisol >1.8 µg/dL)\n\nIf positive → confirm → localize (ACTH, imaging)",
        category: "Endocrinology",
        difficulty: "hard",
        tags: ["Cushing's", "screening"],
        mastered: false
      },
      {
        id: "e6",
        question: "Adrenal crisis management?",
        answer: "IMMEDIATE:\n• Hydrocortisone 100mg IV stat\n• NS fluid resuscitation\n• Dextrose if hypoglycemic\n\nContinue:\n• Hydrocortisone 50mg IV q6h\n• Taper as clinically improves\n• Search for precipitant\n• Patient education on stress dosing",
        category: "Endocrinology",
        difficulty: "medium",
        tags: ["adrenal", "emergency"],
        mastered: false
      },
      {
        id: "e7",
        question: "PCOS diagnostic criteria?",
        answer: "Rotterdam criteria (2 of 3):\n• Oligoovulation/anovulation\n• Clinical/biochemical hyperandrogenism\n• Polycystic ovaries on ultrasound\n\nExclude: thyroid disease, hyperprolactinemia, CAH\n\nTreatment: OCPs, metformin, spironolactone",
        category: "Endocrinology",
        difficulty: "medium",
        tags: ["PCOS", "diagnosis"],
        mastered: false
      },
      {
        id: "e8",
        question: "Hypercalcemia differential?",
        answer: "PTH-dependent:\n• Primary hyperparathyroidism (most common outpatient)\n• FHH\n• Lithium\n\nPTH-independent:\n• Malignancy (most common inpatient)\n• Vitamin D intoxication\n• Granulomatous disease\n• Immobilization\n• Milk-alkali syndrome",
        category: "Endocrinology",
        difficulty: "medium",
        tags: ["calcium", "differential"],
        mastered: false
      }
    ]
  },
  {
    id: "pulmonology",
    name: "Pulmonology",
    description: "Pulmonary medicine essentials",
    cards: [
      {
        id: "p1",
        question: "COPD GOLD staging?",
        answer: "Based on FEV1 % predicted:\n• GOLD 1 (mild): ≥80%\n• GOLD 2 (moderate): 50-79%\n• GOLD 3 (severe): 30-49%\n• GOLD 4 (very severe): <30%\n\nPlus symptom assessment (CAT/mMRC) and exacerbation history for ABCD groups",
        category: "Pulmonology",
        difficulty: "medium",
        tags: ["COPD", "staging"],
        mastered: false
      },
      {
        id: "p2",
        question: "Asthma stepwise therapy?",
        answer: "Step 1: PRN SABA\nStep 2: Low-dose ICS\nStep 3: Low-dose ICS/LABA\nStep 4: Medium-dose ICS/LABA\nStep 5: High-dose ICS/LABA + LAMA or anti-IgE\nStep 6: High-dose ICS/LABA + oral steroids\n\nStep down if controlled ≥3 months",
        category: "Pulmonology",
        difficulty: "medium",
        tags: ["asthma", "treatment"],
        mastered: false
      },
      {
        id: "p3",
        question: "Light's criteria for exudative effusion?",
        answer: "Exudate if ANY:\n• Pleural/serum protein >0.5\n• Pleural/serum LDH >0.6\n• Pleural LDH >2/3 upper limit normal serum LDH\n\nAdditional: cholesterol >45, glucose <60, pH <7.30 suggest complicated effusion",
        category: "Pulmonology",
        difficulty: "medium",
        tags: ["pleural effusion", "criteria"],
        mastered: false
      },
      {
        id: "p4",
        question: "Berlin criteria for ARDS?",
        answer: "• Timing: Within 1 week of insult\n• Imaging: Bilateral opacities\n• Not fully explained by effusions/collapse/nodules\n• Not fully explained by cardiac failure\n• P/F ratio:\n  - Mild: 200-300\n  - Moderate: 100-200\n  - Severe: <100\n(with PEEP ≥5)",
        category: "Pulmonology",
        difficulty: "hard",
        tags: ["ARDS", "criteria"],
        mastered: false
      },
      {
        id: "p5",
        question: "CURB-65 pneumonia severity?",
        answer: "C: Confusion\nU: Urea >7 mmol/L (BUN >19)\nR: Respiratory rate ≥30\nB: BP <90 systolic or ≤60 diastolic\n65: Age ≥65\n\n0-1: Outpatient\n2: Admit\n3-5: ICU consideration",
        category: "Pulmonology",
        difficulty: "easy",
        tags: ["pneumonia", "scoring"],
        mastered: false
      },
      {
        id: "p6",
        question: "Ventilator settings for ARDS?",
        answer: "Low tidal volume strategy:\n• TV: 4-6 mL/kg PBW\n• Plateau pressure <30 cmH₂O\n• PEEP per ARDSnet table\n• FiO2 to maintain SpO2 88-95%\n• Permissive hypercapnia OK\n• Consider prone positioning if P/F <150",
        category: "Pulmonology",
        difficulty: "hard",
        tags: ["ARDS", "ventilation"],
        mastered: false
      },
      {
        id: "p7",
        question: "PE anticoagulation duration?",
        answer: "Provoked (reversible risk): 3 months\n\nUnprovoked:\n• First episode: ≥3 months, consider indefinite\n• Recurrent: Indefinite\n\nCancer-associated: DOAC or LMWH ≥6 months, continue while cancer active\n\nConsider D-dimer after completion to guide",
        category: "Pulmonology",
        difficulty: "medium",
        tags: ["PE", "anticoagulation"],
        mastered: false
      }
    ]
  },
  {
    id: "nephrology",
    name: "Nephrology",
    description: "Kidney disease essentials",
    cards: [
      {
        id: "n1",
        question: "KDIGO CKD staging?",
        answer: "By eGFR (mL/min/1.73m²):\n• G1: ≥90 (normal)\n• G2: 60-89 (mild ↓)\n• G3a: 45-59 (mild-moderate ↓)\n• G3b: 30-44 (moderate-severe ↓)\n• G4: 15-29 (severe ↓)\n• G5: <15 (kidney failure)\n\nPlus albuminuria staging (A1-A3)",
        category: "Nephrology",
        difficulty: "medium",
        tags: ["CKD", "staging"],
        mastered: false
      },
      {
        id: "n2",
        question: "AKI definition and staging?",
        answer: "Definition: Cr ↑≥0.3 in 48h OR ≥1.5x baseline in 7d\n\nStaging:\n• Stage 1: Cr 1.5-1.9x baseline or ↑≥0.3\n• Stage 2: Cr 2-2.9x baseline\n• Stage 3: Cr ≥3x baseline or ≥4.0 or RRT\n\nUrine output criteria also apply",
        category: "Nephrology",
        difficulty: "medium",
        tags: ["AKI", "staging"],
        mastered: false
      },
      {
        id: "n3",
        question: "Prerenal vs ATN urinalysis?",
        answer: "Prerenal:\n• BUN/Cr >20:1\n• FENa <1%\n• Urine Na <20\n• Bland sediment\n• Urine osm >500\n\nATN:\n• BUN/Cr <20:1\n• FENa >2%\n• Urine Na >40\n• Muddy brown casts\n• Urine osm <350",
        category: "Nephrology",
        difficulty: "medium",
        tags: ["AKI", "diagnosis"],
        mastered: false
      },
      {
        id: "n4",
        question: "Hyperkalemia management?",
        answer: "Stabilize: Calcium gluconate 10% 10mL IV\n\nShift:\n• Insulin 10U + D50\n• Albuterol nebulized\n• Bicarb if acidotic\n\nRemove:\n• Kayexalate\n• Loop diuretics\n• Dialysis if severe\n\nMonitor ECG throughout",
        category: "Nephrology",
        difficulty: "easy",
        tags: ["hyperkalemia", "emergency"],
        mastered: false
      },
      {
        id: "n5",
        question: "Nephrotic vs nephritic syndrome?",
        answer: "Nephrotic:\n• Proteinuria >3.5g/day\n• Hypoalbuminemia\n• Edema\n• Hyperlipidemia\n• Causes: MCD, FSGS, MN, diabetic\n\nNephritic:\n• Hematuria with RBC casts\n• Proteinuria <3.5g/day\n• HTN\n• ↓GFR\n• Causes: Post-strep GN, IgA, lupus",
        category: "Nephrology",
        difficulty: "medium",
        tags: ["glomerular", "syndromes"],
        mastered: false
      },
      {
        id: "n6",
        question: "Contrast nephropathy prevention?",
        answer: "Risk factors: CKD, DM, CHF, age >75, hypotension\n\nPrevention:\n• IV isotonic fluids (1-1.5 mL/kg/hr × 12h pre/post)\n• Hold nephrotoxins\n• Minimize contrast volume\n• Consider iso-osmolar contrast\n\nNOT proven: NAC, bicarb",
        category: "Nephrology",
        difficulty: "medium",
        tags: ["contrast", "prevention"],
        mastered: false
      },
      {
        id: "n7",
        question: "Dialysis indications (AEIOU)?",
        answer: "A: Acidosis (refractory, pH <7.1)\nE: Electrolytes (K >6.5 or refractory)\nI: Intoxication (methanol, ethylene glycol, lithium)\nO: Overload (volume refractory to diuretics)\nU: Uremia (pericarditis, encephalopathy, bleeding)",
        category: "Nephrology",
        difficulty: "easy",
        tags: ["dialysis", "indications"],
        mastered: false
      }
    ]
  },
  {
    id: "gastroenterology",
    name: "Gastroenterology",
    description: "GI and hepatology essentials",
    cards: [
      {
        id: "g1",
        question: "Child-Pugh scoring for cirrhosis?",
        answer: "Parameters (1-3 points each):\n• Bilirubin: <2, 2-3, >3\n• Albumin: >3.5, 2.8-3.5, <2.8\n• INR: <1.7, 1.7-2.3, >2.3\n• Ascites: None, Mild, Moderate\n• Encephalopathy: None, I-II, III-IV\n\nClass A: 5-6, B: 7-9, C: 10-15",
        category: "Gastroenterology",
        difficulty: "medium",
        tags: ["cirrhosis", "scoring"],
        mastered: false
      },
      {
        id: "g2",
        question: "Upper GI bleed management?",
        answer: "1. Two large-bore IVs\n2. Type & cross\n3. PPI bolus + infusion\n4. Octreotide if variceal suspected\n5. Antibiotics if cirrhotic\n6. Target Hgb >7 (>8 if cardiac)\n7. Correct coagulopathy\n8. EGD within 24h (12h if high risk)",
        category: "Gastroenterology",
        difficulty: "medium",
        tags: ["GI bleed", "management"],
        mastered: false
      },
      {
        id: "g3",
        question: "Rome IV criteria for IBS?",
        answer: "Recurrent abdominal pain ≥1 day/week for 3 months with ≥2:\n• Related to defecation\n• Change in stool frequency\n• Change in stool form\n\nSymptom onset ≥6 months ago\n\nSubtypes: IBS-C, IBS-D, IBS-M, IBS-U",
        category: "Gastroenterology",
        difficulty: "medium",
        tags: ["IBS", "criteria"],
        mastered: false
      },
      {
        id: "g4",
        question: "Acute pancreatitis severity (Ranson)?",
        answer: "Admission: GA LAW\n• Glucose >200\n• Age >55\n• LDH >350\n• AST >250\n• WBC >16k\n\n48 hours: C HOBBS\n• Ca <8\n• Hct drop >10%\n• O2 <60\n• BUN increase >5\n• Base deficit >4\n• Sequestration >6L\n\n≥3 = severe",
        category: "Gastroenterology",
        difficulty: "hard",
        tags: ["pancreatitis", "scoring"],
        mastered: false
      },
      {
        id: "g5",
        question: "H. pylori treatment regimens?",
        answer: "First-line (14 days):\n• Clarithromycin triple: PPI + clarithro + amox\n• Bismuth quad: PPI + bismuth + tetracycline + metro\n\nSalvage:\n• Levofloxacin triple: PPI + levo + amox\n• Rifabutin triple: PPI + rifabutin + amox\n\nConfirm eradication 4 weeks post-treatment",
        category: "Gastroenterology",
        difficulty: "medium",
        tags: ["H. pylori", "treatment"],
        mastered: false
      },
      {
        id: "g6",
        question: "Hepatitis B serology interpretation?",
        answer: "Acute: HBsAg+, IgM anti-HBc+\nChronic: HBsAg+ >6mo, IgG anti-HBc+\nResolved: Anti-HBs+, IgG anti-HBc+\nVaccinated: Anti-HBs+ only\nWindow: IgM anti-HBc+ only\n\nHBeAg+: High infectivity\nAnti-HBe+: Lower infectivity",
        category: "Gastroenterology",
        difficulty: "hard",
        tags: ["hepatitis B", "serology"],
        mastered: false
      },
      {
        id: "g7",
        question: "MELD score components?",
        answer: "MELD = 3.78×ln(bilirubin) + 11.2×ln(INR) + 9.57×ln(creatinine) + 6.43\n\nRange 6-40\n• <10: 1.9% 3-month mortality\n• 10-19: 6% mortality\n• 20-29: 19.6% mortality\n• 30-39: 52.6% mortality\n• ≥40: 71.3% mortality",
        category: "Gastroenterology",
        difficulty: "hard",
        tags: ["MELD", "transplant"],
        mastered: false
      }
    ]
  }
]

export default function StudyPage() {
  const [cards, setCards] = useState<Flashcard[]>(() => cloneCards(mockFlashcards))
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [direction, setDirection] = useState(0)
  const [newCardPrompt, setNewCardPrompt] = useState("")
  const [newCardCategory, setNewCardCategory] = useState("General Medicine")
  const [newCardDifficulty, setNewCardDifficulty] = useState<Flashcard["difficulty"]>("medium")
  const [isGeneratingCard, setIsGeneratingCard] = useState(false)
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false)
  const [activeDeckId, setActiveDeckId] = useState<string>("core")

  const cardCount = cards.length
  const currentCard = cardCount > 0 ? cards[currentIndex % cardCount] : null
  const progress = cardCount > 0 ? ((currentIndex + 1) / cardCount) * 100 : 0

  const markCard = useCallback(
    (isMastered: boolean) => {
      if (!currentCard) return
      setCards((prev) =>
        prev.map((card) =>
          card.id === currentCard.id ? { ...card, mastered: isMastered || card.mastered } : card
        )
      )
    },
    [currentCard]
  )

  const nextCard = useCallback(() => {
    if (cardCount === 0) return
    setDirection(1)
    setIsFlipped(false)
    setCurrentIndex((prev) => (prev + 1) % cardCount)
  }, [cardCount])

  const prevCard = useCallback(() => {
    if (cardCount === 0) return
    setDirection(-1)
    setIsFlipped(false)
    setCurrentIndex((prev) => (prev - 1 + cardCount) % cardCount)
  }, [cardCount])

  const handleFlip = useCallback(() => {
    if (!currentCard) return
    setIsFlipped((prev) => !prev)
  }, [currentCard])

  const handleCorrect = useCallback(() => {
    markCard(true)
    nextCard()
  }, [markCard, nextCard])

  const handleIncorrect = useCallback(() => {
    markCard(false)
    nextCard()
  }, [markCard, nextCard])

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 90) {
      handleCorrect()
    } else if (info.offset.x < -90) {
      handleIncorrect()
    }
  }

  const shuffleCards = () => {
    if (cardCount === 0) return
    const shuffled = [...cards].sort(() => Math.random() - 0.5)
    setCards(shuffled)
    setCurrentIndex(0)
    setIsFlipped(false)
  }

  const handleGenerateCard = () => {
    if (!newCardPrompt.trim()) return
    setIsGeneratingCard(true)

    const prompt = newCardPrompt.trim()
    const generatedCard: Flashcard = {
      id: crypto.randomUUID(),
      question: prompt,
      answer:
        "Key takeaways:\n• Summarize the concept in three concise bullets.\n• Mention one clinical application.\n• Provide a memorable pearl for recall.",
      category: newCardCategory,
      difficulty: newCardDifficulty,
      tags: [],
      mastered: false,
    }

    setTimeout(() => {
      setCards((prev) => [generatedCard, ...prev])
      setCurrentIndex(0)
      setIsFlipped(false)
      setNewCardPrompt("")
      setIsGeneratingCard(false)
      setIsGeneratorOpen(false)
      setActiveDeckId("custom")
    }, 500)
  }

  const handleReset = () => {
    setCards(cloneCards(mockFlashcards))
    setCurrentIndex(0)
    setIsFlipped(false)
    setActiveDeckId("core")
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!currentCard) return
      if (event.key === " " && !event.metaKey && !event.ctrlKey) {
        event.preventDefault()
        handleFlip()
      }
      if (event.key === "ArrowRight") {
        handleCorrect()
      }
      if (event.key === "ArrowLeft") {
        handleIncorrect()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [currentCard, handleCorrect, handleIncorrect, handleFlip])

  return (
    <DoctorLayout>
      <div className="relative flex h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
        <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full px-6 py-8 gap-6 overflow-hidden">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-50 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-900">
              <CardHeader className="pb-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-sm font-medium text-blue-700 dark:bg-slate-800/80 dark:text-blue-200">
                      <Sparkles className="h-4 w-4" />
                      AI Flashcards
                    </div>
                    <div>
                      <CardTitle className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                        Study Studio
                      </CardTitle>
                      <CardDescription className="text-slate-600 dark:text-slate-400 max-w-2xl">
                        Curate high-yield flashcards, flip through elegant study cards.
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="capitalize">
                      {currentCard?.category ?? "Select a deck"}
                    </Badge>
                    <Badge variant="secondary" className="capitalize">
                      {currentCard?.difficulty ?? "—"}
                    </Badge>
                    <Badge variant="outline">{cardCount} cards</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
               
                <div className="flex flex-wrap gap-2">
                  {prebuiltDecks.map((deck) => (
                    <Button
                      key={deck.id}
                      variant={activeDeckId === deck.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setCards(cloneCards(deck.cards))
                        setCurrentIndex(0)
                        setIsFlipped(false)
                        setActiveDeckId(deck.id)
                      }}
                    >
                      {deck.name}
                    </Button>
                  ))}
                  <Button variant="ghost" size="sm" onClick={handleReset}>
                    <RefreshCcw className="h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <div className="flex flex-col gap-6 flex-1 overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Card {cardCount === 0 ? 0 : currentIndex + 1} of {cardCount}
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {currentCard?.category ?? "No cards available"}
                </h3>
              </div>
              <div className="inline-flex gap-2">
                <Button variant="outline" size="icon" onClick={shuffleCards} disabled={cardCount === 0}>
                  <Shuffle className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="relative flex-1 flex items-center justify-center">
              <AnimatePresence initial={false} custom={direction} mode="wait">
                {currentCard ? (
                  <motion.div
                    key={currentCard.id}
                    className="w-full max-w-3xl"
                    custom={direction}
                    variants={cardVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: "easeInOut" }}
                  >
                    <motion.div
                      className="relative w-full h-[600px] cursor-pointer"
                      whileTap={{ scale: 0.98 }}
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.2}
                      onDragEnd={handleDragEnd}
                      onClick={handleFlip}
                    >
                      <div className="relative h-full [transform-style:preserve-3d]" style={{ transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)", transition: "transform 0.6s ease" }}>
                        <Card
                          className="absolute inset-0 overflow-hidden border border-slate-200/70 dark:border-slate-800/70 bg-white/95 dark:bg-slate-900/95 shadow-[0_25px_60px_-15px_rgba(15,23,42,0.35)]"
                          style={{ backfaceVisibility: "hidden" }}
                        >
                          <CardContent className="h-full flex flex-col justify-between p-8">
                            <div className="space-y-5">
                              <Badge variant="outline" className="capitalize self-start">
                                {currentCard.difficulty}
                              </Badge>
                              <h2 className="text-2xl font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                                {currentCard.question}
                              </h2>
                            </div>
                            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
                              <div className="inline-flex items-center gap-2">
                                <Brain className="h-4 w-4" />
                                <span>{currentCard.category}</span>
                              </div>
                              <span>Click to flip</span>
                            </div>
                          </CardContent>
                        </Card>
                        <Card
                          className="absolute inset-0 overflow-hidden border border-blue-200/70 dark:border-blue-800/70 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-[0_25px_60px_-15px_rgba(37,99,235,0.45)]"
                          style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}
                        >
                          <CardContent className="h-full flex flex-col justify-between p-8">
                            <div className="space-y-5">
                              <Badge variant="secondary" className="uppercase tracking-wide">
                                Answer
                              </Badge>
                              <p className="text-lg leading-relaxed whitespace-pre-wrap">
                                {currentCard.answer}
                              </p>
                              <div className="flex flex-wrap gap-2 text-xs opacity-90">
                                {currentCard.tags.map((tag) => (
                                  <Badge key={tag} variant="outline" className="bg-white/10 border-white/30">
                                    #{tag}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <p className="text-xs uppercase tracking-[0.2em] text-white/70">Tap to return</p>
                          </CardContent>
                        </Card>
                      </div>
                    </motion.div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full max-w-xl h-[480px] rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center"
                  >
                    <BookOpen className="h-12 w-12 text-slate-400" />
                    <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                      Generate a flashcard to begin your study session.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-3">
              <Progress value={progress} className="h-2" />
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="inline-flex items-center gap-2">
                  <Button variant="outline" size="icon" onClick={prevCard} disabled={cardCount === 0}>
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={handleFlip} disabled={!currentCard}>
                    <RotateCcw className="h-5 w-5" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={nextCard} disabled={cardCount === 0}>
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button className="bg-emerald-500 hover:bg-emerald-600" onClick={handleCorrect} disabled={!currentCard}>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    I knew this
                  </Button>
                  <Button variant="destructive" onClick={handleIncorrect} disabled={!currentCard}>
                    <XCircle className="mr-2 h-4 w-4" />
                    Review again
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Button
        className="fixed bottom-8 right-8 z-20 h-14 w-14 rounded-full bg-blue-600 text-white shadow-[0_18px_40px_-12px_rgba(37,99,235,0.6)] hover:bg-blue-700"
        onClick={() => setIsGeneratorOpen(true)}
      >
        <Sparkles className="h-6 w-6" />
      </Button>

      <Dialog open={isGeneratorOpen} onOpenChange={setIsGeneratorOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Generate a flashcard with AI</DialogTitle>
            <DialogDescription>
              Paste a clinical summary, learning objective, or tricky concept. We&apos;ll convert it into a concise flashcard.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={newCardPrompt}
              onChange={(event) => setNewCardPrompt(event.target.value)}
              placeholder="Example: Outline the first-line management of COPD exacerbation, including pharmacologic steps."
              className="min-h-[140px]"
            />
            <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
              <Input
                value={newCardCategory}
                onChange={(event) => setNewCardCategory(event.target.value)}
                placeholder="Category (e.g., Pulmonology)"
              />
              <div className="flex items-center justify-end gap-2">
                {["easy", "medium", "hard"].map((option) => (
                  <Button
                    key={option}
                    type="button"
                    variant={newCardDifficulty === option ? "default" : "outline"}
                    size="sm"
                    onClick={() => setNewCardDifficulty(option as Flashcard["difficulty"])}
                    className="capitalize"
                  >
                    {option}
                  </Button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 text-sm text-slate-600 dark:text-slate-400 space-y-2">
              <p className="font-medium text-slate-700 dark:text-slate-300">Try these prompts</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Summarize the Ottawa ankle rules for the emergency department.</li>
                <li>Key points for treating diabetic ketoacidosis in the ICU.</li>
                <li>Mnemonic and must-know facts for subarachnoid hemorrhage workup.</li>
              </ul>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setIsGeneratorOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerateCard} disabled={isGeneratingCard || !newCardPrompt.trim()}>
              {isGeneratingCard ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DoctorLayout>
  )
}
