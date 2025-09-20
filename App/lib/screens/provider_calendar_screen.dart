import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../services/appointment_service.dart';
import '../models/appointment_models.dart';

class ProviderCalendarScreen extends StatefulWidget {
  const ProviderCalendarScreen({super.key});

  @override
  State<ProviderCalendarScreen> createState() => _ProviderCalendarScreenState();
}

class _ProviderCalendarScreenState extends State<ProviderCalendarScreen> {
  DateTime _focusedMonth = DateTime(DateTime.now().year, DateTime.now().month);
  DateTime _selectedDate = DateTime.now();
  bool _loading = false;
  List<AppointmentModel> _allAppointments = [];
  List<AppointmentModel> _dayAppointments = [];
  Map<DateTime, List<AppointmentModel>> _appointmentsByDate = {};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadAppointments());
  }

  Future<void> _loadAppointments() async {
    setState(() => _loading = true);
    final svc = context.read<AppointmentService>();
    final all = await svc.getProviderAppointments();
    
    // Group appointments by date
    final appointmentsByDate = <DateTime, List<AppointmentModel>>{};
    for (final appointment in all) {
      final dateKey = DateTime(appointment.date.year, appointment.date.month, appointment.date.day);
      appointmentsByDate.putIfAbsent(dateKey, () => []).add(appointment);
    }
    
    setState(() {
      _allAppointments = all;
      _appointmentsByDate = appointmentsByDate;
      _dayAppointments = _getAppointmentsForDate(_selectedDate);
      _loading = false;
    });
  }

  List<AppointmentModel> _getAppointmentsForDate(DateTime date) {
    final dateKey = DateTime(date.year, date.month, date.day);
    return _appointmentsByDate[dateKey] ?? [];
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
    String? appointmentId = _extractAppointmentId(raw);
    if (appointmentId == null) {
      _showSnack('Invalid QR code');
      return;
    }

    final service = context.read<AppointmentService>();
    final foundLocal = _allAppointments.firstWhere(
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

    _showAppointmentDialog(appt);
  }

  void _showAppointmentDialog(AppointmentModel appt) {
    showDialog(
      context: context,
      builder: (context) => Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                Colors.white,
                Colors.blue.withOpacity(0.05),
              ],
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Header
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [Colors.blue.withOpacity(0.15), Colors.blue.withOpacity(0.08)],
                      ),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: const Icon(Icons.medical_information_rounded, color: Colors.blue, size: 24),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Appointment Details',
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF1A1D29),
                          ),
                        ),
                        Text(
                          'ID: ${appt.id.substring(0, 8)}...',
                          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.close_rounded, color: Colors.grey),
                  ),
                ],
              ),
              
              const SizedBox(height: 24),
              
              // Patient info card
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.green.withOpacity(0.05),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.green.withOpacity(0.1)),
                ),
                child: Column(
                  children: [
                    _detailRow(Icons.person_rounded, 'Patient', appt.patientName ?? 'Unknown Patient', Colors.green),
                    const SizedBox(height: 12),
                    _detailRow(Icons.calendar_today_rounded, 'Date', _formatDate(appt.date), Colors.blue),
                    const SizedBox(height: 12),
                    _detailRow(Icons.access_time_rounded, 'Time', _formatTime(appt.startTime), Colors.orange),
                    const SizedBox(height: 12),
                    _detailRow(Icons.medical_services_rounded, 'Type', appt.consultationType, Colors.purple),
                    const SizedBox(height: 12),
                    _detailRow(Icons.info_outline_rounded, 'Status', appt.status, _getStatusColor(appt.status)),
                    if (appt.notes != null && appt.notes!.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      _detailRow(Icons.note_rounded, 'Notes', appt.notes!, Colors.grey),
                    ],
                  ],
                ),
              ),
              
              const SizedBox(height: 24),
              
              // Action buttons
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close_rounded),
                      label: const Text('Close'),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: appt.status.toUpperCase() != 'CONFIRMED' 
                          ? () => _confirmAppointment(appt)
                          : null,
                      icon: Icon(appt.status.toUpperCase() == 'CONFIRMED' 
                          ? Icons.check_circle_rounded 
                          : Icons.check_rounded),
                      label: Text(appt.status.toUpperCase() == 'CONFIRMED' 
                          ? 'Confirmed' 
                          : 'Confirm'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: appt.status.toUpperCase() == 'CONFIRMED' 
                            ? Colors.green 
                            : Colors.blue,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _detailRow(IconData icon, String label, String value, Color color) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: color.withOpacity(0.1),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: color, size: 16),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: Colors.grey,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF1A1D29),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Future<void> _confirmAppointment(AppointmentModel appt) async {
    try {
      await context.read<AppointmentService>().confirmAppointment(appt.id);
      await _loadAppointments();
      if (mounted) {
        Navigator.pop(context);
        _showSnack('Appointment confirmed successfully');
      }
    } catch (e) {
      _showSnack('Failed to confirm appointment');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      body: RefreshIndicator(
        onRefresh: _loadAppointments,
        child: CustomScrollView(
          slivers: [
            // Enhanced app bar
            SliverAppBar(
              expandedHeight: 120,
              floating: false,
              pinned: true,
              elevation: 0,
              backgroundColor: Colors.transparent,
              flexibleSpace: FlexibleSpaceBar(
                background: Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        const Color(0xFFF8F9FA).withOpacity(0.95),
                        const Color(0xFFF8F9FA).withOpacity(0.8),
                      ],
                    ),
                  ),
                  child: SafeArea(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          Text(
                            'Calendar',
                            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF1A1D29),
                            ),
                          ),
                          Text(
                            'Manage your appointments',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: Colors.grey[600],
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              actions: [
                IconButton(
                  tooltip: 'Scan QR',
                  onPressed: _openScanner,
                  icon: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.9),
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.1),
                          blurRadius: 10,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: const Icon(Icons.qr_code_scanner_rounded, color: Color(0xFF1A1D29), size: 18),
                  ),
                ),
                const SizedBox(width: 16),
              ],
            ),
            
            // Calendar and appointments
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Calendar header
                    _CalendarHeader(
                      month: _focusedMonth,
                      onPrev: () => setState(() => _focusedMonth = DateTime(_focusedMonth.year, _focusedMonth.month - 1)),
                      onNext: () => setState(() => _focusedMonth = DateTime(_focusedMonth.year, _focusedMonth.month + 1)),
                    ),
                    
                    const SizedBox(height: 20),
                    
                    // Enhanced calendar
                    _EnhancedCalendarGrid(
                      month: _focusedMonth,
                      selected: _selectedDate,
                      appointmentsByDate: _appointmentsByDate,
                      onSelect: (d) {
                        setState(() => _selectedDate = d);
                        setState(() => _dayAppointments = _getAppointmentsForDate(d));
                      },
                    ),
                    
                    const SizedBox(height: 32),
                    
                    // Selected day appointments
                    _DayAppointmentsSection(
                      selectedDate: _selectedDate,
                      appointments: _dayAppointments,
                      loading: _loading,
                      onAppointmentTap: _showAppointmentDialog,
                      onConfirm: _confirmAppointment,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openScanner,
        backgroundColor: const Color(0xFF667EEA),
        icon: const Icon(Icons.qr_code_scanner_rounded, color: Colors.white),
        label: const Text('Scan QR', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toUpperCase()) {
      case 'SCHEDULED':
        return Colors.blue;
      case 'CONFIRMED':
        return Colors.green;
      case 'COMPLETED':
        return Colors.purple;
      case 'CANCELLED':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  String _formatDate(DateTime d) => '${d.day.toString().padLeft(2, '0')}-${d.month.toString().padLeft(2, '0')}-${d.year}';
  String _formatTime(TimeOfDay t) => '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

  void _showSnack(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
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

class _CalendarHeader extends StatelessWidget {
  final DateTime month;
  final VoidCallback onPrev;
  final VoidCallback onNext;
  const _CalendarHeader({required this.month, required this.onPrev, required this.onNext});

  @override
  Widget build(BuildContext context) {
    final monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          '${monthNames[month.month - 1]} ${month.year}',
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.w800,
            color: const Color(0xFF1A1D29),
          ),
        ),
        Row(
          children: [
            IconButton(
              onPressed: onPrev,
              icon: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: const Icon(Icons.chevron_left_rounded, color: Color(0xFF1A1D29)),
              ),
            ),
            const SizedBox(width: 8),
            IconButton(
              onPressed: onNext,
              icon: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: const Icon(Icons.chevron_right_rounded, color: Color(0xFF1A1D29)),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _EnhancedCalendarGrid extends StatelessWidget {
  final DateTime month;
  final DateTime selected;
  final Map<DateTime, List<AppointmentModel>> appointmentsByDate;
  final ValueChanged<DateTime> onSelect;

  const _EnhancedCalendarGrid({
    required this.month,
    required this.selected,
    required this.appointmentsByDate,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    final first = DateTime(month.year, month.month, 1);
    final firstWeekday = first.weekday % 7;
    final daysInMonth = DateTime(month.year, month.month + 1, 0).day;
    final totalCells = firstWeekday + daysInMonth;
    final rows = (totalCells / 7).ceil();

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          // Day headers
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: const [
              _DayHeader('MON'), _DayHeader('TUE'), _DayHeader('WED'), 
              _DayHeader('THU'), _DayHeader('FRI'), _DayHeader('SAT'), _DayHeader('SUN'),
            ],
          ),
          const SizedBox(height: 16),
          
          // Calendar grid
          Column(
            children: List.generate(rows, (r) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: List.generate(7, (c) {
                    final index = r * 7 + c;
                    final dayNum = index - firstWeekday + 1;
                    final inMonth = dayNum >= 1 && dayNum <= daysInMonth;
                    final date = inMonth ? DateTime(month.year, month.month, dayNum) : null;
                    final isSelected = date != null && 
                        date.year == selected.year && 
                        date.month == selected.month && 
                        date.day == selected.day;
                    
                    final dateKey = date != null ? DateTime(date.year, date.month, date.day) : null;
                    final dayAppointments = dateKey != null ? (appointmentsByDate[dateKey] ?? []) : <AppointmentModel>[];
                    
                    return Expanded(
                      child: AspectRatio(
                        aspectRatio: 1,
                        child: GestureDetector(
                          onTap: date == null ? null : () => onSelect(date),
                          child: Container(
                            margin: const EdgeInsets.all(2),
                            decoration: BoxDecoration(
                              color: isSelected 
                                  ? const Color(0xFF667EEA)
                                  : Colors.transparent,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                // Day number
                                Text(
                                  inMonth ? '$dayNum' : '',
                                  style: TextStyle(
                                    color: isSelected 
                                        ? Colors.white 
                                        : const Color(0xFF1A1D29),
                                    fontWeight: FontWeight.w700,
                                    fontSize: 16,
                                  ),
                                ),
                                
                                // Appointment indicators
                                if (dayAppointments.isNotEmpty && !isSelected)
                                  Positioned(
                                    bottom: 4,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFF667EEA),
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: Text(
                                        '${dayAppointments.length}',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 10,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }
}

class _DayHeader extends StatelessWidget {
  final String text;
  const _DayHeader(this.text);
  
  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Text(
          text,
          style: TextStyle(
            color: Colors.grey[600],
            fontWeight: FontWeight.w600,
            fontSize: 12,
          ),
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}

class _DayAppointmentsSection extends StatelessWidget {
  final DateTime selectedDate;
  final List<AppointmentModel> appointments;
  final bool loading;
  final Function(AppointmentModel) onAppointmentTap;
  final Function(AppointmentModel) onConfirm;

  const _DayAppointmentsSection({
    required this.selectedDate,
    required this.appointments,
    required this.loading,
    required this.onAppointmentTap,
    required this.onConfirm,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(
              'Appointments',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w800,
                color: const Color(0xFF1A1D29),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              '${selectedDate.day.toString().padLeft(2, '0')}/${selectedDate.month.toString().padLeft(2, '0')}',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: Colors.grey[600],
                fontWeight: FontWeight.w600,
              ),
            ),
            const Spacer(),
            if (appointments.isNotEmpty)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: const Color(0xFF667EEA).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${appointments.length} appointments',
                  style: const TextStyle(
                    color: Color(0xFF667EEA),
                    fontWeight: FontWeight.w600,
                    fontSize: 12,
                  ),
                ),
              ),
          ],
        ),
        
        const SizedBox(height: 16),
        
        if (loading)
          const Center(
            child: Padding(
              padding: EdgeInsets.all(32),
              child: CircularProgressIndicator(),
            ),
          )
        else if (appointments.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(32),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.05),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.grey.withOpacity(0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.event_busy_rounded, color: Colors.grey[400], size: 32),
                ),
                const SizedBox(height: 16),
                Text(
                  'No appointments scheduled',
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: Colors.grey[600],
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          )
        else
          ...appointments.map((appointment) => _AppointmentCard(
                appointment: appointment,
                onTap: () => onAppointmentTap(appointment),
                onConfirm: () => onConfirm(appointment),
              )),
      ],
    );
  }
}

class _AppointmentCard extends StatelessWidget {
  final AppointmentModel appointment;
  final VoidCallback onTap;
  final VoidCallback onConfirm;

  const _AppointmentCard({
    required this.appointment,
    required this.onTap,
    required this.onConfirm,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 15,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Row(
              children: [
                // Time indicator
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        const Color(0xFF11998E).withOpacity(0.15),
                        const Color(0xFF38EF7D).withOpacity(0.15),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Column(
                    children: [
                      Icon(
                        Icons.access_time_rounded,
                        color: const Color(0xFF11998E),
                        size: 20,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${appointment.startTime.hour.toString().padLeft(2, '0')}:${appointment.startTime.minute.toString().padLeft(2, '0')}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF11998E),
                        ),
                      ),
                    ],
                  ),
                ),
                
                const SizedBox(width: 16),
                
                // Appointment details
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        appointment.patientName ?? 'Unknown Patient',
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF1A1D29),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        appointment.consultationType,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: Colors.grey[600],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: _getStatusColor(appointment.status).withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          appointment.status.toLowerCase(),
                          style: TextStyle(
                            color: _getStatusColor(appointment.status),
                            fontWeight: FontWeight.w600,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                
                // Action buttons
                Column(
                  children: [
                    IconButton(
                      onPressed: onTap,
                      icon: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: Colors.blue.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.arrow_forward_ios_rounded, color: Colors.blue, size: 16),
                      ),
                    ),
                    if (appointment.status.toUpperCase() != 'CONFIRMED')
                      TextButton(
                        onPressed: onConfirm,
                        style: TextButton.styleFrom(
                          backgroundColor: Colors.green.withOpacity(0.1),
                          foregroundColor: Colors.green,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        ),
                        child: const Text('Confirm', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toUpperCase()) {
      case 'SCHEDULED':
        return Colors.blue;
      case 'CONFIRMED':
        return Colors.green;
      case 'COMPLETED':
        return Colors.purple;
      case 'CANCELLED':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}