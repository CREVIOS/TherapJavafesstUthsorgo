# Uthsorgo Mobile Application

A cross-platform mobile application for the Uthsorgo healthcare management system, built with Flutter. Provides patients and healthcare providers with comprehensive healthcare management tools on-the-go.

## Technology Stack

- **Flutter 3.24** - Google's UI toolkit for cross-platform development
- **Dart 3.5** - Programming language optimized for mobile development
- **Supabase Flutter** - Backend integration and real-time features
- **Firebase Core** - Analytics and crash reporting
- **Agora RTC Engine** - Real-time video communication
- **Provider/Riverpod** - State management
- **GoRouter** - Declarative routing
- **Dio** - HTTP client for API communication

## Features

### Patient Features

**Health Profile Management**
- Personal health information management
- Medical history and allergy tracking
- Medication schedules and reminders
- Health metrics monitoring (blood pressure, glucose, etc.)

**Appointment Management**
- Schedule appointments with healthcare providers
- View upcoming and past appointments
- Receive appointment reminders
- Cancel or reschedule appointments

**Telemedicine**
- Video consultations with healthcare providers
- In-app chat during consultations
- Screen sharing capabilities
- Consultation recording (where permitted)

**AI Health Assistant**
- Symptom checker and health assessment
- Drug identification from photos
- Medical Q&A with AI-powered responses
- Health risk analysis

### Provider Features

**Patient Management**
- Access patient profiles and medical histories
- View assigned patients
- Update patient records
- Prescription management

**Schedule Management**
- View daily and weekly schedules
- Manage availability
- Appointment calendar integration
- Patient consultation workflow

**Consultation Tools**
- Video call interface for telemedicine
- Digital prescription writing
- Voice notes and documentation
- Patient communication tools

### Shared Features

**Authentication & Security**
- Secure login with biometric authentication
- Multi-factor authentication support
- Role-based access control
- Secure data transmission

**Real-time Notifications**
- Push notifications for appointments
- Medication reminders
- Emergency alerts
- System announcements

**Offline Capabilities**
- Cache essential patient data
- Offline medication database
- Sync when connection restored
- Emergency contact access

## Project Structure

```
App/
├── android/                 # Android-specific configuration
├── ios/                    # iOS-specific configuration
├── lib/                    # Main application code
│   ├── main.dart          # Application entry point
│   ├── app.dart           # App configuration
│   ├── core/              # Core utilities and constants
│   │   ├── constants/     # App constants
│   │   ├── errors/        # Error handling
│   │   ├── network/       # Network configuration
│   │   └── utils/         # Utility functions
│   ├── features/          # Feature-based modules
│   │   ├── auth/          # Authentication
│   │   ├── patient/       # Patient management
│   │   ├── provider/      # Provider features
│   │   ├── appointments/  # Appointment system
│   │   ├── consultation/  # Video consultation
│   │   ├── chat/          # Messaging system
│   │   └── ai/            # AI features
│   ├── shared/            # Shared components
│   │   ├── widgets/       # Reusable widgets
│   │   ├── models/        # Data models
│   │   ├── services/      # Business logic services
│   │   └── providers/     # State management
│   └── theme/             # App theming
├── assets/                # Static assets
│   ├── images/
│   ├── icons/
│   └── fonts/
├── test/                  # Test files
├── pubspec.yaml          # Dependencies and configuration
└── README.md             # This file
```

## Installation & Setup

### Prerequisites

- Flutter SDK 3.24 or higher
- Dart SDK 3.5 or higher
- Android Studio / Xcode for device testing
- Backend services running (API, AI service)

### 1. Install Flutter

Follow the official Flutter installation guide for your platform:
- [Windows](https://docs.flutter.dev/get-started/install/windows)
- [macOS](https://docs.flutter.dev/get-started/install/macos)
- [Linux](https://docs.flutter.dev/get-started/install/linux)

### 2. Verify Installation

```bash
flutter doctor
```

Ensure all checkmarks are green for your target platform.

### 3. Clone and Setup

```bash
cd App
flutter pub get
```

### 4. Configuration

#### Environment Configuration

Create environment-specific configuration files:

```dart
// lib/core/config/app_config.dart
class AppConfig {
  static const String apiBaseUrl = 'http://your-api-url.com/api/v1';
  static const String aiServiceUrl = 'http://your-ai-service.com';
  static const String supabaseUrl = 'your-supabase-url';
  static const String supabaseAnonKey = 'your-supabase-anon-key';
  static const String agoraAppId = 'your-agora-app-id';
}
```

#### Firebase Configuration

1. Create Firebase projects for Android and iOS
2. Download configuration files:
   - `android/app/google-services.json`
   - `ios/Runner/GoogleService-Info.plist`

#### Agora Configuration

1. Create Agora account and get App ID
2. Update configuration in `app_config.dart`

### 5. Run the Application

#### Debug Mode

```bash
# Run on connected device
flutter run

# Run on specific device
flutter devices
flutter run -d <device-id>

# Run on iOS simulator
flutter run -d "iOS Simulator"

# Run on Android emulator
flutter run -d "Android Emulator"
```

#### Release Mode

```bash
# Android APK
flutter build apk --release

# iOS (requires Xcode)
flutter build ios --release
```

## Development

### State Management

The app uses Provider pattern for state management:

```dart
// Example provider
class PatientProvider extends ChangeNotifier {
  Patient? _currentPatient;
  List<Appointment> _appointments = [];

  Patient? get currentPatient => _currentPatient;
  List<Appointment> get appointments => _appointments;

  Future<void> loadPatientData(String patientId) async {
    try {
      _currentPatient = await patientService.getPatient(patientId);
      _appointments = await appointmentService.getPatientAppointments(patientId);
      notifyListeners();
    } catch (e) {
      // Handle error
    }
  }
}
```

### API Integration

```dart
// Example API service
class ApiService {
  final Dio _dio = Dio();

  Future<List<Appointment>> getAppointments() async {
    try {
      final response = await _dio.get('/appointments');
      return (response.data as List)
          .map((json) => Appointment.fromJson(json))
          .toList();
    } catch (e) {
      throw ApiException('Failed to load appointments');
    }
  }
}
```

### Navigation

Using GoRouter for declarative navigation:

```dart
final GoRouter router = GoRouter(
  routes: [
    GoRoute(
      path: '/',
      name: 'home',
      builder: (context, state) => const HomeScreen(),
    ),
    GoRoute(
      path: '/patient/:id',
      name: 'patient-detail',
      builder: (context, state) {
        final patientId = state.pathParameters['id']!;
        return PatientDetailScreen(patientId: patientId);
      },
    ),
  ],
);
```

### Video Consultation Implementation

```dart
class VideoConsultationScreen extends StatefulWidget {
  @override
  _VideoConsultationScreenState createState() => _VideoConsultationScreenState();
}

class _VideoConsultationScreenState extends State<VideoConsultationScreen> {
  late RtcEngine _engine;
  bool _localUserJoined = false;
  int? _remoteUid;

  @override
  void initState() {
    super.initState();
    initAgora();
  }

  Future<void> initAgora() async {
    // Create RTC engine
    _engine = createAgoraRtcEngine();
    await _engine.initialize(const RtcEngineContext(
      appId: AppConfig.agoraAppId,
    ));

    // Register event handlers
    _engine.registerEventHandler(
      RtcEngineEventHandler(
        onJoinChannelSuccess: (RtcConnection connection, int elapsed) {
          setState(() {
            _localUserJoined = true;
          });
        },
        onUserJoined: (RtcConnection connection, int uid, int elapsed) {
          setState(() {
            _remoteUid = uid;
          });
        },
      ),
    );

    // Enable video
    await _engine.enableVideo();
    await _engine.startPreview();

    // Join channel
    await _engine.joinChannel(
      token: token,
      channelId: channelId,
      uid: 0,
      options: const ChannelMediaOptions(),
    );
  }
}
```

## Testing

### Unit Tests

```bash
# Run all unit tests
flutter test

# Run specific test file
flutter test test/features/auth/auth_service_test.dart

# Run tests with coverage
flutter test --coverage
```

### Integration Tests

```bash
# Run integration tests
flutter test integration_test/

# Run on specific device
flutter test integration_test/ -d <device-id>
```

### Example Test

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:uthsorgo_app/features/auth/auth_service.dart';

void main() {
  group('AuthService', () {
    late AuthService authService;

    setUp(() {
      authService = AuthService();
    });

    test('should validate email format', () {
      expect(authService.isValidEmail('test@example.com'), true);
      expect(authService.isValidEmail('invalid-email'), false);
    });

    test('should validate password strength', () {
      expect(authService.isStrongPassword('Password123!'), true);
      expect(authService.isStrongPassword('weak'), false);
    });
  });
}
```

## Build and Deployment

### Android

#### Debug APK
```bash
flutter build apk --debug
```

#### Release APK
```bash
flutter build apk --release
```

#### App Bundle (for Play Store)
```bash
flutter build appbundle --release
```

#### Signing Configuration

Create `android/key.properties`:
```properties
storePassword=your-keystore-password
keyPassword=your-key-password
keyAlias=your-key-alias
storeFile=path/to/your/keystore.jks
```

### iOS

#### Debug Build
```bash
flutter build ios --debug
```

#### Release Build
```bash
flutter build ios --release
```

#### App Store Distribution
1. Open `ios/Runner.xcworkspace` in Xcode
2. Configure signing and certificates
3. Archive and upload to App Store Connect

### Firebase App Distribution

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Deploy to App Distribution
firebase appdistribution:distribute build/app/outputs/flutter-apk/app-release.apk \
  --app your-firebase-app-id \
  --groups "testers"
```

## Performance Optimization

### Image Optimization

```dart
// Use cached network images
CachedNetworkImage(
  imageUrl: imageUrl,
  placeholder: (context, url) => CircularProgressIndicator(),
  errorWidget: (context, url, error) => Icon(Icons.error),
  memCacheWidth: 300,
  memCacheHeight: 300,
)
```

### Memory Management

```dart
// Proper disposal of resources
@override
void dispose() {
  _videoController?.dispose();
  _animationController?.dispose();
  super.dispose();
}
```

### Build Size Optimization

```bash
# Analyze app size
flutter build apk --analyze-size

# Split APKs by ABI
flutter build apk --split-per-abi
```

## Security

### Secure Storage

```dart
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorageService {
  static const _storage = FlutterSecureStorage();

  static Future<void> storeToken(String token) async {
    await _storage.write(key: 'auth_token', value: token);
  }

  static Future<String?> getToken() async {
    return await _storage.read(key: 'auth_token');
  }
}
```

### Certificate Pinning

```dart
import 'package:dio_certificate_pinning/dio_certificate_pinning.dart';

final dio = Dio();
dio.interceptors.add(
  CertificatePinningInterceptor(
    allowedSHAFingerprints: ['SHA_FINGERPRINT_HERE'],
  ),
);
```

### Biometric Authentication

```dart
import 'package:local_auth/local_auth.dart';

class BiometricAuthService {
  final LocalAuthentication _localAuth = LocalAuthentication();

  Future<bool> authenticateWithBiometrics() async {
    try {
      final bool isAvailable = await _localAuth.canCheckBiometrics;
      if (!isAvailable) return false;

      final bool didAuthenticate = await _localAuth.authenticate(
        localizedReason: 'Please authenticate to access your account',
        options: const AuthenticationOptions(
          biometricOnly: true,
          stickyAuth: true,
        ),
      );

      return didAuthenticate;
    } catch (e) {
      return false;
    }
  }
}
```

## Accessibility

### Screen Reader Support

```dart
Semantics(
  label: 'Patient appointment on ${appointment.date}',
  child: AppointmentCard(appointment: appointment),
)
```

### Color Contrast

```dart
// Use high contrast colors
const Color primaryColor = Color(0xFF1976D2);
const Color onPrimary = Colors.white;
const Color errorColor = Color(0xFFD32F2F);
```

### Font Scaling

```dart
Text(
  'Patient Name',
  style: TextStyle(
    fontSize: 16 * MediaQuery.textScaleFactorOf(context),
  ),
)
```

## Internationalization

### Setup

```yaml
# pubspec.yaml
dependencies:
  flutter_localizations:
    sdk: flutter
  intl: any
```

### Usage

```dart
// lib/l10n/app_localizations.dart
class AppLocalizations {
  static const supportedLocales = [
    Locale('en', 'US'),
    Locale('bn', 'BD'),
  ];

  static String welcome(BuildContext context) {
    return Localizations.of(context)!.welcome;
  }
}
```

## Troubleshooting

### Common Issues

**Build Errors**
```bash
# Clean build cache
flutter clean
flutter pub get
flutter build
```

**iOS Simulator Issues**
```bash
# Reset iOS simulator
xcrun simctl erase all
```

**Android Gradle Issues**
```bash
# Clear Gradle cache
cd android
./gradlew clean
cd ..
flutter clean
flutter pub get
```

**Package Conflicts**
```bash
# Resolve dependency conflicts
flutter pub deps
flutter pub upgrade
```

### Debug Tools

**Flutter Inspector**
```bash
# Enable Flutter Inspector
flutter run --track-widget-creation
```

**Performance Profiling**
```bash
# Profile performance
flutter run --profile
```

**Network Debugging**
```dart
// Add HTTP logging
import 'package:dio/dio.dart';

final dio = Dio();
dio.interceptors.add(LogInterceptor(
  requestBody: true,
  responseBody: true,
));
```

## CI/CD

### GitHub Actions

```yaml
# .github/workflows/flutter_ci.yml
name: Flutter CI

on:
  push:
    branches: [ main ]
    paths: [ 'App/**' ]
  pull_request:
    paths: [ 'App/**' ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: subosito/flutter-action@v2
        with:
          flutter-version: '3.24.0'
      - run: flutter pub get
        working-directory: App
      - run: flutter test
        working-directory: App
      - run: flutter build apk
        working-directory: App
```

### Firebase App Distribution

```yaml
# Deploy to Firebase App Distribution
- name: Deploy to Firebase App Distribution
  uses: wzieba/Firebase-Distribution-Github-Action@v1
  with:
    appId: ${{ secrets.FIREBASE_APP_ID }}
    token: ${{ secrets.FIREBASE_TOKEN }}
    groups: testers
    file: App/build/app/outputs/flutter-apk/app-release.apk
```

## Contributing

### Code Standards

- Follow Dart style guidelines
- Use meaningful variable and class names
- Add documentation for public APIs
- Write tests for new features

### Git Workflow

1. Create feature branch from `main`
2. Implement feature with tests
3. Update documentation
4. Submit pull request
5. Code review and merge

### Pull Request Template

```markdown
## Description
Brief description of the changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Screenshots
Include screenshots for UI changes
```

## License

This mobile application is part of the Uthsorgo healthcare management system and is licensed under the MIT License.

## Support

For technical support and development questions:

- **Flutter Documentation**: [https://docs.flutter.dev](https://docs.flutter.dev)
- **Dart Documentation**: [https://dart.dev/guides](https://dart.dev/guides)
- **Project Issues**: Create an issue in the repository
- **Development Team**: Contact the mobile development team

---

**Mobile Team - Bringing healthcare to your fingertips**