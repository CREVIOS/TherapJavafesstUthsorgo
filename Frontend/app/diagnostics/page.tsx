export default function DiagnosticsPage() {
  if (typeof window !== "undefined") {
    window.location.replace("/doctor/diagnostics")
  }
  return null
}
