// utils/appointment_utils.dart
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class AppointmentUtils {
  // Parse time string (HH:mm:ss) to TimeOfDay
  static TimeOfDay parseTime(String timeStr) {
    final parts = timeStr.split(':');
    return TimeOfDay(
      hour: int.parse(parts[0]),
      minute: int.parse(parts[1]),
    );
  }

  // Format TimeOfDay for database (HH:mm:ss)
  static String formatTimeForDb(TimeOfDay time) {
    final hour = time.hour.toString().padLeft(2, '0');
    final minute = time.minute.toString().padLeft(2, '0');
    return '$hour:$minute:00';
  }

  // Check if two time slots overlap
  static bool timeSlotsOverlap(
      TimeOfDay start1,
      TimeOfDay end1,
      TimeOfDay start2,
      TimeOfDay end2,
      ) {
    final start1Minutes = start1.hour * 60 + start1.minute;
    final end1Minutes = end1.hour * 60 + end1.minute;
    final start2Minutes = start2.hour * 60 + start2.minute;
    final end2Minutes = end2.hour * 60 + end2.minute;

    return (start1Minutes < end2Minutes) && (end1Minutes > start2Minutes);
  }

  // Get next available date for a provider (considering their schedule)
  static DateTime? getNextAvailableDate(List<int> availableWeekdays, int daysToCheck) {
    final today = DateTime.now();

    for (int i = 1; i <= daysToCheck; i++) {
      final date = today.add(Duration(days: i));
      if (availableWeekdays.contains(date.weekday)) {
        return date;
      }
    }

    return null;
  }

  // Format appointment date and time for display
  static String formatAppointmentDateTime(DateTime date, TimeOfDay time) {
    final dateStr = DateFormat('EEEE, MMMM d, y').format(date);
    final timeStr = formatTimeDisplay(time);
    return '$dateStr at $timeStr';
  }

  // Format time for display (12-hour format)
  static String formatTimeDisplay(TimeOfDay time) {
    final hour = time.hourOfPeriod == 0 ? 12 : time.hourOfPeriod;
    final minute = time.minute.toString().padLeft(2, '0');
    final period = time.period == DayPeriod.am ? 'AM' : 'PM';
    return '$hour:$minute $period';
  }

  // Get appointment reminder text
  static String getAppointmentReminder(DateTime date, TimeOfDay time, String providerName) {
    final appointmentTime = formatAppointmentDateTime(date, time);
    return 'You have an appointment with $providerName on $appointmentTime';
  }

  // Calculate appointment end time
  static TimeOfDay calculateEndTime(TimeOfDay startTime, int durationMinutes) {
    final totalMinutes = startTime.hour * 60 + startTime.minute + durationMinutes;
    return TimeOfDay(
      hour: totalMinutes ~/ 60,
      minute: totalMinutes % 60,
    );
  }

  // Check if appointment is in the past
  static bool isAppointmentInPast(DateTime date, TimeOfDay time) {
    final appointmentDateTime = DateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    );
    return appointmentDateTime.isBefore(DateTime.now());
  }

  // Get appointment status color
  static Color getStatusColor(String status) {
    switch (status.toUpperCase()) {
      case 'SCHEDULED':
        return Colors.blue;
      case 'CONFIRMED':
        return Colors.green;
      case 'IN_PROGRESS':
        return Colors.orange;
      case 'COMPLETED':
        return Colors.grey;
      case 'CANCELLED':
        return Colors.red;
      case 'NO_SHOW':
        return Colors.red.shade300;
      default:
        return Colors.grey;
    }
  }

  // Get consultation type icon
  static IconData getConsultationIcon(String type) {
    switch (type.toUpperCase()) {
      case 'VIDEO':
        return Icons.videocam;
      case 'AUDIO':
        return Icons.phone;
      case 'CHAT':
        return Icons.chat;
      case 'PERSON':
        return Icons.person;
      case 'EMERGENCY':
        return Icons.emergency;
      default:
        return Icons.medical_services;
    }
  }

  // Generate time slots for a given period
  static List<TimeOfDay> generateTimeSlots(
      TimeOfDay startTime,
      TimeOfDay endTime,
      int slotDurationMinutes,
      ) {
    final slots = <TimeOfDay>[];
    var currentTime = startTime;

    while (true) {
      slots.add(currentTime);

      final nextTime = calculateEndTime(currentTime, slotDurationMinutes);
      final nextMinutes = nextTime.hour * 60 + nextTime.minute;
      final endMinutes = endTime.hour * 60 + endTime.minute;

      if (nextMinutes > endMinutes) break;

      currentTime = nextTime;
    }

    return slots;
  }

  // Validate appointment booking
  static String? validateAppointmentBooking({
    required DateTime? date,
    required TimeOfDay? time,
    required String consultationType,
  }) {
    if (date == null) {
      return 'Please select a date';
    }

    if (time == null) {
      return 'Please select a time';
    }

    if (isAppointmentInPast(date, time)) {
      return 'Cannot book appointments in the past';
    }

    if (consultationType.isEmpty) {
      return 'Please select consultation type';
    }

    // Check if appointment is too far in the future (e.g., more than 90 days)
    final maxFutureDate = DateTime.now().add(const Duration(days: 90));
    if (date.isAfter(maxFutureDate)) {
      return 'Cannot book appointments more than 90 days in advance';
    }

    return null; // No validation errors
  }

  // Get department icon
  static IconData getDepartmentIcon(String department) {
    final lower = department.toLowerCase();

    if (lower.contains('cardio') || lower.contains('heart')) {
      return Icons.favorite;
    } else if (lower.contains('neuro') || lower.contains('brain')) {
      return Icons.psychology;
    } else if (lower.contains('pediatric') || lower.contains('child')) {
      return Icons.child_care;
    } else if (lower.contains('ortho') || lower.contains('bone')) {
      return Icons.accessibility_new;
    } else if (lower.contains('derm') || lower.contains('skin')) {
      return Icons.face;
    } else if (lower.contains('emergency') || lower.contains('urgent')) {
      return Icons.emergency;
    } else if (lower.contains('dental') || lower.contains('tooth')) {
      return Icons.sentiment_satisfied;
    } else if (lower.contains('eye') || lower.contains('ophthal')) {
      return Icons.visibility;
    } else if (lower.contains('ent') || lower.contains('ear')) {
      return Icons.hearing;
    } else if (lower.contains('gastro') || lower.contains('stomach')) {
      return Icons.restaurant;
    } else if (lower.contains('gyneco') || lower.contains('obstet')) {
      return Icons.pregnant_woman;
    } else if (lower.contains('uro')) {
      return Icons.wc;
    } else if (lower.contains('pulmo') || lower.contains('lung')) {
      return Icons.air;
    } else if (lower.contains('endo') || lower.contains('diabet')) {
      return Icons.bloodtype;
    } else if (lower.contains('rheumat')) {
      return Icons.accessible_forward;
    } else if (lower.contains('psych') || lower.contains('mental')) {
      return Icons.psychology_alt;
    } else if (lower.contains('oncol') || lower.contains('cancer')) {
      return Icons.healing;
    } else if (lower.contains('radio')) {
      return Icons.scanner;
    } else if (lower.contains('patho') || lower.contains('lab')) {
      return Icons.biotech;
    } else if (lower.contains('general') || lower.contains('family')) {
      return Icons.family_restroom;
    } else {
      return Icons.medical_services;
    }
  }

  // Get department gradient colors
  static List<Color> getDepartmentGradient(int index) {
    final gradients = [
      [const Color(0xFF667EEA), const Color(0xFF764BA2)], // Purple
      [const Color(0xFF11998E), const Color(0xFF38EF7D)], // Green
      [const Color(0xFFFF6B6B), const Color(0xFFFFE66D)], // Red-Yellow
      [const Color(0xFF4ECDC4), const Color(0xFF44A08D)], // Teal
      [const Color(0xFFF093FB), const Color(0xFFF5576C)], // Pink
      [const Color(0xFF4FACFE), const Color(0xFF00F2FE)], // Blue
      [const Color(0xFFFA709A), const Color(0xFFFEE140)], // Pink-Yellow
      [const Color(0xFF30CFD0), const Color(0xFF330867)], // Cyan-Purple
      [const Color(0xFFA8EDEA), const Color(0xFFFED6E3)], // Light Blue-Pink
      [const Color(0xFFFF9A9E), const Color(0xFFFAD0C4)], // Light Red
    ];

    return gradients[index % gradients.length];
  }

  // Format duration for display
  static String formatDuration(int minutes) {
    if (minutes < 60) {
      return '$minutes min';
    } else {
      final hours = minutes ~/ 60;
      final mins = minutes % 60;
      if (mins == 0) {
        return '$hours hour${hours > 1 ? 's' : ''}';
      } else {
        return '$hours hour${hours > 1 ? 's' : ''} $mins min';
      }
    }
  }

  // Get urgency level color
  static Color getUrgencyColor(String urgency) {
    switch (urgency.toUpperCase()) {
      case 'HIGH':
        return Colors.red;
      case 'MEDIUM':
        return Colors.orange;
      case 'LOW':
        return Colors.green;
      default:
        return Colors.grey;
    }
  }

  // Calculate age from date of birth
  static int calculateAge(DateTime birthDate) {
    final today = DateTime.now();
    int age = today.year - birthDate.year;

    if (today.month < birthDate.month ||
        (today.month == birthDate.month && today.day < birthDate.day)) {
      age--;
    }

    return age;
  }

  // Get time until appointment
  static String getTimeUntilAppointment(DateTime date, TimeOfDay time) {
    final appointmentDateTime = DateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    );

    final now = DateTime.now();
    final difference = appointmentDateTime.difference(now);

    if (difference.isNegative) {
      return 'Past appointment';
    } else if (difference.inDays > 0) {
      return 'In ${difference.inDays} day${difference.inDays > 1 ? 's' : ''}';
    } else if (difference.inHours > 0) {
      return 'In ${difference.inHours} hour${difference.inHours > 1 ? 's' : ''}';
    } else if (difference.inMinutes > 0) {
      return 'In ${difference.inMinutes} minute${difference.inMinutes > 1 ? 's' : ''}';
    } else {
      return 'Starting soon';
    }
  }

  // Check if date is today
  static bool isToday(DateTime date) {
    final now = DateTime.now();
    return date.year == now.year &&
        date.month == now.month &&
        date.day == now.day;
  }

  // Check if date is tomorrow
  static bool isTomorrow(DateTime date) {
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    return date.year == tomorrow.year &&
        date.month == tomorrow.month &&
        date.day == tomorrow.day;
  }

  // Get relative date string
  static String getRelativeDateString(DateTime date) {
    if (isToday(date)) {
      return 'Today';
    } else if (isTomorrow(date)) {
      return 'Tomorrow';
    } else {
      return DateFormat('EEEE, MMM d').format(date);
    }
  }
}