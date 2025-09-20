import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:provider/provider.dart';
import '../services/appointment_service.dart';
import '../models/appointment_models.dart';

class ProviderAppointmentsScreen extends StatefulWidget {
  const ProviderAppointmentsScreen({super.key});

  @override
  State<ProviderAppointmentsScreen> createState() => _ProviderAppointmentsScreenState();
}

class _ProviderAppointmentsScreenState extends State<ProviderAppointmentsScreen> {
  bool _isLoading = true;
  List<AppointmentModel> _appointments = [];
  String? _filterAppointmentId;

  @override
  void initState() {
    super.initState();
    _loadAppointments();
  }

  Future<void> _loadAppointments() async {
    final service = context.read<AppointmentService>();
    setState(() => _isLoading = true);
    final items = await service.getProviderAppointments();
    if (!mounted) return;
    setState(() {
      _appointments = items;
      _isLoading = false;
    });
  }

  void _openScanner() {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (_) {
        return Scaffold(
          backgroundColor: Colors.black,
          appBar: AppBar(
            backgroundColor: Colors.black,
            iconTheme: const IconThemeData(color: Colors.white),
            title: const Text('Scan Appointment QR', style: TextStyle(color: Colors.white)),
            actions: [
              IconButton(
                icon: const Icon(Icons.flash_on, color: Colors.white),
                onPressed: () {},
              )
            ],
          ),
          body: MobileScanner(
            onDetect: (capture) async {
              final barcodes = capture.barcodes;
              if (barcodes.isEmpty) return;
              final code = barcodes.first.rawValue ?? '';
              Navigator.of(context).pop();
              _handleScan(code);
            },
          ),
        );
      },
    );
  }

  Future<void> _handleScan(String raw) async {
    // Try to extract an appointment id from either raw UUID or JSON with `id`
    String? appointmentId = _extractAppointmentId(raw);
    if (appointmentId == null) {
      _showSnack('Invalid QR code');
      return;
    }

    final service = context.read<AppointmentService>();
    final foundLocal = _appointments.firstWhere(
      (a) => a.id == appointmentId,
      orElse: () => AppointmentModel(
        id: '',
        date: DateTime.now(),
        startTime: const TimeOfDay(hour: 0, minute: 0),
        durationMinutes: 0,
        consultationType: '',
        status: '',
      ),
    );

    AppointmentModel? appt = foundLocal.id.isEmpty ? null : foundLocal;
    appt ??= await service.getAppointmentById(appointmentId);

    if (appt == null) {
      _showSnack('Appointment not found');
      return;
    }

    setState(() => _filterAppointmentId = appt!.id);
    _showAppointmentDialog(appt);
  }

  void _showAppointmentDialog(AppointmentModel appt) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Appointment'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _row('Patient', appt.patientName ?? 'Unknown'),
            _row('Date', _formatDate(appt.date)),
            _row('Time', _formatTime(appt.startTime)),
            _row('Type', appt.consultationType),
            _row('Status', appt.status),
            if (appt.notes != null && appt.notes!.isNotEmpty) _row('Notes', appt.notes!),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              setState(() => _filterAppointmentId = null);
              Navigator.pop(context);
            },
            child: const Text('Show All'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filterAppointmentId == null
        ? _appointments
        : _appointments.where((a) => a.id == _filterAppointmentId).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Appointments (Provider)'),
        actions: [
          IconButton(
            tooltip: 'Scan QR',
            icon: const Icon(Icons.qr_code_scanner),
            onPressed: _openScanner,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadAppointments,
              child: ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: filtered.length,
                itemBuilder: (_, index) {
                  final appt = filtered[index];
                  return _AppointmentTile(
                    appt: appt,
                    onTap: () => _showAppointmentDialog(appt),
                  );
                },
              ),
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openScanner,
        icon: const Icon(Icons.qr_code_scanner),
        label: const Text('Scan QR'),
      ),
    );
  }

  String _formatDate(DateTime d) => '${d.day.toString().padLeft(2, '0')}-${d.month.toString().padLeft(2, '0')}-${d.year}';
  String _formatTime(TimeOfDay t) => '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

  Widget _row(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 110, child: Text(label, style: const TextStyle(fontWeight: FontWeight.w600))),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }

  void _showSnack(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  String? _extractAppointmentId(String raw) {
    final trimmed = raw.trim();
    final uuidRegex = RegExp(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}");
    if (uuidRegex.hasMatch(trimmed)) return trimmed;
    try {
      final decoded = json.decode(trimmed);
      if (decoded is Map && decoded['id'] is String && uuidRegex.hasMatch(decoded['id'])) {
        return decoded['id'];
      }
    } catch (_) {}
    return null;
  }
}

class _AppointmentTile extends StatelessWidget {
  final AppointmentModel appt;
  final VoidCallback onTap;

  const _AppointmentTile({required this.appt, required this.onTap});

  Color _statusColor(String status, BuildContext context) {
    switch (status.toUpperCase()) {
      case 'SCHEDULED':
        return Colors.blue.shade600;
      case 'COMPLETED':
        return Colors.green.shade600;
      case 'CANCELLED':
        return Colors.red.shade600;
      default:
        return Theme.of(context).colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: Colors.blue.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.event, color: Colors.blue),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(appt.patientName ?? 'Unknown Patient', style: const TextStyle(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 4),
                    Text('${appt.date.day.toString().padLeft(2, '0')}-${appt.date.month.toString().padLeft(2, '0')} • ${appt.startTime.hour.toString().padLeft(2, '0')}:${appt.startTime.minute.toString().padLeft(2, '0')}'),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: _statusColor(appt.status, context).withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  appt.status.toLowerCase(),
                  style: TextStyle(
                    color: _statusColor(appt.status, context),
                    fontWeight: FontWeight.w600,
                  ),
                ),
              )
            ],
          ),
        ),
      ),
    );
  }
} 