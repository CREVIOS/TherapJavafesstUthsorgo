// booking_screen.dart
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../services/appointment_service.dart';
import '../services/api_service.dart';
import '../widgets/appointment_widgets.dart';
import '../models/appointment_models.dart';
import 'video_call_screen.dart';
import '../utils/agora_config.dart';

class BookingScreen extends StatefulWidget {
  final String? prefillDepartment;
  final String? prefillDoctorId;
  final String? triageFirstAid;

  const BookingScreen({
    super.key,
    this.prefillDepartment,
    this.prefillDoctorId,
    this.triageFirstAid,
  });

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> with TickerProviderStateMixin {
  late final TabController _tabController;
  late final AppointmentService _appointmentService;
  late final ApiService _apiService;

  // Multi-step booking state
  int _currentStep = 1;
  String? _selectedDepartment;
  ProviderModel? _selectedProvider;
  DateTime? _selectedDate;
  TimeSlot? _selectedTimeSlot;
  String _consultationType = 'VIDEO';

  // Triage state
  final TextEditingController _symptomsController = TextEditingController();
  bool _isAnalyzing = false;
  String? _recommendedDepartment;
  String? _firstAid;

  // Data
  List<String> _departments = [];
  List<ProviderModel> _providers = [];
  List<AppointmentModel> _upcomingAppointments = [];
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _appointmentService = context.read<AppointmentService>();
    _apiService = context.read<ApiService>();

    _initialize();

    // Handle prefill from triage
    if (widget.prefillDepartment != null) {
      _selectedDepartment = widget.prefillDepartment;
      _recommendedDepartment = widget.prefillDepartment;
      _firstAid = widget.triageFirstAid;
      _currentStep = 2;
      _loadProviders();
    }
  }

  Future<void> _initialize() async {
    await _loadDepartments();
    await _loadUpcomingAppointments();
  }

  Future<void> _loadDepartments() async {
    try {
      final departments = await _appointmentService.getDepartments();
      setState(() => _departments = departments);
    } catch (e) {
      _showError('Failed to load departments');
    }
  }

  Future<void> _loadProviders() async {
    if (_selectedDepartment == null) return;

    setState(() => _isLoading = true);
    try {
      final providers = await _appointmentService.getProvidersByDepartment(_selectedDepartment!);
      setState(() {
        _providers = providers;
        _isLoading = false;
      });

      // Auto-select if prefilled
      if (widget.prefillDoctorId != null && _currentStep == 2) {
        final prefilled = providers.firstWhere(
              (p) => p.id == widget.prefillDoctorId,
          orElse: () => providers.first,
        );
        _selectProvider(prefilled);
      }
    } catch (e) {
      setState(() => _isLoading = false);
      _showError('Failed to load providers');
    }
  }

  Future<void> _loadUpcomingAppointments() async {
    try {
      final appointments = await _appointmentService.getUpcomingAppointments();
      setState(() => _upcomingAppointments = appointments);
    } catch (e) {
      _showError('Failed to load appointments');
    }
  }

  Future<void> _analyzeSymptomsWithTriage() async {
    if (_symptomsController.text.trim().isEmpty) return;

    setState(() => _isAnalyzing = true);
    try {
      final result = await _apiService.triage(_symptomsController.text);
      setState(() {
        _recommendedDepartment = (result['department'] ?? '').toString().replaceAll(RegExp(r'\(.*\)'), '').trim();
        _firstAid = result['first_aid']?.toString();
        _isAnalyzing = false;

        if (_recommendedDepartment != null && _recommendedDepartment!.isNotEmpty) {
          _selectedDepartment = _recommendedDepartment;
          _currentStep = 2;
          _loadProviders();
        }
      });
    } catch (e) {
      setState(() => _isAnalyzing = false);
      _showError('Failed to analyze symptoms');
    }
  }

  void _selectDepartment(String department) {
    setState(() {
      _selectedDepartment = department;
      _currentStep = 2;
      _providers = [];
      _selectedProvider = null;
    });
    _loadProviders();
  }

  void _selectProvider(ProviderModel provider) {
    setState(() {
      _selectedProvider = provider;
      _currentStep = 3;
      _selectedDate = null;
      _selectedTimeSlot = null;
    });
  }

  Future<void> _confirmBooking() async {
    if (_selectedProvider == null || _selectedDate == null || _selectedTimeSlot == null) {
      _showError('Please complete all booking details');
      return;
    }

    setState(() => _isLoading = true);
    try {
      await _appointmentService.createAppointment(
        providerId: _selectedProvider!.id,
        date: _selectedDate!,
        timeSlot: _selectedTimeSlot!,
        consultationType: _consultationType,
        notes: 'Booked through ${_selectedDepartment} department',
      );

      // Reset and refresh
      setState(() {
        _currentStep = 1;
        _selectedDepartment = null;
        _selectedProvider = null;
        _selectedDate = null;
        _selectedTimeSlot = null;
        _consultationType = 'VIDEO';
        _isLoading = false;
      });

      await _loadUpcomingAppointments();
      _showSuccess('Appointment booked successfully!');

    } catch (e) {
      setState(() => _isLoading = false);
      _showError('Failed to book appointment: $e');
    }
  }

  void _goBack() {
    setState(() {
      if (_currentStep == 3) {
        _currentStep = 2;
        _selectedProvider = null;
        _selectedDate = null;
        _selectedTimeSlot = null;
      } else if (_currentStep == 2) {
        _currentStep = 1;
        _selectedDepartment = null;
        _providers = [];
      }
    });
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.2),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.error_outline, color: Colors.white, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(child: Text(message, style: const TextStyle(fontWeight: FontWeight.w500))),
          ],
        ),
        backgroundColor: const Color(0xFFDC2626),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        margin: const EdgeInsets.all(20),
        elevation: 6,
      ),
    );
  }

  void _showSuccess(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.2),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.check_circle_outline, color: Colors.white, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(child: Text(message, style: const TextStyle(fontWeight: FontWeight.w500))),
          ],
        ),
        backgroundColor: const Color(0xFF10B981),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        margin: const EdgeInsets.all(20),
        elevation: 6,
      ),
    );
  }

  void _joinVideo(AppointmentModel appointment) {
    final channel = appointment.videoRoom ?? 'appointment_${appointment.id}';
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => VideoCallScreen(
          appId: AgoraConfig.appId,
          channelName: channel,
          token: null,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFB),
      body: Container(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment.topRight,
            radius: 1.2,
            colors: [
              Color(0xFFE3F2FD),
              Color(0xFFF8FAFB),
            ],
          ),
        ),
        child: SafeArea(
          child: Column(
            children: [
              // Modern App Bar
              _buildModernAppBar(),

              // Tab Bar
              _buildTabBar(),

              // Content
              Expanded(
                child: TabBarView(
                  controller: _tabController,
                  children: [
                    _buildBookingTab(),
                    _buildUpcomingTab(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildModernAppBar() {
    return ClipRRect(
      borderRadius: const BorderRadius.only(
        bottomLeft: Radius.circular(24),
        bottomRight: Radius.circular(24),
      ),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                Colors.white.withOpacity(0.9),
                Colors.white.withOpacity(0.75),
              ],
            ),
            border: Border(
              bottom: BorderSide(color: Colors.white.withOpacity(0.3), width: 1),
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.06),
                offset: const Offset(0, 4),
                blurRadius: 12,
              ),
            ],
          ),
          child: Row(
            children: [
              Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: () {
                    if (_currentStep > 1) {
                      _goBack();
                    } else {
                      Navigator.of(context).maybePop();
                    }
                  },
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFFF4F6FA),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                    ),
                    padding: const EdgeInsets.all(12),
                    child: const Icon(Icons.arrow_back_ios_new, size: 18, color: Color(0xFF374151)),
                  ),
                ),
              ).animate().scale(begin: const Offset(0.9, 0.9)).fadeIn(duration: 300.ms),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _getStepTitle(),
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF1A1D29),
                        height: 1.2,
                      ),
                    ).animate().fadeIn(duration: 400.ms).slideX(begin: -0.1),
                    const SizedBox(height: 4),
                    Text(
                      _getStepSubtitle(),
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w500,
                        color: Color(0xFF6B7280),
                        height: 1.3,
                      ),
                    ).animate().fadeIn(duration: 400.ms, delay: 100.ms).slideX(begin: -0.1),
                  ],
                ),
              ),
              _buildStepIndicator(),
            ],
          ),
        ),
      ),
    );
  }

  String _getStepTitle() {
    switch (_currentStep) {
      case 1: return 'Choose Department';
      case 2: return _selectedDepartment ?? 'Select Doctor';
      case 3: return 'Schedule Time';
      default: return 'Book Appointment';
    }
  }

  String _getStepSubtitle() {
    switch (_currentStep) {
      case 1: return 'Select your medical specialty';
      case 2: return 'Pick your preferred doctor';
      case 3: return 'Choose date and time';
      default: return '';
    }
  }

  Widget _buildStepIndicator() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF6366F1), Color(0xFF8B5CF6)],
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF6366F1).withOpacity(0.25),
            offset: const Offset(0, 4),
            blurRadius: 12,
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            'Step $_currentStep',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(width: 8),
          ...List.generate(3, (index) {
            final step = index + 1;
            final isActive = step <= _currentStep;
            return Container(
              margin: EdgeInsets.only(left: index > 0 ? 6 : 0),
              width: isActive ? 16 : 8,
              height: 8,
              decoration: BoxDecoration(
                color: isActive ? Colors.white : Colors.white.withOpacity(0.4),
                borderRadius: BorderRadius.circular(4),
              ),
            ).animate().scale(
              duration: 300.ms,
              curve: Curves.easeOutBack,
            );
          }),
        ],
      ),
    ).animate().scale(begin: const Offset(0.9, 0.9)).fadeIn(duration: 500.ms);
  }

  Widget _buildTabBar() {
    return Container(
      margin: const EdgeInsets.fromLTRB(20, 8, 20, 16),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
          child: Container(
            padding: const EdgeInsets.all(6),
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
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.08),
                  offset: const Offset(0, 2),
                  blurRadius: 8,
                ),
              ],
            ),
            child: TabBar(
              controller: _tabController,
              indicator: BoxDecoration(
                borderRadius: BorderRadius.circular(12),
                gradient: const LinearGradient(
                  colors: [Color(0xFF6366F1), Color(0xFF8B5CF6)],
                ),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF6366F1).withOpacity(0.3),
                    offset: const Offset(0, 4),
                    blurRadius: 8,
                  ),
                ],
              ),
              indicatorSize: TabBarIndicatorSize.tab,
              labelColor: Colors.white,
              unselectedLabelColor: const Color(0xFF6B7280),
              labelStyle: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
              ),
              unselectedLabelStyle: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w500,
              ),
              tabs: [
                Tab(
                  height: 48,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.add_circle_outline_rounded, size: 20),
                      const SizedBox(width: 8),
                      const Text('Book New'),
                    ],
                  ),
                ),
                Tab(
                  height: 48,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.calendar_today_rounded, size: 20),
                      const SizedBox(width: 8),
                      const Text('Upcoming'),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ).animate().fadeIn(duration: 600.ms).slideY(begin: -0.1);
  }

  Widget _buildBookingTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Column(
        children: [
          // AI Triage Card
          if (_currentStep == 1) ...[
            _buildTriageCard(),
            const SizedBox(height: 24),
          ],

          // Multi-step content
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 400),
            switchInCurve: Curves.easeInOut,
            switchOutCurve: Curves.easeInOut,
            transitionBuilder: (Widget child, Animation<double> animation) {
              return SlideTransition(
                position: animation.drive(
                  Tween<Offset>(
                    begin: const Offset(0.3, 0),
                    end: Offset.zero,
                  ).chain(CurveTween(curve: Curves.easeInOut)),
                ),
                child: FadeTransition(opacity: animation, child: child),
              );
            },
            child: _buildStepContent(),
          ),

          const SizedBox(height: 32),
        ],
      ),
    );
  }

  Widget _buildTriageCard() {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF6366F1), Color(0xFF8B5CF6)],
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF6366F1).withOpacity(0.3),
            offset: const Offset(0, 8),
            blurRadius: 24,
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(Icons.psychology_rounded, color: Colors.white, size: 28),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'AI Doctor Matching',
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                        height: 1.2,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Describe your symptoms for personalized recommendations',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w500,
                        color: Colors.white.withOpacity(0.9),
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),

          Container(
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.1),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withOpacity(0.2)),
            ),
            child: TextField(
              controller: _symptomsController,
              maxLines: 4,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 15,
                fontWeight: FontWeight.w500,
              ),
              decoration: InputDecoration(
                hintText: 'e.g., Chest pain for 2 days, shortness of breath, feeling dizzy...',
                hintStyle: TextStyle(
                  color: Colors.white.withOpacity(0.6),
                  fontSize: 15,
                ),
                filled: false,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide.none,
                ),
                contentPadding: const EdgeInsets.all(16),
              ),
            ),
          ),

          const SizedBox(height: 20),

          SizedBox(
            width: double.infinity,
            height: 56,
            child: ElevatedButton(
              onPressed: _isAnalyzing ? null : _analyzeSymptomsWithTriage,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF6366F1),
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                shadowColor: Colors.black.withOpacity(0.1),
              ),
              child: _isAnalyzing
                  ? SizedBox(
                width: 24,
                height: 24,
                child: CircularProgressIndicator(
                  strokeWidth: 2.5,
                  valueColor: AlwaysStoppedAnimation<Color>(const Color(0xFF6366F1)),
                ),
              )
                  : const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.auto_awesome_rounded, size: 22),
                  SizedBox(width: 12),
                  Text(
                    'Find Matching Doctors',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),

          if (_firstAid != null && _firstAid!.isNotEmpty) ...[
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFBBF24).withOpacity(0.2),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFFBBF24).withOpacity(0.4)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFBBF24).withOpacity(0.2),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Icon(
                          Icons.warning_amber_rounded,
                          color: const Color(0xFFFBBF24),
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        'Immediate First Aid',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFFFBBF24),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _firstAid!,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      color: Colors.white.withOpacity(0.95),
                      height: 1.4,
                    ),
                  ),
                ],
              ),
            ).animate().scale(begin: const Offset(0.95, 0.95)).fadeIn(duration: 400.ms),
          ],
        ],
      ),
    ).animate().fadeIn(duration: 600.ms).slideY(begin: 0.1);
  }

  Widget _buildStepContent() {
    switch (_currentStep) {
      case 1:
        return _buildDepartmentGrid();
      case 2:
        return _buildProviderList();
      case 3:
        return _buildScheduleView();
      default:
        return const SizedBox();
    }
  }

  Widget _buildDepartmentGrid() {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        // Wider tiles (smaller aspect ratio) on narrow screens to give more height
        final double aspect = width < 360 ? 0.85 : width < 420 ? 0.95 : 1.1;
        final int columns = 2;
        return GridView.builder(
          key: const ValueKey('departments'),
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            crossAxisSpacing: 16,
            mainAxisSpacing: 16,
            childAspectRatio: aspect,
          ),
          itemCount: _departments.length,
          itemBuilder: (context, index) {
            final dept = _departments[index];
            return DepartmentCard(
              department: dept,
              index: index,
              isRecommended: dept == _recommendedDepartment,
              onTap: () => _selectDepartment(dept),
            ).animate()
                .fadeIn(duration: 400.ms, delay: (100 * index).ms)
                .scale(begin: const Offset(0.8, 0.8), curve: Curves.easeOutBack);
          },
        );
      },
    );
  }

  Widget _buildProviderList() {
    if (_isLoading) {
      return Container(
        padding: const EdgeInsets.all(60),
        child: Column(
          children: [
            const CircularProgressIndicator(
              color: Color(0xFF6366F1),
              strokeWidth: 3,
            ),
            const SizedBox(height: 16),
            Text(
              'Loading doctors...',
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 16,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Column(
      key: const ValueKey('providers'),
      children: _providers.asMap().entries.map((entry) {
        final index = entry.key;
        final provider = entry.value;
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: ProviderCard(
            provider: provider,
            onTap: () => _selectProvider(provider),
          ).animate()
              .fadeIn(duration: 400.ms, delay: (100 * index).ms)
              .slideX(begin: 0.3, curve: Curves.easeOutCubic),
        );
      }).toList(),
    );
  }

  Widget _buildScheduleView() {
    if (_selectedProvider == null) return const SizedBox();

    return Column(
      key: const ValueKey('schedule'),
      children: [
        // Provider Summary Card
        ProviderSummaryCard(provider: _selectedProvider!),

        const SizedBox(height: 20),

        // Date Selection
        DateSelectionCard(
          selectedDate: _selectedDate,
          providerId: _selectedProvider!.id,
          onDateSelected: (date) => setState(() => _selectedDate = date),
        ),

        const SizedBox(height: 20),

        // Time Slot Selection
        if (_selectedDate != null)
          TimeSlotSelectionCard(
            providerId: _selectedProvider!.id,
            selectedDate: _selectedDate!,
            selectedTimeSlot: _selectedTimeSlot,
            onTimeSlotSelected: (slot) => setState(() => _selectedTimeSlot = slot),
          ),

        const SizedBox(height: 20),

        // Consultation Type Selection
        ConsultationTypeSelector(
          selectedType: _consultationType,
          onTypeSelected: (type) => setState(() => _consultationType = type),
        ),

        const SizedBox(height: 32),

        // Confirm Button
        Container(
          width: double.infinity,
          height: 56,
          decoration: BoxDecoration(
            gradient: (_selectedDate != null && _selectedTimeSlot != null)
                ? const LinearGradient(
              colors: [Color(0xFF10B981), Color(0xFF059669)],
            )
                : null,
            color: (_selectedDate != null && _selectedTimeSlot != null)
                ? null
                : Colors.grey[300],
            borderRadius: BorderRadius.circular(16),
            boxShadow: (_selectedDate != null && _selectedTimeSlot != null)
                ? [
              BoxShadow(
                color: const Color(0xFF10B981).withOpacity(0.3),
                offset: const Offset(0, 4),
                blurRadius: 12,
              ),
            ]
                : [],
          ),
          child: ElevatedButton(
            onPressed: (_selectedDate != null && _selectedTimeSlot != null)
                ? _confirmBooking
                : null,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.transparent,
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
            child: _isLoading
                ? const SizedBox(
              width: 24,
              height: 24,
              child: CircularProgressIndicator(
                color: Colors.white,
                strokeWidth: 2.5,
              ),
            )
                : const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.check_circle_rounded, size: 24),
                SizedBox(width: 12),
                Text(
                  'Confirm Appointment',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    ).animate().fadeIn(duration: 600.ms).slideY(begin: 0.1);
  }

  Widget _buildUpcomingTab() {
    if (_upcomingAppointments.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(40),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  color: const Color(0xFFF3F4F6),
                  borderRadius: BorderRadius.circular(24),
                ),
                child: Icon(
                  Icons.calendar_today_rounded,
                  size: 48,
                  color: Colors.grey[400],
                ),
              ),
              const SizedBox(height: 24),
              Text(
                'No upcoming appointments',
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF1A1D29),
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Book your first appointment to get started',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w500,
                  color: Colors.grey[600],
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ).animate().fadeIn(duration: 600.ms).scale(begin: const Offset(0.9, 0.9));
    }

    return ListView.builder(
      padding: const EdgeInsets.all(20),
      itemCount: _upcomingAppointments.length,
      itemBuilder: (context, index) {
        final appointment = _upcomingAppointments[index];
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: AppointmentCard(
            appointment: appointment,
            onCancel: () async {
              await _appointmentService.cancelAppointment(appointment.id);
              await _loadUpcomingAppointments();
              _showSuccess('Appointment cancelled successfully');
            },
            onJoin: () => _joinVideo(appointment),
          ).animate()
              .fadeIn(duration: 400.ms, delay: (100 * index).ms)
              .slideY(begin: 0.2, curve: Curves.easeOutCubic),
        );
      },
    );
  }

  @override
  void dispose() {
    _tabController.dispose();
    _symptomsController.dispose();
    super.dispose();
  }
}