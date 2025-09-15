export default function AppointmentsPage() {
  if (typeof window !== "undefined") {
    window.location.replace("/doctor/appointments")
  }
  return null
}
