import { CompleteConsultationData } from './api'
import { PrescriptionData } from '@/components/consultation/prescription-pdf'
import { format, differenceInYears } from 'date-fns'

/**
 * Transforms complete consultation data into prescription PDF format
 */
export function transformConsultationToPrescription(data: CompleteConsultationData): PrescriptionData {
  const { consultation, appointment, patient, provider } = data

  // Calculate patient age from date of birth
  const calculateAge = (dateOfBirth?: string): number => {
    if (!dateOfBirth) return 0
    try {
      return differenceInYears(new Date(), new Date(dateOfBirth))
    } catch {
      return 0
    }
  }

  // Parse prescription text into medication objects
  const parsePlainPrescription = (text: string) => {
    const medications: any[] = []
    const lines = text.split('\n').filter(line => line.trim())
    for (const line of lines) {
      if (line.includes('-')) {
        const parts = line.split('-').map(p => p.trim())
        if (parts.length >= 3) {
          medications.push({
            name: parts[0].replace(/^\d+\.?\s*/, ''),
            dosage: parts[1],
            frequency: parts[2],
            duration: parts[3] || 'As prescribed',
            instructions: parts[4] || ''
          })
        }
      } else {
        const cleanLine = line.replace(/^\d+\.?\s*/, '').trim()
        medications.push({
          name: cleanLine.split(' ')[0] || cleanLine,
          dosage: 'As prescribed',
          frequency: 'As prescribed',
          duration: 'As prescribed',
          instructions: cleanLine
        })
      }
    }
    return medications
  }

  const parsePrescriptionText = (prescriptionText?: string) => {
    if (!prescriptionText) return []
    try {
      const parsed = JSON.parse(prescriptionText)
      if (Array.isArray(parsed)) return parsed
      return parsePlainPrescription(prescriptionText)
    } catch {
      return parsePlainPrescription(prescriptionText)
    }
  }

  // Parse diagnostic results for body diagram data
  const diagnosticResults = consultation.diagnosticResults || {}
  const selectedAreas = diagnosticResults.selectedAreas || []
  const painIntensity = diagnosticResults.painIntensity || {}
  const areaSymptoms = diagnosticResults.areaSymptoms || {}

  // Extract test results from diagnostic results
  const extractTestResults = (diagnosticResults: any) => {
    const testResults: any[] = []
    if (diagnosticResults.testResults && Array.isArray(diagnosticResults.testResults)) {
      return diagnosticResults.testResults.map((test: any) => ({
        testName: test.testName || test.name || 'Unknown Test',
        result: test.result || test.value || 'Pending',
        normalRange: test.normalRange || test.referenceRange,
        abnormal: test.abnormal || test.isAbnormal || false
      }))
    }
    return testResults
  }

  // Parse follow-up instructions
  const parseInstructions = (text?: string): string[] => {
    if (!text) return []
    return text.split('\n').filter(line => line.trim()).map(line => line.trim())
  }

  // Get current medications for context (support camelCase and snake_case)
  const currentMedications: any[] = (patient as any).currentMedications
    ?? (patient as any).current_medications
    ?? []

  // Determine if a medication is currently active using flags and dates
  const isCurrentlyActiveMed = (m: any): boolean => {
    if (typeof m?.isActive === 'boolean') return m.isActive
    if (typeof m?.is_active === 'boolean') return m.is_active
    try {
      const today = new Date()
      const startVal = m?.startDate ?? m?.start_date
      const endVal = m?.endDate ?? m?.end_date
      const startOk = startVal ? new Date(startVal) <= today : true
      const endOk = endVal ? new Date(endVal) >= today : true
      return startOk && endOk
    } catch {
      return true
    }
  }

  const parsedFromText = parsePrescriptionText(consultation.prescription)
  const fallbackFromCurrentMeds = (currentMedications || [])
    .filter((m: any) => isCurrentlyActiveMed(m))
    .map((m: any) => ({
      name: m.medicationName ?? m.medication_name,
      dosage: m.dosage,
      frequency: m.frequency,
      duration: (m.endDate ?? m.end_date) ? `until ${m.endDate ?? m.end_date}` : 'As prescribed',
      instructions: m.notes || ''
    }))

  // Absolute fallback: if active inference fails but there are meds, include them all
  const allCurrentMeds = (currentMedications || []).map((m: any) => ({
    name: m.medicationName ?? m.medication_name,
    dosage: m.dosage,
    frequency: m.frequency,
    duration: (m.endDate ?? m.end_date) ? `until ${m.endDate ?? m.end_date}` : 'As prescribed',
    instructions: m.notes || ''
  }))

  // Transform to prescription format
  const prescriptionData: PrescriptionData = {
    // Doctor Information
    doctorName: `${(provider as any).firstName ?? (provider as any).first_name ?? ''} ${(provider as any).lastName ?? (provider as any).last_name ?? ''}`.trim(),
    doctorSpecialty: (provider as any).specialization,
    doctorLicense: (provider as any).licenseNumber ?? (provider as any).license_number,
    doctorPhone: (provider as any).phoneNumber || (provider as any).phone_number || '',
    doctorEmail: (provider as any).email,
    hospitalName: (provider as any).hospitalAffiliation?.name || 'Uthsorgo',
    hospitalAddress: (provider as any).hospitalAffiliation?.address || 'University of Dhaka',
    hospitalPhone: (provider as any).hospitalAffiliation?.phoneNumber || (provider as any).phoneNumber || (provider as any).phone_number || '+880-1234-567890',

    // Patient Information
    patientName: `${(patient as any).firstName ?? (patient as any).first_name ?? ''} ${(patient as any).lastName ?? (patient as any).last_name ?? ''}`.trim(),
    patientAge: calculateAge((patient as any).dateOfBirth ?? (patient as any).date_of_birth),
    patientGender: (patient as any).gender || 'Not specified',
    patientAddress: (patient as any).address || '',
    patientPhone: (patient as any).phoneNumber || (patient as any).phone_number || '',
    patientId: (patient as any).id,

    // Consultation Details
    consultationDate: (appointment as any)?.appointment_date ?? (appointment as any)?.appointmentDate,
    consultationId: consultation.id,
    appointmentId: appointment.id,
    chiefComplaint: consultation.chiefComplaint,
    historyPresentIllness: consultation.historyPresentIllness,
    physicalExamination: consultation.physicalExamination,
    vitalSigns: consultation.vitalSigns,
    assessment: consultation.assessment,
    plan: consultation.plan,

    // Body Diagram Data
    selectedAreas,
    painIntensity,
    areaSymptoms,

    // Prescription Details
    medications: (parsedFromText?.length ?? 0) > 0
      ? parsedFromText
      : ((fallbackFromCurrentMeds?.length ?? 0) > 0 ? fallbackFromCurrentMeds : allCurrentMeds),

    // Additional Instructions
    followUpInstructions: consultation.followUpInstructions,
    nextAppointmentDate: consultation.nextAppointmentRecommended,
    followUpRequired: (consultation as any).followUpRequired ?? (consultation as any).follow_up_required,

    // Parse dietary advice and restrictions from plan or notes
    dietaryAdvice: consultation.plan?.includes('diet')
      ? parseInstructions(consultation.plan).filter(line =>
          line.toLowerCase().includes('diet') ||
          line.toLowerCase().includes('food') ||
          line.toLowerCase().includes('eat')
        )
      : [],

    restrictions: consultation.plan?.includes('avoid') || consultation.plan?.includes('restrict')
      ? parseInstructions(consultation.plan).filter(line =>
          line.toLowerCase().includes('avoid') ||
          line.toLowerCase().includes('restrict') ||
          line.toLowerCase().includes('limit')
        )
      : [],

    diagnosticTests: consultation.plan?.includes('test') || consultation.plan?.includes('lab')
      ? parseInstructions(consultation.plan).filter(line =>
          line.toLowerCase().includes('test') ||
          line.toLowerCase().includes('lab') ||
          line.toLowerCase().includes('x-ray') ||
          line.toLowerCase().includes('scan') ||
          line.toLowerCase().includes('blood')
        )
      : [],

    // Test Results
    testResults: extractTestResults(diagnosticResults)
  }

  return prescriptionData
}

/**
 * Validates that prescription data has required fields
 */
export function validatePrescriptionData(data: Partial<PrescriptionData>): string[] {
  const errors: string[] = []

  if (!data.doctorName) errors.push('Doctor name is required')
  if (!data.doctorLicense) errors.push('Doctor license number is required')
  if (!data.patientName) errors.push('Patient name is required')
  if (!data.consultationDate) errors.push('Consultation date is required')
  if (!data.medications || data.medications.length === 0) {
    errors.push('At least one medication must be prescribed')
  }

  return errors
}

/**
 * Formats body area names for display
 */
export function formatAreaName(areaId: string): string {
  return areaId
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Gets area description with pain intensity and symptoms
 */
export function getAreaDescription(
  areaId: string,
  painIntensity: Record<string, number>,
  areaSymptoms: Record<string, string>
): string {
  const name = formatAreaName(areaId)
  const intensity = painIntensity[areaId]
  const symptoms = areaSymptoms[areaId]

  let description = name
  if (intensity > 0) {
    description += ` (Pain: ${intensity}/10)`
  }
  if (symptoms && symptoms.trim()) {
    description += ` - ${symptoms}`
  }

  return description
}

/**
 * Creates a default prescription data structure for testing
 */
export function createSamplePrescriptionData(): PrescriptionData {
  return {
    // Doctor Information
    doctorName: 'Dr. Sample Doctor',
    doctorSpecialty: 'Internal Medicine',
    doctorLicense: 'MD12345',
    doctorPhone: '+880-1234-567890',
    doctorEmail: 'doctor@hospital.com',
    hospitalName: 'Uthsorgo Medical Center',
    hospitalAddress: '123 Medical Street, Dhaka, Bangladesh',
    hospitalPhone: '+880-2-1234-5678',

    // Patient Information
    patientName: 'Sample Patient',
    patientAge: 35,
    patientGender: 'Male',
    patientAddress: '456 Patient Street, Dhaka',
    patientPhone: '+880-1987-654321',
    patientId: 'PAT001',

    // Consultation Details
    consultationDate: new Date().toISOString(),
    consultationId: 'CONS001',
    appointmentId: 'APPT001',
    chiefComplaint: 'Chest pain and shortness of breath',
    historyPresentIllness: 'Patient reports chest pain started 2 days ago, associated with mild shortness of breath on exertion.',
    physicalExamination: 'Vital signs stable. Heart rate regular, lungs clear.',
    vitalSigns: {
      'Blood Pressure': '120/80 mmHg',
      'Heart Rate': '72 bpm',
      'Temperature': '98.6°F',
      'Respiratory Rate': '16/min',
      'Oxygen Saturation': '98%'
    },
    assessment: 'Chest pain, likely musculoskeletal origin. Rule out cardiac causes.',
    plan: 'Symptomatic treatment, cardiac workup if symptoms persist.',

    // Body Diagram Data
    selectedAreas: ['chest-upper', 'heart'],
    painIntensity: { 'chest-upper': 6, 'heart': 4 },
    areaSymptoms: {
      'chest-upper': 'Sharp pain on deep breathing',
      'heart': 'Dull ache, occasional palpitations'
    },

    // Prescription Details
    medications: [
      {
        name: 'Ibuprofen',
        dosage: '400mg',
        frequency: 'Three times daily',
        duration: '5 days',
        instructions: 'Take with food to avoid stomach upset'
      },
      {
        name: 'Omeprazole',
        dosage: '20mg',
        frequency: 'Once daily',
        duration: '7 days',
        instructions: 'Take on empty stomach, 30 minutes before breakfast'
      }
    ],

    // Additional Instructions
    followUpInstructions: 'Return if chest pain worsens or if you experience severe shortness of breath.',
    nextAppointmentDate: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    followUpRequired: true,
    diagnosticTests: ['ECG', 'Chest X-ray', 'Cardiac enzymes'],
    testResults: [
      {
        testName: 'Complete Blood Count (CBC)',
        result: 'WBC: 7.2, RBC: 4.5, Hemoglobin: 12.8 g/dL',
        normalRange: 'WBC: 4.5-11.0, RBC: 4.2-5.4, Hgb: 12.0-15.5 g/dL',
        abnormal: false
      },
      {
        testName: 'Troponin I',
        result: '0.8 ng/mL',
        normalRange: '< 0.4 ng/mL',
        abnormal: true
      },
      {
        testName: 'ECG',
        result: 'Normal sinus rhythm, no ST changes',
        normalRange: 'Normal',
        abnormal: false
      }
    ],
    dietaryAdvice: ['Avoid caffeinated beverages', 'Increase fluid intake'],
    restrictions: ['Avoid heavy lifting', 'No strenuous exercise for 1 week']
  }
}