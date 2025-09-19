import 'dart:typed_data';
import 'dart:math' as math;
import 'dart:async';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../services/auth_service.dart';
import '../services/patient_health_service.dart';

class PatientHealthScreen extends StatefulWidget {
  const PatientHealthScreen({super.key});

  @override
  State<PatientHealthScreen> createState() => _PatientHealthScreenState();
}

class _PatientHealthScreenState extends State<PatientHealthScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<PatientHealthService>().loadAll();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Consumer2<AuthService, PatientHealthService>(
      builder: (context, auth, svc, _) {
        return Scaffold(
          backgroundColor: const Color(0xFFF8FAFB),
          appBar: AppBar(
            elevation: 0,
            backgroundColor: Colors.white,
            foregroundColor: const Color(0xFF1A1D29),
            title: const Text(
              'Health Dashboard',
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w700,
                color: Color(0xFF1A1D29),
              ),
            ),
            bottom: PreferredSize(
              preferredSize: const Size.fromHeight(60),
              child: Container(
                color: Colors.white,
                child: TabBar(
                  controller: _tabController,
                  labelColor: const Color(0xFF6366F1),
                  unselectedLabelColor: const Color(0xFF9CA3AF),
                  indicatorColor: const Color(0xFF6366F1),
                  indicatorWeight: 3,
                  indicatorSize: TabBarIndicatorSize.label,
                  labelStyle: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                  ),
                  unselectedLabelStyle: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                  ),
                  tabs: const [
                    Tab(
                      icon: Icon(Icons.medication_outlined, size: 20),
                      text: 'Medications',
                    ),
                    Tab(
                      icon: Icon(Icons.science_outlined, size: 20),
                      text: 'Lab Tests',
                    ),
                  ],
                ),
              ),
            ),
          ),
          body: Stack(
            children: [
              TabBarView(
                controller: _tabController,
                children: const [
                  _MedicationsTab(),
                  _TestsTab(),
                ],
              ),
              if (svc.isLoading)
                Container(
                  color: Colors.white.withOpacity(0.8),
                  child: const Center(
                    child: CircularProgressIndicator(
                      color: Color(0xFF6366F1),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _MedicationsTab extends StatelessWidget {
  const _MedicationsTab();

  @override
  Widget build(BuildContext context) {
    final svc = context.watch<PatientHealthService>();
    final meds = svc.medications;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          _SearchAndFilterSection(svc: svc),
          const SizedBox(height: 24),
          meds.isEmpty
              ? const _EmptyState(
            icon: Icons.medication_outlined,
            title: 'No medications found',
            subtitle: 'Your active and historical medications will appear here.',
          )
              : LayoutBuilder(
            builder: (context, constraints) {
              if (constraints.maxWidth < 700) {
                return ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: meds.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 16),
                  itemBuilder: (context, index) => _MedicationCard(medication: meds[index]),
                );
              }

              int crossAxisCount = constraints.maxWidth >= 1200 ? 3 : 2;
              return GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: crossAxisCount,
                  childAspectRatio: crossAxisCount == 3 ? 1.1 : 1.0,
                  crossAxisSpacing: 16,
                  mainAxisSpacing: 16,
                ),
                itemCount: meds.length,
                itemBuilder: (context, index) => _MedicationCard(medication: meds[index]),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _SearchAndFilterSection extends StatefulWidget {
  final PatientHealthService svc;

  const _SearchAndFilterSection({required this.svc});

  @override
  State<_SearchAndFilterSection> createState() => _SearchAndFilterSectionState();
}

class _SearchAndFilterSectionState extends State<_SearchAndFilterSection> {
  Timer? _debounce;

  @override
  void dispose() {
    _debounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 250), () {
      if (!mounted) return;
      widget.svc.setMedicationSearch(value);
    });
  }

  @override
  Widget build(BuildContext context) {
    final svc = widget.svc;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            offset: const Offset(0, 2),
            blurRadius: 8,
          ),
        ],
      ),
      child: Column(
        children: [
          TextField(
            key: const ValueKey('meds-search-field'),
            decoration: InputDecoration(
              hintText: 'Search medications...',
              hintStyle: TextStyle(color: Colors.grey[400]),
              prefixIcon: Icon(Icons.search_rounded, color: Colors.grey[400]),
              filled: true,
              fillColor: const Color(0xFFF8FAFB),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide.none,
              ),
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
            ),
            onChanged: _onSearchChanged,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF0F9F5),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFD1FAE5)),
                  ),
                  child: LayoutBuilder(
                    builder: (context, constraints) {
                      final isCompact = constraints.maxWidth < 200;
                      return Row(
                        children: [
                          Icon(
                            Icons.filter_list_rounded,
                            color: const Color(0xFF059669),
                            size: 20,
                          ),
                          if (!isCompact) ...[
                            const SizedBox(width: 8),
                            const Flexible(
                              child: Text(
                                'Active only',
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: Color(0xFF065F46),
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                          const Spacer(),
                          Switch.adaptive(
                            value: svc.showActiveOnly,
                            onChanged: svc.setShowActiveOnly,
                            activeColor: const Color(0xFF059669),
                          ),
                        ],
                      );
                    },
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Flexible(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: _ActionButton(
                    onPressed: () => svc.bulkToggleReminders(enableAll: true),
                    icon: Icons.notifications_active_rounded,
                    label: 'Enable All',
                    color: const Color(0xFF3B82F6),
                    isPrimary: true,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: _ActionButton(
                    onPressed: () => svc.bulkToggleReminders(enableAll: false),
                    icon: Icons.notifications_off_rounded,
                    label: 'Disable All',
                    color: const Color(0xFF6B7280),
                    isPrimary: false,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final VoidCallback onPressed;
  final IconData icon;
  final String label;
  final Color color;
  final bool isPrimary;

  const _ActionButton({
    required this.onPressed,
    required this.icon,
    required this.label,
    required this.color,
    required this.isPrimary,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: isPrimary ? color : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isPrimary ? color : color.withOpacity(0.2),
        ),
        boxShadow: [
          if (isPrimary)
            BoxShadow(
              color: color.withOpacity(0.2),
              offset: const Offset(0, 4),
              blurRadius: 8,
            ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onPressed,
          borderRadius: BorderRadius.circular(12),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  icon,
                  size: 18,
                  color: isPrimary ? Colors.white : color,
                ),
                const SizedBox(width: 8),
                Text(
                  label,
                  style: TextStyle(
                    color: isPrimary ? Colors.white : color,
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _MedicationCard extends StatelessWidget {
  final Map<String, dynamic> medication;
  const _MedicationCard({required this.medication});

  @override
  Widget build(BuildContext context) {
    final svc = context.read<PatientHealthService>();
    final providerName = medication['provider_users']?['users']?['name']?.toString() ?? 'Unknown Provider';
    final isActive = medication['is_active'] == true;
    final reminderEnabled = medication['reminder_enabled'] == true;
    final start = medication['start_date']?.toString();
    final end = medication['end_date']?.toString();

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            offset: const Offset(0, 4),
            blurRadius: 12,
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: isActive
                          ? [const Color(0xFF10B981), const Color(0xFF059669)]
                          : [const Color(0xFF9CA3AF), const Color(0xFF6B7280)],
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.medication_rounded,
                    color: Colors.white,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        medication['medication_name'] ?? 'Medication',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1A1D29),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${medication['dosage'] ?? '—'} · ${medication['frequency'] ?? '—'}',
                        style: TextStyle(
                          color: Colors.grey[600],
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  decoration: BoxDecoration(
                    color: reminderEnabled
                        ? const Color(0xFFEEF2FF)
                        : const Color(0xFFF9FAFB),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    children: [
                      Padding(
                        padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
                        child: Text(
                          'Reminders',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: reminderEnabled
                                ? const Color(0xFF6366F1)
                                : Colors.grey[600],
                          ),
                        ),
                      ),
                      Switch.adaptive(
                        value: reminderEnabled,
                        onChanged: (v) => svc.toggleMedicationReminder(
                          medicationId: medication['id'],
                          enabled: v,
                        ),
                        activeColor: const Color(0xFF6366F1),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _StatusBadge(
                  label: isActive ? 'Active' : 'Inactive',
                  color: isActive ? const Color(0xFF10B981) : const Color(0xFF9CA3AF),
                  backgroundColor: isActive ? const Color(0xFFD1FAE5) : const Color(0xFFF3F4F6),
                ),
                _StatusBadge(
                  label: providerName,
                  color: const Color(0xFF6366F1),
                  backgroundColor: const Color(0xFFEEF2FF),
                ),
                if (start != null)
                  _StatusBadge(
                    label: 'Started ${_formatDate(start)}',
                    color: const Color(0xFF0891B2),
                    backgroundColor: const Color(0xFFE0F7FA),
                  ),
                if (end != null)
                  _StatusBadge(
                    label: 'Ends ${_formatDate(end)}',
                    color: const Color(0xFFDC2626),
                    backgroundColor: const Color(0xFFFEE2E2),
                  ),
              ],
            ),
            const SizedBox(height: 20),
            _ReminderSection(medication: medication),
            if (medication['notes']?.toString().isNotEmpty ?? false) ...[
              const SizedBox(height: 16),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: Text(
                  medication['notes'] as String,
                  style: const TextStyle(
                    color: Color(0xFF92400E),
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  String _formatDate(String iso) {
    try {
      final dt = DateTime.parse(iso);
      return DateFormat('MMM d, y').format(dt);
    } catch (_) {
      return iso;
    }
  }
}

class _ReminderSection extends StatelessWidget {
  final Map<String, dynamic> medication;
  const _ReminderSection({required this.medication});

  @override
  Widget build(BuildContext context) {
    final svc = context.watch<PatientHealthService>();
    final medId = medication['id'] as String;
    final reminders = svc.remindersForMedication(medId);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFB),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Reminder Times',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF1A1D29),
                ),
              ),
              GestureDetector(
                onTap: () async {
                  final picked = await showTimePicker(
                    context: context,
                    initialTime: TimeOfDay.now(),
                  );
                  if (picked != null && context.mounted) {
                    await svc.addOrUpdateReminder(
                      medicationId: medId,
                      timeOfDay: 'CUSTOM',
                      time: picked,
                      reminderActive: false,
                    );
                  }
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: const Color(0xFF6366F1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.add_alarm_rounded, color: Colors.white, size: 16),
                      SizedBox(width: 4),
                      Text(
                        'Add',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (medication['morning_time'] != null)
                _TimeChip(
                  label: 'Morning',
                  time: medication['morning_time'],
                  color: const Color(0xFFF59E0B),
                ),
              if (medication['afternoon_time'] != null)
                _TimeChip(
                  label: 'Afternoon',
                  time: medication['afternoon_time'],
                  color: const Color(0xFF3B82F6),
                ),
              if (medication['night_time'] != null)
                _TimeChip(
                  label: 'Night',
                  time: medication['night_time'],
                  color: const Color(0xFF8B5CF6),
                ),
              for (final r in reminders)
                _CustomReminderChip(
                  reminder: r,
                  onDelete: () => svc.deleteReminder(r['id'], medId),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _TestsTab extends StatefulWidget {
  const _TestsTab();

  @override
  State<_TestsTab> createState() => _TestsTabState();
}

class _TestsTabState extends State<_TestsTab> {
  Timer? _debounce;

  @override
  void dispose() {
    _debounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(PatientHealthService svc, String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 250), () {
      if (!mounted) return;
      svc.setTestSearch(value);
    });
  }

  @override
  Widget build(BuildContext context) {
    final svc = context.watch<PatientHealthService>();
    final tests = svc.tests;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.04),
                  offset: const Offset(0, 2),
                  blurRadius: 8,
                ),
              ],
            ),
            child: TextField(
              key: const ValueKey('tests-search-field'),
              decoration: InputDecoration(
                hintText: 'Search tests by name, category, or provider...',
                hintStyle: TextStyle(color: Colors.grey[400]),
                prefixIcon: Icon(Icons.search_rounded, color: Colors.grey[400]),
                filled: true,
                fillColor: const Color(0xFFF8FAFB),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: BorderSide.none,
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
              ),
              onChanged: (v) => _onSearchChanged(svc, v),
            ),
          ),
          const SizedBox(height: 24),
          tests.isEmpty
              ? const _EmptyState(
            icon: Icons.science_outlined,
            title: 'No tests found',
            subtitle: 'Assigned tests and uploaded reports will appear here.',
          )
              : ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: tests.length,
            separatorBuilder: (_, __) => const SizedBox(height: 16),
            itemBuilder: (context, i) => _TestCard(test: tests[i]),
          ),
        ],
      ),
    );
  }
}

class _TestCard extends StatelessWidget {
  final Map<String, dynamic> test;
  const _TestCard({required this.test});

  @override
  Widget build(BuildContext context) {
    final cat = test['test_categories'] as Map<String, dynamic>?;
    final status = context.select<PatientHealthService, String>((s) => s.computeTestStatus(test));

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            offset: const Offset(0, 4),
            blurRadius: 12,
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.science_rounded,
                    color: Colors.white,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        cat?['name'] ?? 'Test',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1A1D29),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          if (cat?['test_code']?.toString().isNotEmpty ?? false)
                            _StatusBadge(
                              label: 'Code: ${cat!['test_code']}',
                              color: const Color(0xFF6366F1),
                              backgroundColor: const Color(0xFFEEF2FF),
                            ),
                          if (cat?['sample_type']?.toString().isNotEmpty ?? false)
                            _StatusBadge(
                              label: 'Sample: ${cat!['sample_type']}',
                              color: const Color(0xFF0891B2),
                              backgroundColor: const Color(0xFFE0F7FA),
                            ),
                          _StatusBadge(
                            label: status,
                            color: _statusColor(status),
                            backgroundColor: _statusBackgroundColor(status),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                Container(
                  decoration: BoxDecoration(
                    color: const Color(0xFF6366F1),
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF6366F1).withOpacity(0.2),
                        offset: const Offset(0, 4),
                        blurRadius: 8,
                      ),
                    ],
                  ),
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: () => _pickAndUploadReport(context, relatedTestId: test['id'] as String),
                      borderRadius: BorderRadius.circular(12),
                      child: const Padding(
                        padding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.upload_file_rounded, color: Colors.white, size: 18),
                            SizedBox(width: 8),
                            Text(
                              'Upload Report',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w600,
                                fontSize: 14,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            if (test['result_summary']?.toString().isNotEmpty ?? false) ...[
              const SizedBox(height: 20),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0F9F5),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFD1FAE5)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Results Summary',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF065F46),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      test['result_summary'] as String,
                      style: const TextStyle(
                        color: Color(0xFF047857),
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 20),
            _ReportsSection(testId: test['id'] as String),
          ],
        ),
      ),
    );
  }

  Future<void> _pickAndUploadReport(BuildContext context, {required String relatedTestId}) async {
    final svc = context.read<PatientHealthService>();
    try {
      final res = await FilePicker.platform.pickFiles(
        withData: true,
        type: FileType.custom,
        allowedExtensions: const ['pdf', 'png', 'jpg', 'jpeg', 'docx'],
      );
      if (res == null || res.files.isEmpty) return;
      final file = res.files.first;
      final name = file.name;
      final bytes = file.bytes ?? Uint8List(0);
      await svc.uploadReport(
        relatedTestId: relatedTestId,
        fileName: name,
        fileType: file.extension ?? '',
        bytes: bytes,
      );
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('Report uploaded successfully'),
            backgroundColor: const Color(0xFF10B981),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Upload failed: $e'),
            backgroundColor: const Color(0xFFDC2626),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      }
    }
  }

  Color _statusColor(String s) {
    switch (s) {
      case 'Report Uploaded':
        return const Color(0xFF6366F1);
      case 'Results Available':
        return const Color(0xFF10B981);
      default:
        return const Color(0xFFF59E0B);
    }
  }

  Color _statusBackgroundColor(String s) {
    switch (s) {
      case 'Report Uploaded':
        return const Color(0xFFEEF2FF);
      case 'Results Available':
        return const Color(0xFFD1FAE5);
      default:
        return const Color(0xFFFEF3C7);
    }
  }
}

class _ReportsSection extends StatelessWidget {
  final String testId;
  const _ReportsSection({required this.testId});

  @override
  Widget build(BuildContext context) {
    final svc = context.watch<PatientHealthService>();
    final reports = svc.reportsForTest(testId);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFB),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Reports',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: Color(0xFF1A1D29),
            ),
          ),
          const SizedBox(height: 12),
          if (reports.isEmpty)
            Text(
              'No reports uploaded yet',
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: reports.length,
              separatorBuilder: (_, __) => const SizedBox(height: 12),
              itemBuilder: (context, i) {
                final r = reports[i];
                final dt = DateTime.tryParse(r['created_at']?.toString() ?? '');
                final when = dt == null ? '' : DateFormat('MMM d, y · HH:mm').format(dt);
                final sizeBytes = r['file_size_bytes'] as int?;
                final sizeStr = sizeBytes == null ? '' : _formatBytes(sizeBytes);

                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE5E7EB)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(
                          Icons.description_rounded,
                          color: Color(0xFF6366F1),
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              r['file_name']?.toString() ?? 'Report',
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: Color(0xFF1A1D29),
                              ),
                            ),
                            if (when.isNotEmpty || sizeStr.isNotEmpty)
                              Text(
                                [when, r['file_type']?.toString() ?? '', sizeStr]
                                    .where((e) => e.isNotEmpty)
                                    .join(' · '),
                                style: TextStyle(
                                  color: Colors.grey[600],
                                  fontSize: 12,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                          ],
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.delete_outline_rounded),
                        onPressed: () => svc.deleteReport(r['id'] as String),
                        color: const Color(0xFFDC2626),
                      ),
                    ],
                  ),
                );
              },
            ),
        ],
      ),
    );
  }

  String _formatBytes(int bytes, [int decimals = 1]) {
    if (bytes <= 0) return '0 B';
    const suffixes = ['B', 'KB', 'MB', 'GB', 'TB'];
    final i = (math.log(bytes) / math.log(1024)).floor();
    final size = (bytes / math.pow(1024, i)).toStringAsFixed(decimals);
    return '$size ${suffixes[i]}';
  }
}

class _StatusBadge extends StatelessWidget {
  final String label;
  final Color color;
  final Color backgroundColor;

  const _StatusBadge({
    required this.label,
    required this.color,
    required this.backgroundColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class _TimeChip extends StatelessWidget {
  final String label;
  final String time;
  final Color color;

  const _TimeChip({
    required this.label,
    required this.time,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final hhmm = time.length >= 5 ? time.substring(0, 5) : time;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.schedule_rounded, size: 16, color: color),
          const SizedBox(width: 4),
          Text(
            '$label · $hhmm',
            style: TextStyle(
              color: color,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _CustomReminderChip extends StatelessWidget {
  final Map<String, dynamic> reminder;
  final VoidCallback onDelete;

  const _CustomReminderChip({
    required this.reminder,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final time = (reminder['scheduled_time'] ?? '').toString();
    final displayTime = time.length >= 5 ? time.substring(0, 5) : time;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: const Color(0xFFF3F4F6),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFD1D5DB)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.schedule_rounded, size: 16, color: Colors.grey[600]),
          const SizedBox(width: 4),
          Text(
            '${reminder['time_of_day'] ?? 'Custom'} · $displayTime',
            style: TextStyle(
              color: Colors.grey[700],
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: onDelete,
            child: Icon(
              Icons.close_rounded,
              size: 16,
              color: Colors.grey[500],
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const _EmptyState({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(40),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                color: const Color(0xFFF3F4F6),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Icon(
                icon,
                size: 40,
                color: Colors.grey[400],
              ),
            ),
            const SizedBox(height: 24),
            Text(
              title,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: Color(0xFF1A1D29),
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              subtitle,
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 16,
                fontWeight: FontWeight.w500,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}