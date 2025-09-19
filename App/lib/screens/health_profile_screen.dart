import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../services/auth_service.dart';
import '../services/health_profile_service.dart';
import 'auth_gate.dart';

class HealthProfileScreen extends StatefulWidget {
  const HealthProfileScreen({super.key});

  @override
  State<HealthProfileScreen> createState() => _HealthProfileScreenState();
}

class _HealthProfileScreenState extends State<HealthProfileScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  bool _showLogoutSlider = false;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadProfileData();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadProfileData() async {
    final authService = Provider.of<AuthService>(context, listen: false);
    final profileService = Provider.of<HealthProfileService>(context, listen: false);

    if (authService.role == AppRole.patient) {
      await profileService.loadPatientProfile();
    } else if (authService.role == AppRole.provider) {
      await profileService.loadProviderProfile();
    }
  }

  void _toggleLogoutSlider() {
    setState(() {
      _showLogoutSlider = !_showLogoutSlider;
    });
  }

  Future<void> _confirmLogout() async {
    try {
      setState(() {
        _showLogoutSlider = false;
      });

      final authService = Provider.of<AuthService>(context, listen: false);

      // Sign out first to update auth state
      await authService.signOut();

      if (!mounted) return;

      // Defer navigation and data clearing to next frame to avoid rebuild-notify clashes
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final profileService = Provider.of<HealthProfileService>(context, listen: false);
        profileService.clearData();
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const AuthGate()),
          (route) => false,
        );
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Logout failed: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer2<AuthService, HealthProfileService>(
      builder: (context, authService, profileService, child) {
        return Scaffold(
          backgroundColor: const Color(0xFFF8F9FA),
          body: Stack(
            children: [
              // Enhanced background with subtle patterns
              Container(
                decoration: const BoxDecoration(
                  gradient: RadialGradient(
                    center: Alignment.topRight,
                    radius: 1.5,
                    colors: [
                      Color(0xFFE8F4FD),
                      Color(0xFFF8F9FA),
                      Color(0xFFF0F4F8),
                    ],
                    stops: [0.0, 0.5, 1.0],
                  ),
                ),
              ),

              // Main content
              CustomScrollView(
                physics: const BouncingScrollPhysics(),
                slivers: [
                  // Enhanced app bar
                  SliverAppBar(
                    expandedHeight: 280,
                    floating: false,
                    pinned: true,
                    elevation: 0,
                    backgroundColor: Colors.transparent,
                    leading: IconButton(
                      onPressed: () => Navigator.pop(context),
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
                        child: const Icon(Icons.arrow_back_ios_new_rounded,
                            color: Color(0xFF1A1D29), size: 18),
                      ),
                    ),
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
                            padding: const EdgeInsets.symmetric(horizontal: 28.0, vertical: 20.0),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const SizedBox(height: 20),

                                // Enhanced profile avatar
                                Stack(
                                  children: [
                                    Container(
                                      width: 110,
                                      height: 110,
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        gradient: LinearGradient(
                                          colors: authService.role == AppRole.provider
                                              ? [const Color(0xFF667EEA), const Color(0xFF764BA2)]
                                              : [const Color(0xFF11998E), const Color(0xFF38EF7D)],
                                        ),
                                        boxShadow: [
                                          BoxShadow(
                                            color: (authService.role == AppRole.provider
                                                ? const Color(0xFF667EEA)
                                                : const Color(0xFF11998E))
                                                .withOpacity(0.4),
                                            blurRadius: 25,
                                            offset: const Offset(0, 10),
                                          ),
                                        ],
                                      ),
                                      child: Icon(
                                        authService.role == AppRole.provider
                                            ? Icons.medical_information_rounded
                                            : Icons.person_rounded,
                                        color: Colors.white,
                                        size: 55,
                                      ),
                                    ),

                                    // Status indicator
                                    Positioned(
                                      bottom: 8,
                                      right: 8,
                                      child: Container(
                                        width: 24,
                                        height: 24,
                                        decoration: BoxDecoration(
                                          color: Colors.green,
                                          shape: BoxShape.circle,
                                          border: Border.all(color: Colors.white, width: 3),
                                          boxShadow: [
                                            BoxShadow(
                                              color: Colors.green.withOpacity(0.3),
                                              blurRadius: 8,
                                              offset: const Offset(0, 2),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ],
                                ).animate().scale(duration: 600.ms, delay: 200.ms),

                                const SizedBox(height: 20),

                                // User name and role with better typography
                                Text(
                                  _getUserName(authService, profileService),
                                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                                    fontWeight: FontWeight.w800,
                                    color: const Color(0xFF1A1D29),
                                    letterSpacing: -0.5,
                                  ),
                                  textAlign: TextAlign.center,
                                ).animate().fadeIn(duration: 400.ms, delay: 400.ms),

                                const SizedBox(height: 12),

                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      colors: [
                                        Colors.white.withOpacity(0.9),
                                        Colors.white.withOpacity(0.7),
                                      ],
                                    ),
                                    borderRadius: BorderRadius.circular(25),
                                    border: Border.all(
                                      color: Colors.white.withOpacity(0.4),
                                    ),
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withOpacity(0.05),
                                        blurRadius: 10,
                                        offset: const Offset(0, 2),
                                      ),
                                    ],
                                  ),
                                  child: Text(
                                    _getRoleText(authService.role),
                                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                      color: authService.role == AppRole.provider
                                          ? const Color(0xFF667EEA)
                                          : const Color(0xFF11998E),
                                      fontWeight: FontWeight.w600,
                                      letterSpacing: 0.3,
                                    ),
                                  ),
                                ).animate().fadeIn(duration: 400.ms, delay: 600.ms),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                    actions: [
                      Container(
                        margin: const EdgeInsets.only(right: 16),
                        child: IconButton(
                          onPressed: _toggleLogoutSlider,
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
                            child: const Icon(Icons.more_vert_rounded,
                                color: Color(0xFF1A1D29), size: 18),
                          ),
                        ),
                      ),
                    ],
                  ),

                  // Content based on role
                  if (authService.role == AppRole.patient)
                    _buildPatientContent(profileService)
                  else if (authService.role == AppRole.provider)
                    _buildProviderContent(profileService),
                ],
              ),

              // Enhanced logout slider
              if (_showLogoutSlider)
                Positioned.fill(
                  child: GestureDetector(
                    onTap: _toggleLogoutSlider,
                    child: Container(
                      color: Colors.black.withOpacity(0.1),
                    ),
                  ),
                ),

              if (_showLogoutSlider)
                Positioned(
                  top: 0,
                  right: 0,
                  child: SafeArea(
                    child: Container(
                      margin: const EdgeInsets.only(top: 60, right: 16),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(20),
                        child: BackdropFilter(
                          filter: ImageFilter.blur(sigmaX: 15, sigmaY: 15),
                          child: Container(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [
                                  Colors.white.withOpacity(0.95),
                                  Colors.white.withOpacity(0.9),
                                ],
                              ),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: Colors.white.withOpacity(0.4),
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withOpacity(0.15),
                                  blurRadius: 30,
                                  offset: const Offset(0, 12),
                                ),
                              ],
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Material(
                                  color: Colors.transparent,
                                  child: InkWell(
                                    onTap: () {
                                      _toggleLogoutSlider();
                                      // Navigate to settings when implemented
                                    },
                                    borderRadius: BorderRadius.circular(16),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 18),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.all(8),
                                            decoration: BoxDecoration(
                                              color: Colors.blue.withOpacity(0.1),
                                              borderRadius: BorderRadius.circular(10),
                                            ),
                                            child: Icon(Icons.settings_rounded,
                                                color: Colors.blue[700], size: 18),
                                          ),
                                          const SizedBox(width: 16),
                                          Text('Settings',
                                              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                                fontWeight: FontWeight.w600,
                                                color: const Color(0xFF1A1D29),
                                              )),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),

                                Container(
                                  margin: const EdgeInsets.symmetric(horizontal: 16),
                                  height: 1,
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      colors: [
                                        Colors.grey.withOpacity(0.0),
                                        Colors.grey.withOpacity(0.3),
                                        Colors.grey.withOpacity(0.0),
                                      ],
                                    ),
                                  ),
                                ),

                                Material(
                                  color: Colors.transparent,
                                  child: InkWell(
                                    onTap: _confirmLogout,
                                    borderRadius: BorderRadius.circular(16),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 18),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.all(8),
                                            decoration: BoxDecoration(
                                              color: Colors.red.withOpacity(0.1),
                                              borderRadius: BorderRadius.circular(10),
                                            ),
                                            child: const Icon(Icons.logout_rounded,
                                                color: Colors.red, size: 18),
                                          ),
                                          const SizedBox(width: 16),
                                          Text('Sign Out',
                                              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                                color: Colors.red,
                                                fontWeight: FontWeight.w600,
                                              )),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ).animate().slideX(begin: 1, duration: 300.ms, curve: Curves.easeOutCubic)
                        .fadeIn(duration: 200.ms),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildPatientContent(HealthProfileService profileService) {
    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(28, 20, 28, 120),
        child: Column(
          children: [
            // Enhanced quick stats
            _buildQuickStatsCard(profileService).animate().fadeIn(duration: 400.ms, delay: 200.ms),

            const SizedBox(height: 32),

            // Health information cards with improved spacing
            _buildHealthInfoCard(
              'Personal Information',
              Icons.person_outline_rounded,
              _buildPersonalInfo(profileService),
              const Color(0xFF667EEA),
            ).animate().fadeIn(duration: 400.ms, delay: 300.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Notifications',
              Icons.notifications_active_outlined,
              _buildNotificationSettings(),
              Colors.orange,
            ).animate().fadeIn(duration: 400.ms, delay: 350.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Current Medications',
              Icons.medication_liquid_rounded,
              _buildMedications(profileService),
              Colors.green,
            ).animate().fadeIn(duration: 400.ms, delay: 400.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Health Metrics',
              Icons.trending_up_rounded,
              _buildHealthMetrics(profileService),
              Colors.blue,
            ).animate().fadeIn(duration: 400.ms, delay: 500.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Health Plans',
              Icons.health_and_safety_rounded,
              _buildHealthPlans(profileService),
              Colors.purple,
            ).animate().fadeIn(duration: 400.ms, delay: 600.ms),
          ],
        ),
      ),
    );
  }

  Widget _buildProviderContent(HealthProfileService profileService) {
    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(28, 20, 28, 120),
        child: Column(
          children: [
            // Provider quick stats
            _buildProviderStatsCard(profileService).animate().fadeIn(duration: 400.ms, delay: 200.ms),

            const SizedBox(height: 32),

            // Professional information
            _buildHealthInfoCard(
              'Professional Information',
              Icons.medical_information_rounded,
              _buildProviderInfo(profileService),
              const Color(0xFF667EEA),
            ).animate().fadeIn(duration: 400.ms, delay: 300.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Notifications',
              Icons.notifications_active_outlined,
              _buildNotificationSettings(),
              Colors.orange,
            ).animate().fadeIn(duration: 400.ms, delay: 350.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Upcoming Appointments',
              Icons.calendar_today_rounded,
              _buildUpcomingAppointments(profileService),
              Colors.blue,
            ).animate().fadeIn(duration: 400.ms, delay: 400.ms),

            const SizedBox(height: 20),

            _buildHealthInfoCard(
              'Recent Patients',
              Icons.group_rounded,
              _buildRecentPatients(profileService),
              Colors.green,
            ).animate().fadeIn(duration: 400.ms, delay: 500.ms),
          ],
        ),
      ),
    );
  }

  Widget _buildQuickStatsCard(HealthProfileService profileService) {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Colors.white.withOpacity(0.95),
            Colors.white.withOpacity(0.8),
          ],
        ),
        border: Border.all(color: Colors.white.withOpacity(0.4)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.08),
            blurRadius: 25,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          _buildStatItem('Active\nMedications', profileService.medications.length.toString(), Colors.blue),
          _buildStatDivider(),
          _buildStatItem('Health\nMetrics', profileService.healthMetrics.length.toString(), Colors.green),
          _buildStatDivider(),
          _buildStatItem('Health\nPlans', profileService.healthPlans.length.toString(), Colors.purple),
        ],
      ),
    );
  }

  Widget _buildProviderStatsCard(HealthProfileService profileService) {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Colors.white.withOpacity(0.95),
            Colors.white.withOpacity(0.8),
          ],
        ),
        border: Border.all(color: Colors.white.withOpacity(0.4)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.08),
            blurRadius: 25,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          _buildStatItem('Upcoming\nAppointments', profileService.upcomingAppointments.length.toString(), Colors.blue),
          _buildStatDivider(),
          _buildStatItem('Recent\nPatients', profileService.patientsList.length.toString(), Colors.green),
          _buildStatDivider(),
          _buildStatItem('Years\nExperience', _getExperience(profileService), Colors.purple),
        ],
      ),
    );
  }

  Widget _buildStatItem(String label, String value, Color color) {
    return Expanded(
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  color.withOpacity(0.15),
                  color.withOpacity(0.08),
                ],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(Icons.trending_up_rounded, color: color, size: 24),
          ),
          const SizedBox(height: 16),
          Text(
            value,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w800,
              color: const Color(0xFF1A1D29),
              letterSpacing: -0.5,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Colors.grey[600],
              fontWeight: FontWeight.w500,
              height: 1.3,
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }

  Widget _buildStatDivider() {
    return Container(
      width: 1,
      height: 50,
      margin: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Colors.grey.withOpacity(0.0),
            Colors.grey.withOpacity(0.3),
            Colors.grey.withOpacity(0.0),
          ],
        ),
      ),
    );
  }

  Widget _buildHealthInfoCard(String title, IconData icon, Widget content, Color color) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Colors.white.withOpacity(0.95),
            Colors.white.withOpacity(0.8),
          ],
        ),
        border: Border.all(color: Colors.white.withOpacity(0.4)),
        boxShadow: [
          BoxShadow(
            color: color.withOpacity(0.08),
            blurRadius: 25,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(24),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        color.withOpacity(0.15),
                        color.withOpacity(0.08),
                      ],
                    ),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Icon(icon, color: color, size: 24),
                ),
                const SizedBox(width: 20),
                Expanded(
                  child: Text(
                    title,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF1A1D29),
                      letterSpacing: -0.3,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: double.infinity,
            height: 1,
            margin: const EdgeInsets.symmetric(horizontal: 24),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  Colors.grey.withOpacity(0.0),
                  Colors.grey.withOpacity(0.15),
                  Colors.grey.withOpacity(0.0),
                ],
              ),
            ),
          ),
          content,
        ],
      ),
    );
  }

  Widget _buildNotificationSettings() {
    return Consumer<AuthService>(
      builder: (context, auth, _) {
        return Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Push Notifications'),
                subtitle: const Text('Receive alerts and updates on your device'),
                value: auth.pushNotificationsEnabled,
                onChanged: (val) => auth.setPushNotificationsEnabled(val),
              ),
              const SizedBox(height: 8),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Email Notifications'),
                subtitle: const Text('Receive updates over email'),
                value: auth.emailNotificationsEnabled,
                onChanged: (val) => auth.setEmailNotificationsEnabled(val),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildPersonalInfo(HealthProfileService profileService) {
    final profile = profileService.patientProfile;
    if (profile == null) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: const Center(
          child: SizedBox(
            width: 24,
            height: 24,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: [
          _buildInfoRow('Email', profile['users']['email'] ?? 'Not provided', Icons.email_outlined),
          _buildInfoRow('Phone', profile['users']['phone'] ?? 'Not provided', Icons.phone_outlined),
          _buildInfoRow('Date of Birth', profile['date_of_birth'] ?? 'Not provided', Icons.cake_outlined),
          _buildInfoRow('Gender', profile['gender'] ?? 'Not specified', Icons.person_outline),
          _buildInfoRow('Blood Type', profile['blood_type'] ?? 'Not specified', Icons.bloodtype_outlined),

          // Handle emergency contact with proper text wrapping
          if (profile['emergency_contact'] != null && profile['emergency_contact'].toString().isNotEmpty)
            _buildInfoRow('Emergency Contact', profile['emergency_contact'].toString(), Icons.contact_emergency_outlined),

          // Only show emergency phone if it exists and is different from emergency contact
          if (profile['emergency_phone'] != null &&
              profile['emergency_phone'].toString().isNotEmpty &&
              profile['emergency_phone'] != profile['emergency_contact'])
            _buildInfoRow('Emergency Phone', profile['emergency_phone'].toString(), Icons.phone_in_talk_outlined),

          // Handle allergies
          if (profile['allergies'] != null && (profile['allergies'] as List).isNotEmpty)
            _buildInfoRow('Allergies', (profile['allergies'] as List).join(', '), Icons.warning_amber_outlined),
        ],
      ),
    );
  }

  Widget _buildProviderInfo(HealthProfileService profileService) {
    final profile = profileService.providerProfile;
    if (profile == null) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: const Center(
          child: SizedBox(
            width: 24,
            height: 24,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: [
          _buildInfoRow('Specialization', profile['specialization'] ?? 'Not specified', Icons.medical_services_outlined),
          _buildInfoRow('License Number', profile['license_number'] ?? 'Not provided', Icons.badge_outlined),
          _buildInfoRow('Location', profile['location'] ?? 'Not specified', Icons.location_on_outlined),
          _buildInfoRow('Experience', '${profile['experience_years'] ?? 0} years', Icons.work_outline),
          _buildInfoRow('Status', profile['is_verified'] ? 'Verified' : 'Pending verification',
              profile['is_verified'] ? Icons.verified_outlined : Icons.pending_outlined),
        ],
      ),
    );
  }

  Widget _buildMedications(HealthProfileService profileService) {
    final medications = profileService.medications;

    if (medications.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.medication_liquid_outlined,
                  color: Colors.grey[400], size: 32),
            ),
            const SizedBox(height: 16),
            Text(
              'No active medications',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: medications.map((med) => Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.green.withOpacity(0.05),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.green.withOpacity(0.1)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.green.withOpacity(0.15),
                      Colors.green.withOpacity(0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.medication_rounded, color: Colors.green, size: 20),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      med['medication_name'] ?? 'Unknown medication',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF1A1D29),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${med['dosage']} • ${med['frequency']}',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Colors.grey[600],
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        )).toList(),
      ),
    );
  }

  Widget _buildHealthMetrics(HealthProfileService profileService) {
    final metrics = profileService.healthMetrics.take(5).toList();

    if (metrics.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.trending_up_rounded,
                  color: Colors.grey[400], size: 32),
            ),
            const SizedBox(height: 16),
            Text(
              'No health metrics recorded',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: metrics.map((metric) => Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.blue.withOpacity(0.05),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.blue.withOpacity(0.1)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.blue.withOpacity(0.15),
                      Colors.blue.withOpacity(0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.timeline_rounded, color: Colors.blue, size: 20),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      metric['metric_type']?.toString().replaceAll('_', ' ').toUpperCase() ?? 'Unknown',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF1A1D29),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${metric['value']} ${metric['unit'] ?? ''}',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Colors.grey[600],
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                _formatDate(metric['timestamp']),
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: Colors.grey[500],
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        )).toList(),
      ),
    );
  }

  Widget _buildHealthPlans(HealthProfileService profileService) {
    final plans = profileService.healthPlans;

    if (plans.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.health_and_safety_outlined,
                  color: Colors.grey[400], size: 32),
            ),
            const SizedBox(height: 16),
            Text(
              'No active health plans',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: plans.map((plan) => Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.purple.withOpacity(0.05),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.purple.withOpacity(0.1)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.purple.withOpacity(0.15),
                      Colors.purple.withOpacity(0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.health_and_safety_rounded, color: Colors.purple, size: 20),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      plan['plan_name'] ?? 'Health Plan',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF1A1D29),
                      ),
                    ),
                    if (plan['provider_users'] != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        'Created by: ${plan['provider_users']['users']['name']}',
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: Colors.grey[600],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        )).toList(),
      ),
    );
  }

  Widget _buildUpcomingAppointments(HealthProfileService profileService) {
    final appointments = profileService.upcomingAppointments.take(5).toList();

    if (appointments.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.event_outlined,
                  color: Colors.grey[400], size: 32),
            ),
            const SizedBox(height: 16),
            Text(
              'No upcoming appointments',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: appointments.map((appointment) => Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.blue.withOpacity(0.05),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.blue.withOpacity(0.1)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.blue.withOpacity(0.15),
                      Colors.blue.withOpacity(0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.event_rounded, color: Colors.blue, size: 20),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      appointment['patient_users']['users']['name'] ?? 'Unknown Patient',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF1A1D29),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${appointment['appointment_date']} at ${appointment['start_time']}',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Colors.grey[600],
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.green.withOpacity(0.15),
                      Colors.green.withOpacity(0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  appointment['status']?.toString().toLowerCase() ?? 'scheduled',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Colors.green[700],
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        )).toList(),
      ),
    );
  }

  Widget _buildRecentPatients(HealthProfileService profileService) {
    final patients = profileService.patientsList.take(5).toList();

    if (patients.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(40),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.group_outlined,
                  color: Colors.grey[400], size: 32),
            ),
            const SizedBox(height: 16),
            Text(
              'No recent patients',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: patients.map((patient) => Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.green.withOpacity(0.05),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.green.withOpacity(0.1)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.green.withOpacity(0.15),
                      Colors.green.withOpacity(0.08),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.person_rounded, color: Colors.green, size: 20),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      patient['patient_users']['users']['name'] ?? 'Unknown Patient',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF1A1D29),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Last visit: ${patient['appointment_date']}',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Colors.grey[600],
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        )).toList(),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value, IconData icon) {
    return Container(
      margin: const EdgeInsets.only(bottom: 20),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.grey.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: Colors.grey[600], size: 16),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Colors.grey[600],
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF1A1D29),
                    height: 1.4,
                  ),
                  softWrap: true,
                  overflow: TextOverflow.visible,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _getUserName(AuthService authService, HealthProfileService profileService) {
    if (authService.role == AppRole.patient && profileService.patientProfile != null) {
      return profileService.patientProfile!['users']['name'] ?? 'Patient';
    } else if (authService.role == AppRole.provider && profileService.providerProfile != null) {
      return profileService.providerProfile!['users']['name'] ?? 'Doctor';
    }
    return 'User';
  }

  String _getRoleText(AppRole? role) {
    switch (role) {
      case AppRole.patient:
        return 'Patient';
      case AppRole.provider:
        return 'Healthcare Provider';
      case AppRole.admin:
        return 'Administrator';
      default:
        return 'User';
    }
  }

  String _getExperience(HealthProfileService profileService) {
    final profile = profileService.providerProfile;
    if (profile != null && profile['experience_years'] != null) {
      return profile['experience_years'].toString();
    }
    return '0';
  }

  String _formatDate(dynamic timestamp) {
    if (timestamp == null) return '';

    try {
      final date = DateTime.parse(timestamp.toString());
      return '${date.day}/${date.month}';
    } catch (e) {
      return '';
    }
  }
}