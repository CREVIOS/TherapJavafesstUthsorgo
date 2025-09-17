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
  const parsePrescriptionText = (prescriptionText?: string) => {
    if (!prescriptionText) return []

    try {
      // Try to parse as JSON first (in case it's structured)
      const parsed = JSON.parse(prescriptionText)
      if (Array.isArray(parsed)) return parsed
    } catch {
      // If not JSON, parse as plain text
      const medications = []
      const lines = prescriptionText.split('\n').filter(line => line.trim())

      for (const line of lines) {
        // Simple parsing for common prescription formats
        // Format: "Medication Name - Dosage - Frequency - Duration"
        // Or: "1. Medication Name 500mg twice daily for 7 days"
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
          // Try to extract basic info from free text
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
  }

  // Parse diagnostic results for body diagram data
  const diagnosticResults = consultation.diagnosticResults || {}
  const selectedAreas = diagnosticResults.selectedAreas || []
  const painIntensity = diagnosticResults.painIntensity || {}
  const areaSymptoms = diagnosticResults.areaSymptoms || {}

  // Parse follow-up instructions
  const parseInstructions = (text?: string): string[] => {
    if (!text) return []
    return text.split('\n').filter(line => line.trim()).map(line => line.trim())
  }

  // Get current medications for context
  const currentMedications = patient.currentMedications?.filter(med => med.isActive) || []

  // Build medications list: prefer consultation.prescription; fallback to active current medications
  const parsedFromText = parsePrescriptionText(consultation.prescription)
  const fallbackFromCurrentMeds = (currentMedications || []).filter(m => m.isActive).map(m => ({
    name: m.medicationName,
    dosage: m.dosage,
    frequency: m.frequency,
    duration: m.endDate ? `until ${m.endDate}` : 'As prescribed',
    instructions: m.notes || ''
  }))

  // Transform to prescription format
  const prescriptionData: PrescriptionData = {
    // Doctor Information
    doctorName: `${provider.firstName} ${provider.lastName}`,
    doctorSpecialty: provider.specialization,
    doctorLicense: provider.licenseNumber,
    doctorPhone: provider.phoneNumber || '',
    doctorEmail: provider.email,
    hospitalName: provider.hospitalAffiliation?.name || 'Medical Practice',
    hospitalAddress: provider.hospitalAffiliation?.address || '',
    hospitalPhone: provider.hospitalAffiliation?.phoneNumber || provider.phoneNumber || '',

    // Patient Information
    patientName: `${patient.firstName} ${patient.lastName}`,
    patientAge: calculateAge(patient.dateOfBirth),
    patientGender: patient.gender || 'Not specified',
    patientAddress: patient.address || '',
    patientPhone: patient.phoneNumber || '',
    patientId: patient.id,

    // Consultation Details
    consultationDate: appointment.appointment_date,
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
    medications: parsedFromText.length > 0 ? parsedFromText : fallbackFromCurrentMeds,

    // Additional Instructions
    followUpInstructions: consultation.followUpInstructions,
    nextAppointmentDate: consultation.nextAppointmentRecommended,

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
      : []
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
    diagnosticTests: ['ECG', 'Chest X-ray', 'Cardiac enzymes'],
    dietaryAdvice: ['Avoid caffeinated beverages', 'Increase fluid intake'],
    restrictions: ['Avoid heavy lifting', 'No strenuous exercise for 1 week']
  }
}