"use client"

import React from 'react'
import { Document, Page, Text, View, StyleSheet, PDFDownloadLink, Image } from '@react-pdf/renderer'
import { Button } from '@/components/ui/button'
import { FileText, Download } from 'lucide-react'
import { format } from 'date-fns'

// Use default PDF fonts to avoid external network dependencies

// Define types for prescription data
export interface PrescriptionData {
  // Doctor Information
  doctorName: string
  doctorSpecialty: string
  doctorLicense: string
  doctorPhone: string
  doctorEmail: string
  hospitalName: string
  hospitalAddress: string
  hospitalPhone: string

  // Patient Information
  patientName: string
  patientAge: number
  patientGender: string
  patientAddress: string
  patientPhone: string
  patientId: string

  // Consultation Details
  consultationDate: string
  consultationId: string
  appointmentId: string
  chiefComplaint?: string
  historyPresentIllness?: string
  physicalExamination?: string
  vitalSigns?: Record<string, any>
  assessment?: string
  plan?: string

  // Body Diagram Data
  selectedAreas?: string[]
  painIntensity?: Record<string, number>
  areaSymptoms?: Record<string, string>

  // Prescription Details
  medications: Array<{
    name: string
    dosage: string
    frequency: string
    duration: string
    instructions?: string
  }>

  // Additional Instructions
  followUpInstructions?: string
  nextAppointmentDate?: string
  followUpRequired?: boolean
  diagnosticTests?: string[]
  testResults?: Array<{
    testName: string
    result: string
    normalRange?: string
    abnormal?: boolean
  }>
  dietaryAdvice?: string[]
  restrictions?: string[]
}

// PDF Styles
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 25,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.5,
  },

  // Header Styles
  header: {
    marginBottom: 25,
    paddingBottom: 18,
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
  },

  hospitalName: {
    fontSize: 20,
    fontWeight: 700,
    color: '#1e40af',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.5,
  },

  hospitalAddress: {
    fontSize: 10,
    textAlign: 'center',
    color: '#64748b',
    marginBottom: 10,
  },

  doctorInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },

  doctorDetails: {
    flex: 1,
  },

  qrBox: {
    width: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },

  doctorName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#1f2937',
    marginBottom: 2,
  },

  doctorCredentials: {
    fontSize: 9,
    color: '#6b7280',
  },

  prescriptionTitle: {
    fontSize: 18,
    fontWeight: 700,
    textAlign: 'center',
    color: '#dc2626',
    backgroundColor: '#fef2f2',
    padding: 12,
    marginBottom: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fecaca',
  },

  // Patient Info Section
  patientSection: {
    backgroundColor: '#f8fafc',
    padding: 15,
    marginBottom: 20,
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },

  patientHeader: {
    fontSize: 12,
    fontWeight: 600,
    color: '#1e40af',
    marginBottom: 8,
  },

  patientInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },

  patientField: {
    width: '48%',
    marginBottom: 4,
  },

  fieldLabel: {
    fontSize: 8,
    color: '#6b7280',
    fontWeight: 500,
  },

  fieldValue: {
    fontSize: 10,
    color: '#1f2937',
    fontWeight: 400,
  },

  // Consultation Details Section
  consultationSection: {
    marginBottom: 20,
    backgroundColor: '#fefefe',
    padding: 15,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },

  sectionHeader: {
    fontSize: 12,
    fontWeight: 600,
    color: '#1e40af',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },

  consultationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  consultationItem: {
    width: '48%',
    marginBottom: 8,
  },

  vitalSigns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 5,
  },

  vitalItem: {
    backgroundColor: '#ecfdf5',
    padding: 4,
    borderRadius: 2,
    minWidth: 60,
  },

  // Body Diagram Section
  bodyDiagramSection: {
    marginBottom: 15,
    backgroundColor: '#fef9e7',
    padding: 10,
    borderRadius: 4,
  },

  selectedAreasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 5,
  },

  areaChip: {
    backgroundColor: '#dbeafe',
    padding: 4,
    borderRadius: 12,
    fontSize: 8,
    color: '#1e40af',
  },

  // Medications Section (Main Focus)
  medicationsSection: {
    marginBottom: 25,
    borderWidth: 2,
    borderColor: '#dc2626',
    borderRadius: 8,
    padding: 18,
    backgroundColor: '#fefefe',
  },

  medicationsHeader: {
    fontSize: 14,
    fontWeight: 700,
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: 12,
    backgroundColor: '#fef2f2',
    padding: 6,
    borderRadius: 4,
  },

  medicationItem: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },

  medicationName: {
    fontSize: 12,
    fontWeight: 600,
    color: '#1f2937',
    marginBottom: 4,
  },

  medicationDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },

  medicationDetail: {
    width: '48%',
    marginBottom: 3,
  },

  medicationInstructions: {
    marginTop: 5,
    padding: 6,
    backgroundColor: '#f0f9ff',
    borderRadius: 3,
    fontSize: 9,
    color: '#0c4a6e',
    fontStyle: 'italic',
  },

  // Instructions Section
  instructionsSection: {
    marginBottom: 20,
    backgroundColor: '#fafbfc',
    padding: 15,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },

  // Test Results Section
  testResultsSection: {
    marginBottom: 20,
    backgroundColor: '#f0f9ff',
    padding: 15,
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#0ea5e9',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },

  testResultItem: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0f2fe',
    borderRadius: 4,
    padding: 10,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  testResultDetails: {
    flex: 1,
  },

  testResultName: {
    fontSize: 11,
    fontWeight: 600,
    color: '#0c4a6e',
    marginBottom: 2,
  },

  testResultValue: {
    fontSize: 10,
    color: '#374151',
  },

  testResultRange: {
    fontSize: 8,
    color: '#6b7280',
    fontStyle: 'italic',
  },

  abnormalFlag: {
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    fontSize: 8,
    padding: 3,
    borderRadius: 3,
    fontWeight: 600,
  },

  normalFlag: {
    backgroundColor: '#f0fdf4',
    color: '#16a34a',
    fontSize: 8,
    padding: 3,
    borderRadius: 3,
    fontWeight: 600,
  },

  instructionsList: {
    marginTop: 5,
  },

  instructionItem: {
    flexDirection: 'row',
    marginBottom: 3,
  },

  bullet: {
    width: 10,
    fontSize: 10,
    color: '#6b7280',
  },

  instructionText: {
    flex: 1,
    fontSize: 9,
    color: '#374151',
  },

  // Footer Section
  footer: {
    marginTop: 'auto',
    paddingTop: 20,
    borderTopWidth: 2,
    borderTopColor: '#e5e7eb',
  },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },

  signatureSection: {
    width: '45%',
    textAlign: 'center',
  },

  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: '#6b7280',
    marginTop: 30,
    paddingTop: 5,
  },

  dateSection: {
    width: '45%',
    textAlign: 'right',
  },

  disclaimer: {
    fontSize: 7,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 10,
    fontStyle: 'italic',
  },

  // Utility Styles
  textBold: {
    fontWeight: 600,
  },

  textCenter: {
    textAlign: 'center',
  },

  textRight: {
    textAlign: 'right',
  },

  mb5: {
    marginBottom: 5,
  },

  mb10: {
    marginBottom: 10,
  },
})

// Helper function to format body areas
const formatBodyAreas = (areas: string[], painIntensity: Record<string, number>, areaSymptoms: Record<string, string>) => {
  return areas.map(area => {
    const intensity = painIntensity[area]
    const symptoms = areaSymptoms[area]
    const areaName = area.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')

    let description = areaName
    if (intensity > 0) description += ` (Pain: ${intensity}/10)`
    if (symptoms) description += ` - ${symptoms}`

    return description
  })
}

// PDF Document Component
const PrescriptionPDF: React.FC<{ data: PrescriptionData }> = ({ data }) => {
  const qrPayload = {
    a: data.appointmentId,
    c: data.consultationId,
    d: data.doctorName,
    l: data.doctorLicense,
    dt: data.consultationDate,
  }
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(JSON.stringify(qrPayload))}`

  return (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.hospitalName}>{data.hospitalName}</Text>
        <Text style={styles.hospitalAddress}>
          {data.hospitalAddress} | Phone: {data.hospitalPhone}
        </Text>

        <View style={styles.doctorInfo}>
          <View style={styles.doctorDetails}>
            <Text style={styles.doctorName}>Dr. {data.doctorName}</Text>
            <Text style={styles.doctorCredentials}>
              {data.doctorSpecialty} | License: {data.doctorLicense}
            </Text>
            <Text style={styles.doctorCredentials}>
              Phone: {data.doctorPhone} | Email: {data.doctorEmail}
            </Text>
          </View>
          <View style={styles.qrBox}>
            <Image src={qrUrl} style={{ width: 80, height: 80 }} />
          </View>
          <View>
            <Text style={styles.fieldLabel}>Date:</Text>
            <Text style={styles.fieldValue}>{format(new Date(data.consultationDate), 'dd/MM/yyyy')}</Text>
            <Text style={styles.fieldLabel}>Consultation ID:</Text>
            <Text style={styles.fieldValue}>{data.consultationId}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.prescriptionTitle}>CONSULTATION SUMMARY & PRESCRIPTION</Text>

      {/* Patient Information */}
      <View style={styles.patientSection}>
        <Text style={styles.patientHeader}>Patient Information</Text>
        <View style={styles.patientInfo}>
          <View style={styles.patientField}>
            <Text style={styles.fieldLabel}>Name:</Text>
            <Text style={styles.fieldValue}>{data.patientName}</Text>
          </View>
          <View style={styles.patientField}>
            <Text style={styles.fieldLabel}>Age:</Text>
            <Text style={styles.fieldValue}>{data.patientAge} years</Text>
          </View>
          <View style={styles.patientField}>
            <Text style={styles.fieldLabel}>Gender:</Text>
            <Text style={styles.fieldValue}>{data.patientGender}</Text>
          </View>
          <View style={styles.patientField}>
            <Text style={styles.fieldLabel}>Patient ID:</Text>
            <Text style={styles.fieldValue}>{data.patientId}</Text>
          </View>
          <View style={styles.patientField}>
            <Text style={styles.fieldLabel}>Address:</Text>
            <Text style={styles.fieldValue}>{data.patientAddress}</Text>
          </View>
          <View style={styles.patientField}>
            <Text style={styles.fieldLabel}>Phone:</Text>
            <Text style={styles.fieldValue}>{data.patientPhone}</Text>
          </View>
        </View>
      </View>

      {/* Consultation Details */}
      <View style={styles.consultationSection}>
        <Text style={styles.sectionHeader}>Consultation Summary</Text>

        {data.chiefComplaint && (
          <View style={styles.consultationItem}>
            <Text style={styles.fieldLabel}>Chief Complaint:</Text>
            <Text style={styles.fieldValue}>{data.chiefComplaint}</Text>
          </View>
        )}

        {data.historyPresentIllness && (
          <View style={styles.consultationItem}>
            <Text style={styles.fieldLabel}>History of Present Illness:</Text>
            <Text style={styles.fieldValue}>{data.historyPresentIllness}</Text>
          </View>
        )}

        {data.physicalExamination && (
          <View style={styles.consultationItem}>
            <Text style={styles.fieldLabel}>Physical Examination:</Text>
            <Text style={styles.fieldValue}>{data.physicalExamination}</Text>
          </View>
        )}

        {data.vitalSigns && Object.keys(data.vitalSigns).length > 0 && (
          <View style={styles.consultationItem}>
            <Text style={styles.fieldLabel}>Vital Signs:</Text>
            <View style={styles.vitalSigns}>
              {Object.entries(data.vitalSigns).map(([key, value]) => (
                <View key={key} style={styles.vitalItem}>
                  <Text style={{ fontSize: 8, color: '#065f46' }}>
                    {key}: {value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {data.assessment && (
          <View style={styles.consultationItem}>
            <Text style={styles.fieldLabel}>Assessment/Diagnosis:</Text>
            <Text style={styles.fieldValue}>{data.assessment}</Text>
          </View>
        )}
      </View>

      {/* Body Diagram Areas */}
      {data.selectedAreas && data.selectedAreas.length > 0 && (
        <View style={styles.bodyDiagramSection}>
          <Text style={styles.sectionHeader}>Affected Body Areas</Text>
          <View style={styles.selectedAreasGrid}>
            {formatBodyAreas(
              data.selectedAreas,
              data.painIntensity || {},
              data.areaSymptoms || {}
            ).map((area, index) => (
              <Text key={index} style={styles.areaChip}>{area}</Text>
            ))}
          </View>
        </View>
      )}

      {/* Medications - Main Section */}
      <View style={styles.medicationsSection}>
        <Text style={styles.medicationsHeader}>℞ PRESCRIBED MEDICATIONS</Text>

        {data.medications.map((medication, index) => (
          <View key={index} style={styles.medicationItem}>
            <Text style={styles.medicationName}>
              {index + 1}. {medication.name}
            </Text>

            <View style={styles.medicationDetails}>
              <View style={styles.medicationDetail}>
                <Text style={styles.fieldLabel}>Dosage:</Text>
                <Text style={styles.fieldValue}>{medication.dosage}</Text>
              </View>
              <View style={styles.medicationDetail}>
                <Text style={styles.fieldLabel}>Frequency:</Text>
                <Text style={styles.fieldValue}>{medication.frequency}</Text>
              </View>
              <View style={styles.medicationDetail}>
                <Text style={styles.fieldLabel}>Duration:</Text>
                <Text style={styles.fieldValue}>{medication.duration}</Text>
              </View>
            </View>

            {medication.instructions && (
              <View style={styles.medicationInstructions}>
                <Text>Instructions: {medication.instructions}</Text>
              </View>
            )}
          </View>
        ))}
      </View>

      {/* Test Results */}
      {data.testResults && data.testResults.length > 0 && (
        <View style={styles.testResultsSection}>
          <Text style={styles.sectionHeader}>Test Results</Text>
          {data.testResults.map((test, index) => (
            <View key={index} style={styles.testResultItem}>
              <View style={styles.testResultDetails}>
                <Text style={styles.testResultName}>{test.testName}</Text>
                <Text style={styles.testResultValue}>Result: {test.result}</Text>
                {test.normalRange && (
                  <Text style={styles.testResultRange}>Normal Range: {test.normalRange}</Text>
                )}
              </View>
              {typeof test.abnormal === 'boolean' && (
                <Text style={test.abnormal ? styles.abnormalFlag : styles.normalFlag}>
                  {test.abnormal ? 'ABNORMAL' : 'NORMAL'}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Additional Instructions */}
      {(data.followUpInstructions || data.diagnosticTests || data.dietaryAdvice || data.restrictions || data.plan) && (
        <View style={styles.instructionsSection}>
          <Text style={styles.sectionHeader}>Additional Instructions</Text>

          {data.plan && (
            <View style={styles.mb10}>
              <Text style={styles.fieldLabel}>Treatment Plan:</Text>
              <Text style={styles.fieldValue}>{data.plan}</Text>
            </View>
          )}

          {data.followUpInstructions && (
            <View style={styles.mb10}>
              <Text style={styles.fieldLabel}>Follow-up Instructions:</Text>
              <Text style={styles.fieldValue}>{data.followUpInstructions}</Text>
            </View>
          )}

          {typeof data.followUpRequired === 'boolean' && (
            <View style={styles.mb5}>
              <Text style={styles.fieldLabel}>Follow-up Required:</Text>
              <Text style={[styles.fieldValue, { fontWeight: 600, color: data.followUpRequired ? '#dc2626' : '#16a34a' }]}>
                {data.followUpRequired ? 'YES' : 'NO'}
              </Text>
            </View>
          )}

          {data.nextAppointmentDate && (
            <View style={styles.mb10}>
              <Text style={styles.fieldLabel}>Next Appointment:</Text>
              <Text style={[styles.fieldValue, { fontWeight: 600, color: '#dc2626' }]}>
                {format(new Date(data.nextAppointmentDate), 'EEEE, dd MMMM yyyy')}
              </Text>
            </View>
          )}

          {data.diagnosticTests && data.diagnosticTests.length > 0 && (
            <View style={styles.mb10}>
              <Text style={styles.fieldLabel}>Recommended Tests:</Text>
              <View style={styles.instructionsList}>
                {data.diagnosticTests.map((test, index) => (
                  <View key={index} style={styles.instructionItem}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.instructionText}>{test}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {data.dietaryAdvice && data.dietaryAdvice.length > 0 && (
            <View style={styles.mb10}>
              <Text style={styles.fieldLabel}>Dietary Advice:</Text>
              <View style={styles.instructionsList}>
                {data.dietaryAdvice.map((advice, index) => (
                  <View key={index} style={styles.instructionItem}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.instructionText}>{advice}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {data.restrictions && data.restrictions.length > 0 && (
            <View style={styles.mb10}>
              <Text style={styles.fieldLabel}>Restrictions:</Text>
              <View style={styles.instructionsList}>
                {data.restrictions.map((restriction, index) => (
                  <View key={index} style={styles.instructionItem}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.instructionText}>{restriction}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}

      {/* Footer with Signature */}
      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <View style={styles.signatureSection}>
            <View style={styles.signatureLine}>
              <Text style={styles.fieldLabel}>Doctor's Signature</Text>
              <Text style={styles.fieldValue}>Dr. {data.doctorName}</Text>
            </View>
          </View>

          <View style={styles.dateSection}>
            <Text style={styles.fieldLabel}>Date of Issue:</Text>
            <Text style={styles.fieldValue}>{format(new Date(), 'dd/MM/yyyy')}</Text>
          </View>
        </View>

        <Text style={styles.disclaimer}>
          This prescription is generated electronically and is valid for medical use.
          Please verify medication allergies and interactions before dispensing.
        </Text>
      </View>
    </Page>
  </Document>
)}

// Component Props
interface PrescriptionPrintButtonProps {
  prescriptionData: PrescriptionData
  variant?: 'default' | 'outline' | 'secondary' | 'destructive' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
  className?: string
}

// Main Export Component
export const PrescriptionPrintButton: React.FC<PrescriptionPrintButtonProps> = ({
  prescriptionData,
  variant = 'default',
  size = 'default',
  className = ''
}) => {
  const fileName = `uthsorgo_consultation_${prescriptionData.patientName.replace(/\s+/g, '_')}_${format(new Date(prescriptionData.consultationDate), 'yyyy-MM-dd')}.pdf`

  return (
    <PDFDownloadLink
      document={<PrescriptionPDF data={prescriptionData} />}
      fileName={fileName}
    >
      {({ blob, url, loading, error }) => (
        <Button
          variant={variant}
          size={size}
          className={className}
          disabled={loading}
        >
          {loading ? (
            <>
              <FileText className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Download Prescription
            </>
          )}
        </Button>
      )}
    </PDFDownloadLink>
  )
}

