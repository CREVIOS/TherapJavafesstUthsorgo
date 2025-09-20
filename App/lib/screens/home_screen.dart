import 'dart:ui';
import 'package:flutter/material.dart';
import 'medical_analysis_screen.dart';
import 'booking_screen.dart';
import 'health_profile_screen.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../services/auth_service.dart';
import 'provider_appointments_screen.dart';
import 'patient_health_screen.dart';
import '../services/appointment_service.dart';
import '../services/health_profile_service.dart';
import '../models/appointment_models.dart';
import 'provider_calendar_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  AppointmentModel? _nextAppointment;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await _loadData();
    });
  }

  Future<void> _loadData() async {
    final auth = context.read<AuthService>();
    final profile = context.read<HealthProfileService>();
    final apptSvc = context.read<AppointmentService>();

    // Ensure profile data (for metrics and name) is loaded for patients
    if (auth.role == AppRole.patient) {
      await profile.loadPatientProfile();
      final appts = await apptSvc.getUpcomingAppointments();
      if (appts.isNotEmpty) {
        setState(() => _nextAppointment = appts.first);
      }
    } else {
      await profile.loadProviderProfile();
      final appts = await apptSvc.getProviderAppointments();
      if (appts.isNotEmpty) {
        setState(() => _nextAppointment = appts.first);
      }
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final role = context.watch<AuthService>().role;
    final isProvider = role == AppRole.provider || role == AppRole.admin;
    final profileService = context.watch<HealthProfileService>();

    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      body: Stack(
        children: [
          // Background gradient
          Container(
            decoration: const BoxDecoration(
              gradient: RadialGradient(
                center: Alignment.topRight,
                radius: 1.2,
                colors: [
                  Color(0xFFE3F2FD),
                  Color(0xFFF8F9FA),
                ],
              ),
            ),
          ),

          // Main content
          SafeArea(
            child: RefreshIndicator(
              onRefresh: _loadData,
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(24.0, 20.0, 24.0, 140.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 4),

                    // Greeting header like the reference
                    _buildGreetingHeader(profileService).animate().fadeIn(duration: 400.ms).slideY(begin: -0.2),

                    const SizedBox(height: 20),

                    if (!isProvider) ...[
                      _buildNextAppointmentCard().animate().fadeIn(duration: 400.ms, delay: 100.ms).slideX(begin: -0.2),

                      const SizedBox(height: 16),

                      _buildHealthMetricsCompact(profileService).animate().fadeIn(duration: 400.ms, delay: 150.ms).slideX(begin: 0.2),

                      const SizedBox(height: 24),
                    ],
                    if (isProvider) ...[
                      _buildNextAppointmentCard().animate().fadeIn(duration: 400.ms, delay: 100.ms).slideX(begin: -0.2),
                      const SizedBox(height: 24),
                    ],

                    // Quick actions (keep existing flows)
                    Row(
                      children: [
                        Expanded(
                          child: _buildQuickAction(
                            icon: Icons.favorite,
                            label: 'Analysis',
                            color: const Color(0xFF667EEA),
                            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const MedicalAnalysisScreen())),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _buildQuickAction(
                            icon: isProvider ? Icons.qr_code_scanner : Icons.calendar_today_rounded,
                            label: isProvider ? 'Appointments' : 'Booking',
                            color: const Color(0xFFFF6B6B),
                            onTap: () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => isProvider
                                    ? const ProviderCalendarScreen()
                                    : const BookingScreen(),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _buildQuickAction(
                            icon: Icons.person_pin_rounded,
                            label: 'Profile',
                            color: const Color(0xFF4ECDC4),
                            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const HealthProfileScreen())),
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 24),

                    // Health section shortcut
                    if (!isProvider)
                      _buildModernFeatureCard(
                        context,
                        title: 'Health',
                        subtitle: 'Medications and tests',
                        icon: Icons.health_and_safety,
                        gradient: const LinearGradient(colors: [Color(0xFF11998E), Color(0xFF38EF7D)]),
                        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PatientHealthScreen())),
                      ).animate().fadeIn(duration: 400.ms, delay: 200.ms).slideX(begin: 0.2),
                  ],
                ),
              ),
            ),
          ),

          // Modern bottom navigation
          Positioned(
            left: 24,
            right: 24,
            bottom: 40,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(28),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(28),
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [
                        Colors.white.withOpacity(0.9),
                        Colors.white.withOpacity(0.7),
                      ],
                    ),
                    border: Border.all(
                      color: Colors.white.withOpacity(0.3),
                      width: 1,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.1),
                        blurRadius: 20,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceAround,
                      children: [
                        _ModernBottomItem(
                          icon: Icons.favorite,
                          label: 'Analysis',
                          color: const Color(0xFF667EEA),
                          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const MedicalAnalysisScreen())),
                        ),
                        _ModernBottomItem(
                          icon: isProvider ? Icons.qr_code_scanner : Icons.calendar_today_rounded,
                          label: isProvider ? 'Appointments' : 'Booking',
                          color: const Color(0xFFFF6B6B),
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => isProvider
                                  ? const ProviderCalendarScreen()
                                  : const BookingScreen(),
                            ),
                          ),
                        ),
                        _ModernBottomItem(
                          icon: Icons.health_and_safety,
                          label: 'Health',
                          color: const Color(0xFF11998E),
                          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PatientHealthScreen())),
                        ),
                        _ModernBottomItem(
                          icon: Icons.person_pin_rounded,
                          label: 'Profile',
                          color: const Color(0xFF4ECDC4),
                          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const HealthProfileScreen())),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ).animate().fadeIn(duration: 600.ms, delay: 300.ms).slideY(begin: 1),
        ],
      ),
    );
  }

  Widget _buildGreetingHeader(HealthProfileService profileService) {
    final name = profileService.patientProfile != null
        ? (profileService.patientProfile!['users']?['name'] ?? 'There')
        : 'There';

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Hello, $name!', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                Text('Welcome back', style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: const Color(0xFF6B7280))),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFF4F6FA),
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Icon(Icons.notifications_active_outlined, color: Color(0xFF667EEA)),
          ),
          const SizedBox(width: 10),
          CircleAvatar(
            radius: 22,
            backgroundColor: const Color(0xFFE6F2FF),
            child: Text(name.toString().isNotEmpty ? name.toString().trim()[0].toUpperCase() : 'U',
                style: const TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF1A1D29))),
          )
        ],
      ),
    );
  }

  Widget _buildNextAppointmentCard() {
    final appt = _nextAppointment;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        gradient: const LinearGradient(colors: [Color(0xFFB2F5EA), Color(0xFF81E6D9)]),
        boxShadow: [
          BoxShadow(color: Colors.teal.withOpacity(0.15), blurRadius: 18, offset: const Offset(0, 8)),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(color: Colors.white.withOpacity(0.9), borderRadius: BorderRadius.circular(14)),
            child: const Icon(Icons.folder_open_rounded, color: Colors.teal, size: 24),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Next appointment', style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF1A1D29))),
                const SizedBox(height: 6),
                if (_loading)
                  Text('Loading...', style: Theme.of(context).textTheme.bodySmall)
                else if (appt == null)
                  Text('No upcoming appointment', style: Theme.of(context).textTheme.bodySmall)
                else
                  Row(
                    children: [
                      const Icon(Icons.schedule, size: 16, color: Color(0xFF1A1D29)),
                      const SizedBox(width: 6),
                      Text(_formatApptTime(appt), style: Theme.of(context).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600)),
                    ],
                  ),
              ],
            ),
          ),
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(color: Colors.white.withOpacity(0.9), borderRadius: BorderRadius.circular(20)),
            child: const Icon(Icons.arrow_forward_ios_rounded, size: 18, color: Color(0xFF1A1D29)),
          )
        ],
      ),
    );
  }

  String _formatApptTime(AppointmentModel appt) {
    final d = appt.date;
    final t = appt.startTime;
    final dd = '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}';
    final hh = t.hour.toString().padLeft(2, '0');
    final mm = t.minute.toString().padLeft(2, '0');
    final endH = appt.endTime.hour.toString().padLeft(2, '0');
    final endM = appt.endTime.minute.toString().padLeft(2, '0');
    return '$dd  $hh:$mm - $endH:$endM';
  }

  Widget _buildHealthMetricsCompact(HealthProfileService profileService) {
    final metrics = profileService.healthMetrics;

    double? heartRate;
    String? bpText;

    for (final m in metrics) {
      final type = (m['metric_type']?.toString() ?? '').toLowerCase();
      if (heartRate == null && type.contains('heart')) {
        final v = m['value'];
        if (v is num) heartRate = v.toDouble();
      }
      if (bpText == null && type.contains('blood')) {
        final v = m['value'];
        final unit = m['unit']?.toString() ?? '';
        bpText = '${v ?? '-'} $unit';
      }
      if (heartRate != null && bpText != null) break;
    }

    return Row(
      children: [
        Expanded(
          child: _metricTile(
            title: 'Heart Rate',
            value: heartRate != null ? '${heartRate!.toStringAsFixed(0)} BPM' : '—',
            accent: const Color(0xFF2DD4BF),
            child: _miniBars(color: const Color(0xFF2DD4BF)),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: _metricTile(
            title: 'Blood Pressure',
            value: bpText ?? '—',
            accent: const Color(0xFFFF6B6B),
            child: _miniLine(color: const Color(0xFFFF6B6B)),
          ),
        ),
      ],
    );
  }

  Widget _metricTile({required String title, required String value, required Color accent, required Widget child}) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 16, offset: const Offset(0, 8)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(color: accent.withOpacity(0.12), borderRadius: BorderRadius.circular(10)),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          child,
          const SizedBox(height: 12),
          Text(value, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }

  Widget _miniBars({required Color color}) {
    return SizedBox(
      height: 46,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(7, (i) {
          final h = [18.0, 12, 28, 36, 22, 10, 16][i];
          return Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 2),
              child: Container(
                height: h.toDouble(),
                decoration: BoxDecoration(
                  color: color.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(6),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _miniLine({required Color color}) {
    return SizedBox(
      height: 46,
      child: CustomPaint(
        painter: _SparklinePainter(color),
      ),
    );
  }

  Widget _buildQuickAction({required IconData icon, required String label, required Color color, required VoidCallback onTap}) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Column(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(color: color.withOpacity(0.12), borderRadius: BorderRadius.circular(14)),
                child: Icon(icon, color: color),
              ),
              const SizedBox(height: 8),
              Text(label, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: const Color(0xFF6B7280), fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildModernFeatureCard(
      BuildContext context, {
        required String title,
        required String subtitle,
        required IconData icon,
        required LinearGradient gradient,
        required VoidCallback onTap,
      }) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.08),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onTap,
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Colors.white.withOpacity(0.9),
                    Colors.white.withOpacity(0.7),
                  ],
                ),
                border: Border.all(
                  color: Colors.white.withOpacity(0.3),
                  width: 1,
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      gradient: gradient,
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: gradient.colors.first.withOpacity(0.3),
                          blurRadius: 12,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Icon(
                      icon,
                      color: Colors.white,
                      size: 28,
                    ),
                  ),
                  const SizedBox(width: 20),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF1A1D29),
                            letterSpacing: -0.3,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          subtitle,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: const Color(0xFF6B7280),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: gradient.colors.first.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      Icons.arrow_forward_ios_rounded,
                      color: gradient.colors.first,
                      size: 18,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _SparklinePainter extends CustomPainter {
  final Color color;
  _SparklinePainter(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    final path = Path();
    final points = [
      Offset(0, size.height * 0.6),
      Offset(size.width * 0.2, size.height * 0.4),
      Offset(size.width * 0.4, size.height * 0.55),
      Offset(size.width * 0.6, size.height * 0.35),
      Offset(size.width * 0.8, size.height * 0.5),
      Offset(size.width, size.height * 0.4),
    ];
    path.moveTo(points.first.dx, points.first.dy);
    for (final p in points.skip(1)) {
      path.lineTo(p.dx, p.dy);
    }

    final gradient = LinearGradient(
      colors: [color.withOpacity(0.25), Colors.transparent],
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
    );

    final fillPath = Path.from(path)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();

    final rect = Rect.fromLTWH(0, 0, size.width, size.height);
    final paintFill = Paint()
      ..shader = gradient.createShader(rect)
      ..style = PaintingStyle.fill;

    canvas.drawPath(fillPath, paintFill);
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _ModernBottomItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _ModernBottomItem({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: color.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  icon,
                  color: color,
                  size: 22,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: const Color(0xFF6B7280),
                  fontWeight: FontWeight.w600,
                  fontSize: 11,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}