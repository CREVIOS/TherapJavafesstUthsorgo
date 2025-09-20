// services/appointment_service.dart
import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/appointment_models.dart';
import '../utils/appointment_utils.dart';

class AppointmentService extends ChangeNotifier {
  final _supabase = Supabase.instance.client;

  // Cache for provider schedules and availability
  final Map<String, ProviderSchedule> _scheduleCache = {};
  final Map<String, List<DateTime>> _unavailableDatesCache = {};
  final Map<String, List<TimeSlot>> _bookedSlotsCache = {};

  // Get all unique departments from providers
  Future<List<String>> getDepartments() async {
    try {
      final response = await _supabase
          .from('provider_users')
          .select('specialization')
          .not('specialization', 'is', null);

      final specializations = (response as List)
          .map((item) => item['specialization'] as String)
          .toSet()
          .toList()
        ..sort();

      return specializations;
    } catch (e) {
      debugPrint('Error fetching departments: $e');
      throw Exception('Failed to load departments');
    }
  }

  // Get providers by department/specialization
  Future<List<ProviderModel>> getProvidersByDepartment(String department) async {
    try {
      final response = await _supabase
          .from('provider_users')
          .select('''
            user_id,
            users!inner(
              id,
              name,
              email,
              phone
            ),
            specialization
          ''')
          .eq('specialization', department);

      return (response as List).map((item) => ProviderModel.fromJson(item)).toList();
    } catch (e) {
      debugPrint('Error fetching providers: $e');
      throw Exception('Failed to load providers');
    }
  }

  // Get provider's weekly schedule
  Future<ProviderSchedule> getProviderSchedule(String providerId) async {
    // Check cache first
    if (_scheduleCache.containsKey(providerId)) {
      return _scheduleCache[providerId]!;
    }

    try {
      final response = await _supabase
          .from('provider_weekly_schedule')
          .select()
          .eq('provider_id', providerId)
          .eq('is_active', true)
          .order('day_of_week')
          .order('start_time');

      final schedule = ProviderSchedule.fromJson(response as List);
      _scheduleCache[providerId] = schedule;

      return schedule;
    } catch (e) {
      debugPrint('Error fetching provider schedule: $e');
      throw Exception('Failed to load schedule');
    }
  }

  // Get provider's unavailable dates
  Future<List<DateTime>> getProviderUnavailableDates(String providerId, DateTime startDate, DateTime endDate) async {
    final cacheKey = '$providerId-${startDate.toIso8601String()}-${endDate.toIso8601String()}';

    if (_unavailableDatesCache.containsKey(cacheKey)) {
      return _unavailableDatesCache[cacheKey]!;
    }

    try {
      final response = await _supabase
          .from('provider_unavailable')
          .select('unavailable_date, start_time, end_time')
          .eq('provider_id', providerId)
          .gte('unavailable_date', startDate.toIso8601String().split('T')[0])
          .lte('unavailable_date', endDate.toIso8601String().split('T')[0]);

      final unavailableDates = (response as List)
          .map((item) => DateTime.parse(item['unavailable_date']))
          .toList();

      _unavailableDatesCache[cacheKey] = unavailableDates;
      return unavailableDates;
    } catch (e) {
      debugPrint('Error fetching unavailable dates: $e');
      return [];
    }
  }

  // Get booked slots for a specific date
  Future<List<TimeSlot>> getBookedSlots(String providerId, DateTime date) async {
    final cacheKey = '$providerId-${date.toIso8601String().split('T')[0]}';

    if (_bookedSlotsCache.containsKey(cacheKey)) {
      return _bookedSlotsCache[cacheKey]!;
    }

    try {
      final dateStr = date.toIso8601String().split('T')[0];
      final response = await _supabase
          .from('appointments')
          .select('start_time, end_time, duration_minutes')
          .eq('provider_id', providerId)
          .eq('appointment_date', dateStr)
          .neq('status', 'CANCELLED')
          .neq('status', 'NO_SHOW');

      final bookedSlots = (response as List).map((item) {
        final startTime = AppointmentUtils.parseTime(item['start_time']);
        final duration = item['duration_minutes'] ?? 30;
        final endTime = AppointmentUtils.calculateEndTime(startTime, duration);

        return TimeSlot(
          startTime: startTime,
          endTime: endTime,
          isAvailable: false,
        );
      }).toList();

      _bookedSlotsCache[cacheKey] = bookedSlots;
      return bookedSlots;
    } catch (e) {
      debugPrint('Error fetching booked slots: $e');
      return [];
    }
  }

  // Get available time slots for a specific date
  Future<List<TimeSlot>> getAvailableTimeSlots(String providerId, DateTime date) async {
    try {
      // Get provider's schedule for this day
      final schedule = await getProviderSchedule(providerId);
      final dayOfWeek = date.weekday; // 1 = Monday, 7 = Sunday

      final daySchedule = schedule.getDaySchedule(dayOfWeek);
      if (daySchedule == null) {
        return []; // Provider doesn't work on this day
      }

      // Get booked slots
      final bookedSlots = await getBookedSlots(providerId, date);

      // Check if entire day is unavailable
      final unavailableDates = await getProviderUnavailableDates(
        providerId,
        date,
        date.add(const Duration(days: 1)),
      );

      if (unavailableDates.any((d) =>
      d.year == date.year && d.month == date.month && d.day == date.day)) {
        return []; // Entire day is unavailable
      }

      // Generate available slots
      final availableSlots = <TimeSlot>[];

      for (final period in daySchedule.periods) {
        final startTime = AppointmentUtils.parseTime(period.startTime);
        final endTime = AppointmentUtils.parseTime(period.endTime);
        final slotDuration = period.slotDurationMinutes;

        var currentSlotStart = startTime;

        while (true) {
          final currentSlotEnd = AppointmentUtils.calculateEndTime(currentSlotStart, slotDuration);

          final nextMinutes = currentSlotEnd.hour * 60 + currentSlotEnd.minute;
          final periodEndMinutes = endTime.hour * 60 + endTime.minute;
          if (nextMinutes > periodEndMinutes) {
            break;
          }

          // Check if this slot conflicts with any booked slots
          final isBooked = bookedSlots.any((booked) =>
              AppointmentUtils.timeSlotsOverlap(
                currentSlotStart,
                currentSlotEnd,
                booked.startTime,
                booked.endTime,
              ));

          // Only add if not booked and if it's in the future
          final slotDateTime = DateTime(
            date.year,
            date.month,
            date.day,
            currentSlotStart.hour,
            currentSlotStart.minute,
          );

          if (!isBooked && slotDateTime.isAfter(DateTime.now())) {
            availableSlots.add(TimeSlot(
              startTime: currentSlotStart,
              endTime: currentSlotEnd,
              isAvailable: true,
            ));
          }

          currentSlotStart = currentSlotEnd;
        }
      }

      return availableSlots;
    } catch (e) {
      debugPrint('Error getting available time slots: $e');
      return [];
    }
  }

  // Check if a provider has any available dates in the next N days
  Future<List<DateTime>> getProviderAvailableDates(String providerId, int daysAhead) async {
    final availableDates = <DateTime>[];
    final today = DateTime.now();

    for (int i = 1; i <= daysAhead; i++) {
      final date = today.add(Duration(days: i));
      final slots = await getAvailableTimeSlots(providerId, date);

      if (slots.isNotEmpty) {
        availableDates.add(date);
      }
    }

    return availableDates;
  }

  // Create a new appointment
  Future<void> createAppointment({
    required String providerId,
    required DateTime date,
    required TimeSlot timeSlot,
    required String consultationType,
    String? notes,
  }) async {
    try {
      final user = _supabase.auth.currentUser;
      if (user == null) throw Exception('User not authenticated');

      // Get patient_id from patient_users table
      final patientResponse = await _supabase
          .from('patient_users')
          .select('user_id')
          .eq('user_id', user.id)
          .single();

      final appointment = {
        'patient_id': patientResponse['user_id'],
        'provider_id': providerId,
        'appointment_date': date.toIso8601String().split('T')[0],
        'start_time': AppointmentUtils.formatTimeForDb(timeSlot.startTime),
        'duration_minutes': (timeSlot.endTime.hour * 60 + timeSlot.endTime.minute) - (timeSlot.startTime.hour * 60 + timeSlot.startTime.minute),
        'consultation_type': consultationType,
        'status': 'SCHEDULED',
        'urgency_level': consultationType == 'EMERGENCY' ? 'HIGH' : 'LOW',
        'notes': notes,
      };

      await _supabase.from('appointments').insert(appointment);

      // Clear relevant caches
      _bookedSlotsCache.removeWhere((key, value) => key.startsWith(providerId));

      notifyListeners();
    } catch (e) {
      debugPrint('Error creating appointment: $e');
      throw Exception('Failed to book appointment: $e');
    }
  }

  // Get upcoming appointments for current user
  Future<List<AppointmentModel>> getUpcomingAppointments() async {
    try {
      final user = _supabase.auth.currentUser;
      if (user == null) return [];

      final response = await _supabase
          .from('appointments')
          .select('''
            id,
            appointment_date,
            start_time,
            duration_minutes,
            consultation_type,
            status,
            notes,
            video_room,
            provider_users!inner(
              user_id,
              users!inner(
                name,
                email,
                phone
              ),
              specialization
            )
          ''')
          .eq('patient_id', user.id)
          .gte('appointment_date', DateTime.now().toIso8601String().split('T')[0])
          .neq('status', 'CANCELLED')
          .neq('status', 'COMPLETED')
          .order('appointment_date')
          .order('start_time');

      return (response as List).map((item) => AppointmentModel.fromJson(item)).toList();
    } catch (e) {
      debugPrint('Error fetching upcoming appointments: $e');
      return [];
    }
  }

  // Get upcoming appointments for PROVIDER (doctor)
  Future<List<AppointmentModel>> getProviderAppointments() async {
    try {
      final user = _supabase.auth.currentUser;
      if (user == null) return [];

      final response = await _supabase
          .from('appointments')
          .select('''
            id,
            appointment_date,
            start_time,
            duration_minutes,
            consultation_type,
            status,
            notes,
            patient_users!inner(
              user_id,
              users!inner(
                name,
                email,
                phone
              )
            )
          ''')
          .eq('provider_id', user.id)
          .gte('appointment_date', DateTime.now().toIso8601String().split('T')[0])
          .neq('status', 'CANCELLED')
          .order('appointment_date')
          .order('start_time');

      return (response as List).map((item) => AppointmentModel.fromJson(item)).toList();
    } catch (e) {
      debugPrint('Error fetching provider appointments: $e');
      return [];
    }
  }

  // Get a specific appointment by ID (with both patient and provider joins when available)
  Future<AppointmentModel?> getAppointmentById(String appointmentId) async {
    try {
      final response = await _supabase
          .from('appointments')
          .select('''
            id,
            appointment_date,
            start_time,
            duration_minutes,
            consultation_type,
            status,
            notes,
            video_room,
            patient_users(
              user_id,
              users(name,email,phone)
            ),
            provider_users(
              user_id,
              users(name,email,phone),
              specialization
            )
          ''')
          .eq('id', appointmentId)
          .maybeSingle();

      if (response == null) return null;
      return AppointmentModel.fromJson(response as Map<String, dynamic>);
    } catch (e) {
      debugPrint('Error fetching appointment by id: $e');
      return null;
    }
  }

  // Cancel appointment
  Future<void> cancelAppointment(String appointmentId) async {
    try {
      await _supabase
          .from('appointments')
          .update({'status': 'CANCELLED'})
          .eq('id', appointmentId);

      // Clear caches
      _bookedSlotsCache.clear();

      notifyListeners();
    } catch (e) {
      debugPrint('Error cancelling appointment: $e');
      throw Exception('Failed to cancel appointment');
    }
  }

  // Confirm appointment
  Future<void> confirmAppointment(String appointmentId) async {
    try {
      await _supabase
          .from('appointments')
          .update({'status': 'CONFIRMED'})
          .eq('id', appointmentId);
      notifyListeners();
    } catch (e) {
      debugPrint('Error confirming appointment: $e');
      throw Exception('Failed to confirm appointment');
    }
  }

  // Clear all caches
  void clearCache() {
    _scheduleCache.clear();
    _unavailableDatesCache.clear();
    _bookedSlotsCache.clear();
  }
}