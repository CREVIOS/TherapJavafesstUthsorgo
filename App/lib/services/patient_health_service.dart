import 'dart:async';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class PatientHealthService extends ChangeNotifier {
  final SupabaseClient _supabase = Supabase.instance.client;

  bool _isLoading = false;
  String? _error;

  // Medications state
  List<Map<String, dynamic>> _medications = [];
  bool _showActiveOnly = true;
  String _medicationSearch = '';

  // Reminders state (by medicationId)
  final Map<String, List<Map<String, dynamic>>> _medicationIdToReminders = {};

  // Tests state
  List<Map<String, dynamic>> _tests = [];
  List<Map<String, dynamic>> _testReports = [];
  String _testSearch = '';

  // Health plans state
  List<Map<String, dynamic>> _healthPlans = [];

  bool get isLoading => _isLoading;
  String? get error => _error;

  List<Map<String, dynamic>> get medications {
    final filtered = _medications.where((m) {
      final matchesActive = _showActiveOnly ? (m['is_active'] == true) : true;
      final q = _medicationSearch.trim().toLowerCase();
      final matchesSearch = q.isEmpty
          ? true
          : (m['medication_name']?.toString().toLowerCase().contains(q) ?? false);
      return matchesActive && matchesSearch;
    }).toList();
    filtered.sort((a, b) => DateTime.parse(b['created_at']).compareTo(DateTime.parse(a['created_at'])));
    return filtered;
  }

  bool get showActiveOnly => _showActiveOnly;
  String get medicationSearch => _medicationSearch;

  List<Map<String, dynamic>> remindersForMedication(String medicationId) =>
      _medicationIdToReminders[medicationId] ?? const [];

  List<Map<String, dynamic>> get tests {
    final q = _testSearch.trim().toLowerCase();
    final filtered = _tests.where((t) {
      final cat = t['test_categories'] as Map<String, dynamic>?;
      final name = cat?['name']?.toString().toLowerCase() ?? '';
      final providerName = t['provider_users']?['users']?['name']?.toString().toLowerCase() ?? '';
      final testCode = cat?['test_code']?.toString().toLowerCase() ?? '';
      final match = q.isEmpty ||
          name.contains(q) ||
          providerName.contains(q) ||
          testCode.contains(q);
      return match;
    }).toList();
    filtered.sort((a, b) => DateTime.parse(b['created_at']).compareTo(DateTime.parse(a['created_at'])));
    return filtered;
  }

  List<Map<String, dynamic>> get testReports => _testReports;
  String get testSearch => _testSearch;

  List<Map<String, dynamic>> get healthPlans => _healthPlans;
  List<Map<String, dynamic>> get activeHealthPlans =>
      _healthPlans.where((p) => (p['is_active'] ?? true) == true).toList();

  void _setLoading(bool value) {
    _isLoading = value;
    notifyListeners();
  }

  void _setError(String? value) {
    _error = value;
    notifyListeners();
  }

  Future<String> _requireUserId() async {
    final uid = _supabase.auth.currentUser?.id;
    if (uid == null) throw Exception('User not authenticated');
    return uid;
  }

  Future<void> loadAll() async {
    _setLoading(true);
    _setError(null);
    try {
      await Future.wait([
        loadMedications(),
        loadTestsAndReports(),
        loadHealthPlans(),
      ]);
    } catch (e) {
      _setError('Failed to load health data: $e');
    } finally {
      _setLoading(false);
    }
  }

  // Medications
  Future<void> loadMedications() async {
    try {
      final uid = await _requireUserId();
      final data = await _supabase
          .from('patient_medications')
          .select('''
            id,
            patient_id,
            medication_name,
            dosage,
            frequency,
            prescribed_by,
            start_date,
            end_date,
            is_active,
            health_plan_id,
            ai_safety_check,
            notes,
            created_at,
            morning_time,
            afternoon_time,
            night_time,
            frequency_per_day,
            reminder_enabled,
            consultation_id,
            provider_users:provider_users!patient_medications_prescribed_by_fkey(
              users(name)
            )
          ''')
          .eq('patient_id', uid)
          .order('created_at', ascending: false);

      _medications = List<Map<String, dynamic>>.from(data as List);

      // Load reminders for all medications in one go
      final medIds = _medications.map((m) => m['id'] as String).toList();
      if (medIds.isNotEmpty) {
        final reminders = await _supabase
            .from('medication_reminders')
            .select()
            .inFilter('medication_id', medIds);
        _medicationIdToReminders.clear();
        for (final r in (reminders as List)) {
          final mid = r['medication_id'] as String;
          (_medicationIdToReminders[mid] ??= []).add(Map<String, dynamic>.from(r as Map));
        }
      } else {
        _medicationIdToReminders.clear();
      }

      notifyListeners();
    } catch (e) {
      _setError('Failed to load medications: $e');
    }
  }

  void setMedicationSearch(String query) {
    _medicationSearch = query;
    notifyListeners();
  }

  void setShowActiveOnly(bool value) {
    _showActiveOnly = value;
    notifyListeners();
  }

  Future<void> toggleMedicationReminder({
    required String medicationId,
    required bool enabled,
  }) async {
    try {
      await _supabase
          .from('patient_medications')
          .update({'reminder_enabled': enabled})
          .eq('id', medicationId);

      // Optimistic update
      final idx = _medications.indexWhere((m) => m['id'] == medicationId);
      if (idx != -1) {
        _medications[idx] = {..._medications[idx], 'reminder_enabled': enabled};
      }
      notifyListeners();
    } catch (e) {
      _setError('Failed to toggle reminder: $e');
    }
  }

  Future<void> bulkToggleReminders({required bool enableAll}) async {
    try {
      final uid = await _requireUserId();
      await _supabase
          .from('patient_medications')
          .update({'reminder_enabled': enableAll})
          .eq('patient_id', uid)
          .eq('is_active', true);

      for (var i = 0; i < _medications.length; i++) {
        if (_medications[i]['is_active'] == true) {
          _medications[i] = {..._medications[i], 'reminder_enabled': enableAll};
        }
      }
      notifyListeners();
    } catch (e) {
      _setError('Failed to update reminders: $e');
    }
  }

  Future<void> addOrUpdateReminder({
    required String medicationId,
    required String timeOfDay,
    required TimeOfDay time,
    bool reminderActive = false,
  }) async {
    try {
      final uid = await _requireUserId();
      final scheduledString = _formatTimeOfDay(time);
      final existing = remindersForMedication(medicationId)
          .firstWhere((r) => (r['time_of_day']?.toString().toLowerCase() ?? '') == timeOfDay.toLowerCase(), orElse: () => {});

      if (existing.isNotEmpty) {
        final id = existing['id'] as String;
        await _supabase
            .from('medication_reminders')
            .update({
              'scheduled_time': scheduledString,
              'reminder_active': reminderActive,
            })
            .eq('id', id);
      } else {
        await _supabase.from('medication_reminders').insert({
          'medication_id': medicationId,
          'patient_id': uid,
          'scheduled_time': scheduledString,
          'time_of_day': timeOfDay,
          'reminder_active': reminderActive,
        });
      }

      await loadMedications();
    } catch (e) {
      _setError('Failed to save reminder: $e');
    }
  }

  Future<void> deleteReminder(String reminderId, String medicationId) async {
    try {
      await _supabase.from('medication_reminders').delete().eq('id', reminderId);
      final list = _medicationIdToReminders[medicationId];
      if (list != null) {
        list.removeWhere((r) => r['id'] == reminderId);
      }
      notifyListeners();
    } catch (e) {
      _setError('Failed to delete reminder: $e');
    }
  }

  // Tests & Reports
  Future<void> loadTestsAndReports() async {
    try {
      final uid = await _requireUserId();

      // Fetch tests minimal fields first (no joins to avoid RLS/join issues)
      final tests = await _supabase
          .from('patient_tests')
          .select('''
            id,
            patient_id,
            provider_id,
            appointment_id,
            consultation_id,
            test_category_id,
            result_summary,
            abnormal_flags,
            created_at,
            updated_at
          ''')
          .eq('patient_id', uid)
          .order('created_at', ascending: false);

      final testList = List<Map<String, dynamic>>.from(tests as List);

      // Collect unique category IDs and fetch categories in one query
      final categoryIds = testList
          .map((t) => t['test_category_id'])
          .where((id) => id != null)
          .cast<String>()
          .toSet()
          .toList();
      Map<String, Map<String, dynamic>> idToCategory = {};
      if (categoryIds.isNotEmpty) {
        final cats = await _supabase
            .from('test_categories')
            .select('id, name, test_code, sample_type, description')
            .inFilter('id', categoryIds);
        for (final c in (cats as List)) {
          final cm = Map<String, dynamic>.from(c as Map);
          idToCategory[cm['id'] as String] = cm;
        }
      }

      // Optionally fetch provider display name through a light view if available, else skip
      // Attach nested maps like earlier UI expects
      for (var i = 0; i < testList.length; i++) {
        final t = testList[i];
        final cat = idToCategory[(t['test_category_id'] ?? '') as String];
        testList[i] = {
          ...t,
          if (cat != null) 'test_categories': cat,
        };
      }

      _tests = testList;

      final reports = await _supabase
          .from('patient_reports')
          .select()
          .eq('patient_id', uid)
          .order('created_at', ascending: false);
      _testReports = List<Map<String, dynamic>>.from(reports as List);

      notifyListeners();
    } catch (e) {
      _setError('Failed to load tests: $e');
    }
  }

  // Health Plans
  Future<void> loadHealthPlans() async {
    try {
      final uid = await _requireUserId();
      final data = await _supabase
          .from('health_plans')
          .select('''
            id,
            patient_id,
            plan_name,
            dietary_plan,
            exercise_plan,
            monitoring_schedule,
            created_by,
            is_active,
            created_at,
            updated_at
          ''')
          .eq('patient_id', uid)
          .order('created_at', ascending: false);

      _healthPlans = List<Map<String, dynamic>>.from(data as List);
      notifyListeners();
    } catch (e) {
      _setError('Failed to load health plans: $e');
    }
  }

  void setTestSearch(String value) {
    _testSearch = value;
    notifyListeners();
  }

  List<Map<String, dynamic>> reportsForTest(String testId) {
    return _testReports.where((r) => (r['related_test_id'] ?? '') == testId).toList();
  }

  String computeTestStatus(Map<String, dynamic> test) {
    final hasResults = (test['result_summary']?.toString().isNotEmpty ?? false);
    final hasReports = _testReports.any((r) => (r['related_test_id'] ?? '') == test['id']);
    if (hasReports) return 'Report Uploaded';
    if (hasResults) return 'Results Available';
    return 'Pending';
  }

  Future<Map<String, dynamic>> uploadReport({
    required String? relatedTestId,
    required String fileName,
    required String fileType,
    required Uint8List bytes,
    List<String> tags = const [],
  }) async {
    final maxSizeBytes = 10 * 1024 * 1024; // 10MB to match backend validation
    if (bytes.length > maxSizeBytes) {
      throw Exception('File exceeds 10MB limit');
    }

    final allowed = <String>{'pdf', 'jpeg', 'jpg', 'png', 'docx'};
    final ext = _extensionOf(fileName).toLowerCase();
    if (!allowed.contains(ext)) {
      throw Exception('Unsupported file type: .$ext');
    }

    final uid = await _requireUserId();

    // Create deterministic-ish unique path: <patientId>/<millis>_<sha256>.<ext>
    final checksum = sha256.convert(bytes).toString();
    final storagePath = '$uid/${DateTime.now().millisecondsSinceEpoch}_$checksum.$ext';

    // Upload to Supabase Storage bucket "reports" (S3-compatible)
    await _supabase.storage.from('reports').uploadBinary(
      storagePath,
      bytes,
      fileOptions: FileOptions(contentType: _mimeForExtension(ext), upsert: false),
    );

    // Public URL (bucket must be public or RLS function should sign URL server-side)
    final publicUrl = _supabase.storage.from('reports').getPublicUrl(storagePath);

    final payload = {
      'patient_id': uid,
      'uploaded_by': uid,
      'related_test_id': relatedTestId,
      'report_type': 'DOCUMENT',
      'title': fileName,
      'file_url': publicUrl,
      'file_name': fileName,
      'file_type': _mimeForExtension(ext),
      'file_size_bytes': bytes.length,
      'checksum_sha256': checksum,
      'tags': tags.isEmpty ? null : tags,
    };

    final inserted = await _supabase
        .from('patient_reports')
        .insert({
          'patient_id': uid,
          'uploaded_by': uid,
          'related_test_id': relatedTestId,
          'report_type': 'DOCUMENT',
          'title': fileName,
          'file_url': publicUrl,
          'file_name': fileName,
          'file_type': _mimeForExtension(ext),
          'file_size_bytes': bytes.length,
          'checksum_sha256': checksum,
          'tags': tags.isEmpty ? null : tags,
        })
        .select()
        .maybeSingle();

    if (inserted != null) {
      _testReports.insert(0, inserted);
      notifyListeners();
      return inserted;
    }

    // Fallback to local payload if DB insert does not return row
    _testReports.insert(0, payload);
    notifyListeners();
    return payload;
  }

  Future<void> deleteReport(String reportId) async {
    try {
      // Fetch the report to get file_url so we can remove from storage as well
      final existing = await _supabase
          .from('patient_reports')
          .select('id, file_url')
          .eq('id', reportId)
          .maybeSingle();

      final fileUrl = existing?['file_url']?.toString();
      if (fileUrl != null && fileUrl.isNotEmpty) {
        final storagePath = _storagePathFromPublicUrl(fileUrl);
        if (storagePath.isNotEmpty) {
          try {
            await _supabase.storage.from('reports').remove([storagePath]);
          } catch (_) {
            // Ignore storage deletion errors to avoid blocking DB delete
          }
        }
      }

      await _supabase.from('patient_reports').delete().eq('id', reportId);
      _testReports.removeWhere((r) => r['id'] == reportId);
      notifyListeners();
    } catch (e) {
      _setError('Failed to delete report: $e');
    }
  }

  String _formatTimeOfDay(TimeOfDay t) {
    final dt = DateTime(0, 1, 1, t.hour, t.minute);
    return DateFormat('HH:mm:ss').format(dt);
  }

  String _extensionOf(String fileName) {
    final i = fileName.lastIndexOf('.');
    if (i == -1) return '';
    return fileName.substring(i + 1);
  }

  String _mimeForExtension(String ext) {
    switch (ext.toLowerCase()) {
      case 'pdf':
        return 'application/pdf';
      case 'png':
        return 'image/png';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'docx':
        return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      default:
        return 'application/octet-stream';
    }
  }

  String _storagePathFromPublicUrl(String url) {
    const marker = '/storage/v1/object/public/reports/';
    final idx = url.indexOf(marker);
    if (idx == -1) return '';
    return url.substring(idx + marker.length);
  }
} 