// booking_screen.dart
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../services/appointment_service.dart';
import '../services/api_service.dart';
import '../widgets/appointment_widgets.dart';
import '../models/appointment_models.dart';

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
        content: Text(message),
        backgroundColor: Colors.red.shade600,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  void _showSuccess(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: Colors.green.shade600,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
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
                colors: [Color(0xFFE3F2FD), Color(0xFFF8F9FA)],
              ),
            ),
          ),

          SafeArea(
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
        ],
      ),
    );
  }

  Widget _buildModernAppBar() {
    return Container(
      padding: const EdgeInsets.all(20),
      child: Row(
        children: [
          if (_currentStep > 1) ...[
            IconButton(
              onPressed: _goBack,
              icon: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.9),
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: const Icon(Icons.arrow_back_ios_new, size: 18),
              ),
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _getStepTitle(),
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF1A1D29),
                  ),
                ),
                Text(
                  _getStepSubtitle(),
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF6B7280),
                  ),
                ),
              ],
            ),
          ),
          _buildStepIndicator(),
        ],
      ),
    ).animate().fadeIn(duration: 400.ms);
  }

  String _getStepTitle() {
    switch (_currentStep) {
      case 1: return 'Select Department';
      case 2: return _selectedDepartment ?? 'Select Doctor';
      case 3: return 'Schedule Appointment';
      default: return 'Book Appointment';
    }
  }

  String _getStepSubtitle() {
    switch (_currentStep) {
      case 1: return 'Choose your medical specialty';
      case 2: return 'Pick your preferred doctor';
      case 3: return 'Select date and time';
      default: return '';
    }
  }

  Widget _buildStepIndicator() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: List.generate(3, (index) {
          final step = index + 1;
          final isActive = step <= _currentStep;
          return Container(
            margin: EdgeInsets.only(left: index > 0 ? 8 : 0),
            width: 8,
            height: 8,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: isActive ? Theme.of(context).primaryColor : Colors.grey.shade300,
            ),
          );
        }),
      ),
    );
  }

  Widget _buildTabBar() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: TabBar(
        controller: _tabController,
        indicator: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          gradient: const LinearGradient(
            colors: [Color(0xFF667EEA), Color(0xFF764BA2)],
          ),
        ),
        indicatorSize: TabBarIndicatorSize.tab,
        labelColor: Colors.white,
        unselectedLabelColor: const Color(0xFF6B7280),
        tabs: const [
          Tab(text: 'Book New', icon: Icon(Icons.add_circle_outline)),
          Tab(text: 'Upcoming', icon: Icon(Icons.calendar_today)),
        ],
      ),
    );
  }

  Widget _buildBookingTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          // AI Triage Card
          if (_currentStep == 1) _buildTriageCard(),

          const SizedBox(height: 20),

          // Multi-step content
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 300),
            child: _buildStepContent(),
          ),
        ],
      ),
    );
  }

  Widget _buildTriageCard() {
    return ModernCard(
      gradient: const LinearGradient(
        colors: [Color(0xFF667EEA), Color(0xFF764BA2)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.psychology, color: Colors.white, size: 24),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'AI Doctor Matching',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      'Describe symptoms for personalized recommendations',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Colors.white.withOpacity(0.9),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),

          TextField(
            controller: _symptomsController,
            maxLines: 3,
            style: const TextStyle(color: Colors.white),
            decoration: InputDecoration(
              hintText: 'e.g., Chest pain for 2 days, shortness of breath...',
              hintStyle: TextStyle(color: Colors.white.withOpacity(0.5)),
              filled: true,
              fillColor: Colors.white.withOpacity(0.1),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide(color: Colors.white.withOpacity(0.3)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide(color: Colors.white.withOpacity(0.3)),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Colors.white, width: 2),
              ),
            ),
          ),

          const SizedBox(height: 16),

          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: _isAnalyzing ? null : _analyzeSymptomsWithTriage,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF667EEA),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: _isAnalyzing
                  ? const SizedBox(
                width: 24,
                height: 24,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
                  : const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.search),
                  SizedBox(width: 8),
                  Text('Find Matching Doctors', style: TextStyle(fontWeight: FontWeight.bold)),
                ],
              ),
            ),
          ),

          if (_firstAid != null && _firstAid!.isNotEmpty) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.amber.withOpacity(0.2),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.amber.withOpacity(0.5)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.warning_amber_rounded, color: Colors.amber.shade300, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        'Immediate First Aid',
                        style: TextStyle(
                          color: Colors.amber.shade300,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _firstAid!,
                    style: TextStyle(color: Colors.white.withOpacity(0.9)),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    ).animate().fadeIn(duration: 400.ms).scale(begin: const Offset(0.95, 0.95));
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
    return GridView.builder(
      key: const ValueKey('departments'),
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 1.2,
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
            .fadeIn(duration: 400.ms, delay: (50 * index).ms)
            .scale(begin: const Offset(0.8, 0.8));
      },
    );
  }

  Widget _buildProviderList() {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    return Column(
      key: const ValueKey('providers'),
      children: _providers.map((provider) {
        final index = _providers.indexOf(provider);
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: ProviderCard(
            provider: provider,
            onTap: () => _selectProvider(provider),
          ).animate()
              .fadeIn(duration: 400.ms, delay: (50 * index).ms)
              .slideX(begin: 0.2),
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
        SizedBox(
          width: double.infinity,
          height: 56,
          child: ElevatedButton(
            onPressed: (_selectedDate != null && _selectedTimeSlot != null)
                ? _confirmBooking
                : null,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.green,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              elevation: 4,
            ),
            child: _isLoading
                ? const CircularProgressIndicator(color: Colors.white)
                : const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.check_circle, size: 24),
                SizedBox(width: 12),
                Text(
                  'Confirm Appointment',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ],
            ),
          ),
        ),
      ],
    ).animate().fadeIn(duration: 400.ms);
  }

  Widget _buildUpcomingTab() {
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
              _showSuccess('Appointment cancelled');
            },
          ).animate()
              .fadeIn(duration: 400.ms, delay: (50 * index).ms)
              .slideY(begin: 0.2),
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