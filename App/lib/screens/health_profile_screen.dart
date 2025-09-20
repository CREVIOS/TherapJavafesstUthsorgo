import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../services/auth_service.dart';
import '../services/health_profile_service.dart';
import 'auth_gate.dart';
import 'dart:convert'; // Added for jsonDecode
import 'package:supabase_flutter/supabase_flutter.dart'; // Added for Supabase

class HealthProfileScreen extends StatefulWidget {
  const HealthProfileScreen({super.key});

  @override
  State<HealthProfileScreen> createState() => _HealthProfileScreenState();
}

class _HealthProfileScreenState extends State<HealthProfileScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  bool _showLogoutSlider = false;

  // Editing state
  bool _isEditMode = false;
  bool _hasUnsavedChanges = false;

  // Controllers for editing
  final Map<String, TextEditingController> _controllers = {};
  final Map<String, FocusNode> _focusNodes = {};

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
    _controllers.values.forEach((controller) => controller.dispose());
    _focusNodes.values.forEach((node) => node.dispose());
    super.dispose();
  }

  TextEditingController _getController(String field) {
    if (!_controllers.containsKey(field)) {
      _controllers[field] = TextEditingController();
    }
    return _controllers[field]!;
  }

  FocusNode _getFocusNode(String field) {
    if (!_focusNodes.containsKey(field)) {
      _focusNodes[field] = FocusNode();
    }
    return _focusNodes[field]!;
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

  void _toggleEditMode() {
    setState(() {
      _isEditMode = !_isEditMode;
      if (!_isEditMode) {
        _hasUnsavedChanges = false;
        // Clear any unsaved changes
        _controllers.values.forEach((controller) => controller.clear());
      } else {
        // Initialize controllers with current values when entering edit mode
        _initializeControllers();
      }
    });
  }

  void _initializeControllers() {
    final authService = Provider.of<AuthService>(context, listen: false);
    final profileService = Provider.of<HealthProfileService>(context, listen: false);

    if (authService.role == AppRole.patient && profileService.patientProfile != null) {
      final profile = profileService.patientProfile!;
      _getController('name').text = profile['users']['name'] ?? '';
      _getController('email').text = profile['users']['email'] ?? '';
      _getController('phone').text = profile['users']['phone'] ?? '';
      _getController('date_of_birth').text = profile['date_of_birth'] ?? '';
      _getController('gender').text = profile['gender'] ?? '';
      _getController('blood_type').text = profile['blood_type'] ?? '';

      // Handle emergency contact
      final dynamic raw = profile['emergency_contact'];
      String emergencyContactValue = '';
      if (raw != null) {
        if (raw is Map) {
          final ec = Map<String, dynamic>.from(raw as Map);
          final name = (ec['name'] ?? '').toString().trim();
          final phone = (ec['phone'] ?? '').toString().trim();
          final email = (ec['email'] ?? '').toString().trim();
          final parts = [
            if (name.isNotEmpty) name,
            if (phone.isNotEmpty) phone,
            if (email.isNotEmpty) email,
          ];
          emergencyContactValue = parts.join(' • ');
        } else if (raw is String) {
          emergencyContactValue = raw.toString();
        }
      }
      _getController('emergency_contact').text = emergencyContactValue;

      if (profile['allergies'] != null && (profile['allergies'] as List).isNotEmpty) {
        _getController('allergies').text = (profile['allergies'] as List).join(', ');
      }
    } else if (authService.role == AppRole.provider && profileService.providerProfile != null) {
      final profile = profileService.providerProfile!;
      _getController('name').text = profile['users']['name'] ?? '';
      _getController('email').text = profile['users']['email'] ?? '';
      _getController('phone').text = profile['users']['phone'] ?? '';
      _getController('specialization').text = profile['specialization'] ?? '';
      _getController('license_number').text = profile['license_number'] ?? '';
      _getController('location').text = profile['location'] ?? '';
      _getController('experience_years').text = '${profile['experience_years'] ?? 0}';
    }
  }

  void _onFieldChanged() {
    if (!_hasUnsavedChanges) {
      setState(() {
        _hasUnsavedChanges = true;
      });
    }
  }

  Future<void> _saveAllChanges() async {
    try {
      final supabase = Supabase.instance.client;
      final uid = supabase.auth.currentUser?.id;
      if (uid == null) return;

      final authService = Provider.of<AuthService>(context, listen: false);

      // Prepare user table updates
      Map<String, dynamic> userUpdates = {};
      if (_controllers['name']?.text.trim().isNotEmpty == true) {
        userUpdates['name'] = _controllers['name']!.text.trim();
      }
      if (_controllers['email']?.text.trim().isNotEmpty == true) {
        userUpdates['email'] = _controllers['email']!.text.trim();
      }
      if (_controllers['phone']?.text.trim().isNotEmpty == true) {
        userUpdates['phone'] = _controllers['phone']!.text.trim();
      }

      // Update users table if there are changes
      if (userUpdates.isNotEmpty) {
        await supabase.from('users').update(userUpdates).eq('id', uid);
      }

      // Prepare profile-specific updates
      Map<String, dynamic> profileUpdates = {};

      if (authService.role == AppRole.patient) {
        if (_controllers['date_of_birth']?.text.trim().isNotEmpty == true) {
          profileUpdates['date_of_birth'] = _controllers['date_of_birth']!.text.trim();
        }
        if (_controllers['gender']?.text.trim().isNotEmpty == true) {
          profileUpdates['gender'] = _controllers['gender']!.text.trim();
        }
        if (_controllers['blood_type']?.text.trim().isNotEmpty == true) {
          profileUpdates['blood_type'] = _controllers['blood_type']!.text.trim();
        }
        if (_controllers['emergency_contact']?.text.trim().isNotEmpty == true) {
          profileUpdates['emergency_contact'] = _controllers['emergency_contact']!.text.trim();
        }
        if (_controllers['allergies']?.text.trim().isNotEmpty == true) {
          final allergiesList = _controllers['allergies']!.text.split(',').map((e) => e.trim()).toList();
          profileUpdates['allergies'] = allergiesList;
        }

        if (profileUpdates.isNotEmpty) {
          await supabase.from('patient_users').update(profileUpdates).eq('user_id', uid);
        }
      } else if (authService.role == AppRole.provider) {
        if (_controllers['specialization']?.text.trim().isNotEmpty == true) {
          profileUpdates['specialization'] = _controllers['specialization']!.text.trim();
        }
        if (_controllers['license_number']?.text.trim().isNotEmpty == true) {
          profileUpdates['license_number'] = _controllers['license_number']!.text.trim();
        }
        if (_controllers['location']?.text.trim().isNotEmpty == true) {
          profileUpdates['location'] = _controllers['location']!.text.trim();
        }
        if (_controllers['experience_years']?.text.trim().isNotEmpty == true) {
          try {
            profileUpdates['experience_years'] = int.parse(_controllers['experience_years']!.text.trim());
          } catch (e) {
            // Skip if not a valid number
          }
        }

        if (profileUpdates.isNotEmpty) {
          await supabase.from('provider_users').update(profileUpdates).eq('user_id', uid);
        }
      }

      // Refresh profiles
      final profileService = Provider.of<HealthProfileService>(context, listen: false);
      await profileService.loadPatientProfile();
      await profileService.loadProviderProfile();

      setState(() {
        _isEditMode = false;
        _hasUnsavedChanges = false;
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('Profile updated successfully'),
            backgroundColor: Colors.green,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to update profile: $e'),
            backgroundColor: Colors.red,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      }
    }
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
                      // Save button (only in edit mode)
                      if (_isEditMode && _hasUnsavedChanges) ...[
                        IconButton(
                          tooltip: 'Save Changes',
                          onPressed: _saveAllChanges,
                          icon: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: Colors.green.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: Colors.green.withOpacity(0.3)),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withOpacity(0.1),
                                  blurRadius: 10,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: const Icon(Icons.save_rounded, color: Colors.green, size: 18),
                          ),
                        ),
                        const SizedBox(width: 8),
                      ],
                      // Edit toggle button
                      IconButton(
                        tooltip: _isEditMode ? 'Exit Edit Mode' : 'Edit Profile',
                        onPressed: _toggleEditMode,
                        icon: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: _isEditMode
                                ? Colors.blue.withOpacity(0.2)
                                : Colors.white.withOpacity(0.9),
                            borderRadius: BorderRadius.circular(12),
                            border: _isEditMode
                                ? Border.all(color: Colors.blue.withOpacity(0.3))
                                : null,
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.1),
                                blurRadius: 10,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Icon(
                              _isEditMode ? Icons.close_rounded : Icons.edit_rounded,
                              color: _isEditMode ? Colors.blue : const Color(0xFF1A1D29),
                              size: 18
                          ),
                        ),
                      ),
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
          ],
        ),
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
          _buildEditableInfoRow(
            'name',
            'Name',
            profile['users']['name'] ?? 'Not provided',
            Icons.person_outline,
            TextInputType.text,
          ),
          _buildEditableInfoRow(
            'email',
            'Email',
            profile['users']['email'] ?? 'Not provided',
            Icons.email_outlined,
            TextInputType.emailAddress,
          ),
          _buildEditableInfoRow(
            'phone',
            'Phone',
            profile['users']['phone'] ?? 'Not provided',
            Icons.phone_outlined,
            TextInputType.phone,
          ),
          _buildEditableInfoRow(
            'date_of_birth',
            'Date of Birth',
            profile['date_of_birth'] ?? 'Not provided',
            Icons.cake_outlined,
            TextInputType.datetime,
          ),
          _buildEditableInfoRow(
            'gender',
            'Gender',
            profile['gender'] ?? 'Not specified',
            Icons.person_outline,
            TextInputType.text,
          ),
          _buildEditableInfoRow(
            'blood_type',
            'Blood Type',
            profile['blood_type'] ?? 'Not specified',
            Icons.bloodtype_outlined,
            TextInputType.text,
          ),

          // Emergency contact handling
          Builder(
            builder: (context) {
              final dynamic raw = profile['emergency_contact'];
              String displayValue = 'Not provided';

              if (raw != null) {
                Map<String, dynamic>? ec;
                if (raw is Map) {
                  ec = Map<String, dynamic>.from(raw as Map);
                } else if (raw is String && raw.trim().isNotEmpty) {
                  try {
                    ec = Map<String, dynamic>.from(jsonDecode(raw));
                  } catch (_) {
                    displayValue = raw.toString();
                  }
                }

                if (ec != null && ec.isNotEmpty) {
                  final name = (ec['name'] ?? '').toString().trim();
                  final phone = (ec['phone'] ?? '').toString().trim();
                  final email = (ec['email'] ?? '').toString().trim();

                  final parts = [
                    if (name.isNotEmpty) name,
                    if (phone.isNotEmpty) phone,
                    if (email.isNotEmpty) email,
                  ];
                  if (parts.isNotEmpty) {
                    displayValue = parts.join(' • ');
                  }
                }
              }

              return _buildEditableInfoRow(
                'emergency_contact',
                'Emergency Contact',
                displayValue,
                Icons.contact_emergency_outlined,
                TextInputType.text,
              );
            },
          ),

          // Handle allergies
          if (profile['allergies'] != null && (profile['allergies'] as List).isNotEmpty)
            _buildEditableInfoRow(
              'allergies',
              'Allergies',
              (profile['allergies'] as List).join(', '),
              Icons.warning_amber_outlined,
              TextInputType.text,
            ),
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
          _buildEditableInfoRow(
            'name',
            'Name',
            profile['users']['name'] ?? 'Not provided',
            Icons.person_outline,
            TextInputType.text,
          ),
          _buildEditableInfoRow(
            'email',
            'Email',
            profile['users']['email'] ?? 'Not provided',
            Icons.email_outlined,
            TextInputType.emailAddress,
          ),
          _buildEditableInfoRow(
            'phone',
            'Phone',
            profile['users']['phone'] ?? 'Not provided',
            Icons.phone_outlined,
            TextInputType.phone,
          ),
          _buildEditableInfoRow(
            'specialization',
            'Specialization',
            profile['specialization'] ?? 'Not specified',
            Icons.medical_services_outlined,
            TextInputType.text,
          ),
          _buildEditableInfoRow(
            'license_number',
            'License Number',
            profile['license_number'] ?? 'Not provided',
            Icons.badge_outlined,
            TextInputType.text,
          ),
          _buildEditableInfoRow(
            'location',
            'Location',
            profile['location'] ?? 'Not specified',
            Icons.location_on_outlined,
            TextInputType.text,
          ),
          _buildEditableInfoRow(
            'experience_years',
            'Experience (Years)',
            '${profile['experience_years'] ?? 0}',
            Icons.work_outline,
            TextInputType.number,
          ),
          _buildInfoRow(
            'Status',
            profile['is_verified'] ? 'Verified' : 'Pending verification',
            profile['is_verified'] ? Icons.verified_outlined : Icons.pending_outlined,
          ),
        ],
      ),
    );
  }

  Widget _buildEditableInfoRow(
      String fieldKey,
      String label,
      String value,
      IconData icon,
      TextInputType inputType,
      ) {
    final canEdit = _isEditMode && fieldKey != 'is_verified';

    return Container(
      margin: const EdgeInsets.only(bottom: 24),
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
                const SizedBox(height: 8),
                if (_isEditMode && canEdit) ...[
                  // Editing mode - proper text field
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(
                      color: Colors.blue.withOpacity(0.05),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: Colors.blue.withOpacity(0.2), width: 1.5),
                    ),
                    child: TextField(
                      controller: _getController(fieldKey),
                      keyboardType: inputType,
                      onChanged: (_) => _onFieldChanged(),
                      decoration: InputDecoration(
                        border: InputBorder.none,
                        contentPadding: EdgeInsets.zero,
                        isDense: true,
                        hintText: 'Enter $label',
                        hintStyle: TextStyle(
                          color: Colors.grey[400],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF1A1D29),
                        height: 1.4,
                      ),
                      maxLines: fieldKey == 'emergency_contact' || fieldKey == 'allergies' ? 2 : 1,
                      minLines: 1,
                    ),
                  ),
                ] else ...[
                  // Display mode
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
                    child: Text(
                      value,
                      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF1A1D29),
                        height: 1.4,
                      ),
                      softWrap: true,
                      overflow: TextOverflow.visible,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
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
}