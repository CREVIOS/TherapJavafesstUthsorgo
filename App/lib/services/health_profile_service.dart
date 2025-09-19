import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class HealthProfileService extends ChangeNotifier {
  final SupabaseClient _supabase = Supabase.instance.client;

  bool _isLoading = false;
  String? _error;

  // Patient data
  Map<String, dynamic>? _patientProfile;
  List<Map<String, dynamic>> _medications = [];
  List<Map<String, dynamic>> _healthMetrics = [];
  List<Map<String, dynamic>> _healthPlans = [];

  // Provider data
  Map<String, dynamic>? _providerProfile;
  List<Map<String, dynamic>> _upcomingAppointments = [];
  List<Map<String, dynamic>> _patientsList = [];

  // Getters
  bool get isLoading => _isLoading;
  String? get error => _error;
  Map<String, dynamic>? get patientProfile => _patientProfile;
  Map<String, dynamic>? get providerProfile => _providerProfile;
  List<Map<String, dynamic>> get medications => _medications;
  List<Map<String, dynamic>> get healthMetrics => _healthMetrics;
  List<Map<String, dynamic>> get healthPlans => _healthPlans;
  List<Map<String, dynamic>> get upcomingAppointments => _upcomingAppointments;
  List<Map<String, dynamic>> get patientsList => _patientsList;

  void _setLoadingSilent(bool loading) {
    _isLoading = loading;
  }

  void _notify() {
    notifyListeners();
  }

  void _setError(String? error) {
    _error = error;
  }

  Future<void> loadPatientProfile() async {
    _setLoadingSilent(true);
    _setError(null);

    try {
      final userId = _supabase.auth.currentUser?.id;
      if (userId == null) throw Exception('User not authenticated');

      // Load patient profile
      final patientData = await _supabase
          .from('patient_users')
          .select('*, users!inner(*)')
          .eq('user_id', userId)
          .maybeSingle();

      if (patientData != null) {
        _patientProfile = patientData;
      }

      // Load medications
      final medicationsData = await _supabase
          .from('patient_medications')
          .select('*, provider_users!patient_medications_prescribed_by_fkey(users!inner(name))')
          .eq('patient_id', userId)
          .eq('is_active', true)
          .order('created_at', ascending: false);

      _medications = List<Map<String, dynamic>>.from(medicationsData);

      // Load recent health metrics
      final metricsData = await _supabase
          .from('health_metrics')
          .select('*')
          .eq('patient_id', userId)
          .order('timestamp', ascending: false)
          .limit(50);

      _healthMetrics = List<Map<String, dynamic>>.from(metricsData);

      // Load active health plans
      final plansData = await _supabase
          .from('health_plans')
          .select('*, provider_users!health_plans_created_by_fkey(users!inner(name))')
          .eq('patient_id', userId)
          .eq('is_active', true)
          .order('created_at', ascending: false);

      _healthPlans = List<Map<String, dynamic>>.from(plansData);

    } catch (e) {
      _setError('Failed to load patient profile: $e');
    } finally {
      _setLoadingSilent(false);
      _notify();
    }
  }

  Future<void> loadProviderProfile() async {
    _setLoadingSilent(true);
    _setError(null);

    try {
      final userId = _supabase.auth.currentUser?.id;
      if (userId == null) throw Exception('User not authenticated');

      // Load provider profile
      final providerData = await _supabase
          .from('provider_users')
          .select('*, users!inner(*)')
          .eq('user_id', userId)
          .maybeSingle();

      if (providerData != null) {
        _providerProfile = providerData;
      }

      // Load upcoming appointments
      final appointmentsData = await _supabase
          .from('appointments')
          .select('*, patient_users!appointments_patient_id_fkey(users!inner(name, email))')
          .eq('provider_id', userId)
          .gte('appointment_date', DateTime.now().toIso8601String().split('T')[0])
          .inFilter('status', ['SCHEDULED', 'CONFIRMED'])
          .order('appointment_date', ascending: true)
          .order('start_time', ascending: true)
          .limit(10);

      _upcomingAppointments = List<Map<String, dynamic>>.from(appointmentsData);

      // Load recent patients
      final patientsData = await _supabase
          .from('appointments')
          .select('patient_users!appointments_patient_id_fkey(user_id, users!inner(name, email)), appointment_date')
          .eq('provider_id', userId)
          .eq('status', 'COMPLETED')
          .order('appointment_date', ascending: false)
          .limit(20);

      // Remove duplicates and keep most recent
      final seen = <String>{};
      _patientsList = patientsData
          .where((item) {
        final patientId = item['patient_users']['user_id'];
        if (seen.contains(patientId)) return false;
        seen.add(patientId);
        return true;
      })
          .take(10)
          .toList();

    } catch (e) {
      _setError('Failed to load provider profile: $e');
    } finally {
      _setLoadingSilent(false);
      _notify();
    }
  }

  Future<void> updatePatientProfile(Map<String, dynamic> updates) async {
    _setLoadingSilent(true);
    _setError(null);

    try {
      final userId = _supabase.auth.currentUser?.id;
      if (userId == null) throw Exception('User not authenticated');

      await _supabase
          .from('patient_users')
          .update(updates)
          .eq('user_id', userId);

      // Reload profile
      await loadPatientProfile();

    } catch (e) {
      _setError('Failed to update profile: $e');
    } finally {
      _setLoadingSilent(false);
      _notify();
    }
  }

  Future<void> addHealthMetric({
    required String metricType,
    required double value,
    required String unit,
  }) async {
    _setLoadingSilent(true);
    _setError(null);

    try {
      final userId = _supabase.auth.currentUser?.id;
      if (userId == null) throw Exception('User not authenticated');

      await _supabase.from('health_metrics').insert({
        'patient_id': userId,
        'metric_type': metricType,
        'value': value,
        'unit': unit,
        'timestamp': DateTime.now().toIso8601String(),
      });

      // Reload metrics
      await loadPatientProfile();

    } catch (e) {
      _setError('Failed to add health metric: $e');
    } finally {
      _setLoadingSilent(false);
      _notify();
    }
  }

  void clearData() {
    _patientProfile = null;
    _providerProfile = null;
    _medications = [];
    _healthMetrics = [];
    _healthPlans = [];
    _upcomingAppointments = [];
    _patientsList = [];
    _error = null;
    _notify();
  }
}