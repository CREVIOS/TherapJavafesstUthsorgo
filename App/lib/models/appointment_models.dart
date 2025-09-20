// models/appointment_models.dart
import 'package:flutter/material.dart';

class ProviderModel {
  final String id;
  final String name;
  final String email;
  final String? phone;
  final String specialization;
  final int? experienceYears;
  final bool isVerified;
  final double? consultationFee;
  final String? bio;
  final double? rating;
  final int? totalReviews;

  ProviderModel({
    required this.id,
    required this.name,
    required this.email,
    this.phone,
    required this.specialization,
    this.experienceYears,
    this.isVerified = false,
    this.consultationFee,
    this.bio,
    this.rating,
    this.totalReviews,
  });

  factory ProviderModel.fromJson(Map<String, dynamic> json) {
    final userData = json['users'] ?? {};
    return ProviderModel(
      id: json['user_id'] ?? '',
      name: userData['name'] ?? 'Unknown Provider',
      email: userData['email'] ?? '',
      phone: userData['phone'],
      specialization: json['specialization'] ?? 'General',
      experienceYears: json['experience_years'],
      isVerified: json['is_verified'] ?? false,
      consultationFee: null,
      bio: json['bio'],
      rating: json['rating']?.toDouble(),
      totalReviews: json['total_reviews'],
    );
  }

  String get initials {
    final parts = name.split(' ');
    if (parts.length >= 2) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }
}

class AppointmentModel {
  final String id;
  final DateTime date;
  final TimeOfDay startTime;
  final int durationMinutes;
  final String consultationType;
  final String status;
  final String? notes;
  final ProviderModel? provider;
  // New optional fields for provider-side views
  final String? patientName;
  final String? patientEmail;
  final String? patientPhone;
  // New optional field: video room name
  final String? videoRoom;

  AppointmentModel({
    required this.id,
    required this.date,
    required this.startTime,
    required this.durationMinutes,
    required this.consultationType,
    required this.status,
    this.notes,
    this.provider,
    this.patientName,
    this.patientEmail,
    this.patientPhone,
    this.videoRoom,
  });

  factory AppointmentModel.fromJson(Map<String, dynamic> json) {
    final timeStr = json['start_time'] as String;
    final timeParts = timeStr.split(':');

    // Attempt to extract patient details if present (for provider views)
    String? patientName;
    String? patientEmail;
    String? patientPhone;
    try {
      final patientUsers = json['patient_users'];
      if (patientUsers != null && patientUsers is Map) {
        final users = patientUsers['users'];
        if (users != null && users is Map) {
          patientName = users['name'];
          patientEmail = users['email'];
          patientPhone = users['phone'];
        }
      }
    } catch (_) {}

    return AppointmentModel(
      id: json['id'],
      date: DateTime.parse(json['appointment_date']),
      startTime: TimeOfDay(
        hour: int.parse(timeParts[0]),
        minute: int.parse(timeParts[1]),
      ),
      durationMinutes: json['duration_minutes'] ?? 30,
      consultationType: json['consultation_type'] ?? 'VIDEO',
      status: json['status'] ?? 'SCHEDULED',
      notes: json['notes'],
      provider: json['provider_users'] != null
          ? ProviderModel.fromJson(json['provider_users'])
          : null,
      patientName: patientName,
      patientEmail: patientEmail,
      patientPhone: patientPhone,
      videoRoom: json['video_room'],
    );
  }

  DateTime get dateTime => DateTime(
    date.year,
    date.month,
    date.day,
    startTime.hour,
    startTime.minute,
  );

  TimeOfDay get endTime {
    final totalMinutes = startTime.hour * 60 + startTime.minute + durationMinutes;
    return TimeOfDay(
      hour: totalMinutes ~/ 60,
      minute: totalMinutes % 60,
    );
  }
}

class TimeSlot {
  final TimeOfDay startTime;
  final TimeOfDay endTime;
  final bool isAvailable;

  TimeSlot({
    required this.startTime,
    required this.endTime,
    required this.isAvailable,
  });

  String get displayText {
    final startHour = startTime.hourOfPeriod == 0 ? 12 : startTime.hourOfPeriod;
    final startPeriod = startTime.period == DayPeriod.am ? 'AM' : 'PM';

    return '${startHour.toString().padLeft(2, '0')}:${startTime.minute.toString().padLeft(2, '0')} $startPeriod';
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
          other is TimeSlot &&
              runtimeType == other.runtimeType &&
              startTime.hour == other.startTime.hour &&
              startTime.minute == other.startTime.minute;

  @override
  int get hashCode => startTime.hour.hashCode ^ startTime.minute.hashCode;
}

class ProviderSchedule {
  final Map<int, DaySchedule> weeklySchedule;

  ProviderSchedule({required this.weeklySchedule});

  factory ProviderSchedule.fromJson(List<dynamic> json) {
    final Map<int, List<SchedulePeriod>> dayPeriods = {};

    for (final item in json) {
      final dayOfWeek = item['day_of_week'] as int;
      final period = SchedulePeriod(
        startTime: item['start_time'],
        endTime: item['end_time'],
        slotDurationMinutes: item['slot_duration_minutes'] ?? 30,
      );

      if (dayPeriods.containsKey(dayOfWeek)) {
        dayPeriods[dayOfWeek]!.add(period);
      } else {
        dayPeriods[dayOfWeek] = [period];
      }
    }

    final Map<int, DaySchedule> schedule = {};
    dayPeriods.forEach((day, periods) {
      schedule[day] = DaySchedule(dayOfWeek: day, periods: periods);
    });

    return ProviderSchedule(weeklySchedule: schedule);
  }

  DaySchedule? getDaySchedule(int dayOfWeek) {
    return weeklySchedule[dayOfWeek];
  }

  List<int> get availableWeekdays => weeklySchedule.keys.toList()..sort();
}

class DaySchedule {
  final int dayOfWeek;
  final List<SchedulePeriod> periods;

  DaySchedule({
    required this.dayOfWeek,
    required this.periods,
  });
}

class SchedulePeriod {
  final String startTime;
  final String endTime;
  final int slotDurationMinutes;

  SchedulePeriod({
    required this.startTime,
    required this.endTime,
    required this.slotDurationMinutes,
  });
}

class ConsultationType {
  final String id;
  final String label;
  final String description;
  final IconData icon;
  final Color color;
  final List<Color> gradientColors;

  const ConsultationType({
    required this.id,
    required this.label,
    required this.description,
    required this.icon,
    required this.color,
    required this.gradientColors,
  });
}

final consultationTypes = [
  ConsultationType(
    id: 'VIDEO',
    label: 'Video Call',
    description: 'Face-to-face consultation',
    icon: Icons.videocam,
    color: Colors.blue,
    gradientColors: [Colors.blue.shade400, Colors.blue.shade600],
  ),
  ConsultationType(
    id: 'AUDIO',
    label: 'Audio Call',
    description: 'Voice consultation',
    icon: Icons.phone,
    color: Colors.green,
    gradientColors: [Colors.green.shade400, Colors.green.shade600],
  ),
  ConsultationType(
    id: 'CHAT',
    label: 'Chat',
    description: 'Text consultation',
    icon: Icons.chat,
    color: Colors.purple,
    gradientColors: [Colors.purple.shade400, Colors.purple.shade600],
  ),
  ConsultationType(
    id: 'PERSON',
    label: 'In Person',
    description: 'Clinic visit',
    icon: Icons.person,
    color: Colors.orange,
    gradientColors: [Colors.orange.shade400, Colors.orange.shade600],
  ),
  ConsultationType(
    id: 'EMERGENCY',
    label: 'Emergency',
    description: 'Urgent care',
    icon: Icons.emergency,
    color: Colors.red,
    gradientColors: [Colors.red.shade400, Colors.red.shade600],
  ),
];