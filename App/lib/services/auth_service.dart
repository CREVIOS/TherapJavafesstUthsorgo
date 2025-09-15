import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

enum AppRole { patient, provider, admin }

class AuthService extends ChangeNotifier {
  final SupabaseClient _supabase = Supabase.instance.client;

  Session? _session;
  AppRole? _role;
  bool _loading = true;

  // Notification preferences cached from DB
  bool _pushNotificationsEnabled = true;
  bool _emailNotificationsEnabled = true;

  Session? get session => _session;
  AppRole? get role => _role;
  bool get isLoading => _loading;
  bool get isSignedIn => _session != null;
  bool get pushNotificationsEnabled => _pushNotificationsEnabled;
  bool get emailNotificationsEnabled => _emailNotificationsEnabled;

  AuthService() {
    _restore();
    _supabase.auth.onAuthStateChange.listen((event) async {
      _session = event.session;
      await _loadRole();
      await _postAuthSetup();
      notifyListeners();
    });
  }

  Future<void> _restore() async {
    _session = _supabase.auth.currentSession;
    await _loadRole();
    await _postAuthSetup();
    _loading = false;
    notifyListeners();
  }

  Future<void> _loadRole() async {
    try {
      _role = null;
      final uid = _supabase.auth.currentUser?.id;
      if (uid == null) return;
      final res = await _supabase
          .from('users')
          .select('role, push_notifications_enabled, email_notifications_enabled')
          .eq('id', uid)
          .maybeSingle();
      final roleStr = res?['role'] as String?;
      switch (roleStr) {
        case 'PROVIDER':
          _role = AppRole.provider;
          break;
        case 'ADMIN':
          _role = AppRole.admin;
          break;
        case 'PATIENT':
        default:
          _role = AppRole.patient;
      }
      _pushNotificationsEnabled = (res?['push_notifications_enabled'] as bool?) ?? true;
      _emailNotificationsEnabled = (res?['email_notifications_enabled'] as bool?) ?? true;
    } catch (_) {
      _role = AppRole.patient;
    }
  }

  Future<void> _postAuthSetup() async {
    final uid = _supabase.auth.currentUser?.id;
    if (uid == null) return;

    try {
      // Request permission (Android 13+ and iOS). No-op if already granted.
      await FirebaseMessaging.instance.requestPermission();

      // Fetch FCM token
      final token = await FirebaseMessaging.instance.getToken();
      if (token != null && token.isNotEmpty) {
        // Persist token in DB
        await _supabase.from('users').update({'fcm_token': token}).eq('id', uid);
      }

      // Listen for token refreshes
      FirebaseMessaging.instance.onTokenRefresh.listen((newToken) async {
        final currentUid = _supabase.auth.currentUser?.id;
        if (currentUid != null && newToken.isNotEmpty) {
          await _supabase.from('users').update({'fcm_token': newToken}).eq('id', currentUid);
        }
      });
    } catch (_) {
      // Swallow errors to avoid blocking sign-in
    }
  }

  Future<void> setPushNotificationsEnabled(bool enabled) async {
    final uid = _supabase.auth.currentUser?.id;
    if (uid == null) return;
    _pushNotificationsEnabled = enabled;
    notifyListeners();
    await _supabase.from('users').update({'push_notifications_enabled': enabled}).eq('id', uid);
  }

  Future<void> setEmailNotificationsEnabled(bool enabled) async {
    final uid = _supabase.auth.currentUser?.id;
    if (uid == null) return;
    _emailNotificationsEnabled = enabled;
    notifyListeners();
    await _supabase.from('users').update({'email_notifications_enabled': enabled}).eq('id', uid);
  }

  Future<void> signInWithEmail(String email, String password) async {
    _loading = true;
    notifyListeners();
    try {
      await _supabase.auth.signInWithPassword(email: email, password: password);
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  Future<void> signOut() async {
    final uid = _supabase.auth.currentUser?.id;
    if (uid != null) {
      try {
        await _supabase.from('users').update({'fcm_token': null}).eq('id', uid);
      } catch (_) {}
    }
    await _supabase.auth.signOut();
  }
} 