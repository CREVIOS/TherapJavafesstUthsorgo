export default function PatientsPage() {
  if (typeof window !== "undefined") {
    window.location.replace("/doctor/patients")
  }
  return null
}
