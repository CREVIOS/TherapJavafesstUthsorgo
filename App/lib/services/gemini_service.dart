// Dart/Flutter
import 'dart:async';
import 'dart:typed_data' show Uint8List;
import 'package:flutter/foundation.dart' show ChangeNotifier, kIsWeb;
import 'package:google_generative_ai/google_generative_ai.dart';

/// Production-ready Gemini service (2025).
/// - Single multimodal model (text+image): gemini-2.5-*
/// - Works on mobile/desktop/web (pass image bytes on web)
/// - Streaming support
/// - Token counting
/// - Safety handling
///
/// IMPORTANT: Don't hardcode your API key in the client app for production.
/// Pass it with --dart-define=GEMINI_API_KEY=xxx or proxy via a backend.
class GeminiService extends ChangeNotifier {
  // Prefer environment injection for dev; use a backend proxy for prod.
  static const String _apiKey = 'AIzaSyBZeW0DE63qpxiIqW_M9Pvxu2YTEDGDrEs';

  // Pick one:
  static const String _defaultModel = 'gemini-2.5-pro';
  // Alternatives:
  // static const String _defaultModel = 'gemini-2.5-flash';
  // static const String _defaultModel = 'gemini-2.5-flash-lite';

  late final GenerativeModel _model;

  bool _isLoading = false;
  String _lastResponse = '';
  String? _error;

  bool get isLoading => _isLoading;
  String get lastResponse => _lastResponse;
  String? get error => _error;

  GeminiService() {
    _initializeModel();
  }

  void _initializeModel() {
    assert(
    _apiKey.isNotEmpty,
    'GEMINI_API_KEY is empty. Provide it via --dart-define or use a secure backend.',
    );

    _model = GenerativeModel(
      model: _defaultModel,
      apiKey: _apiKey,
      generationConfig:  GenerationConfig(
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      ),
      safetySettings:  [
        SafetySetting(HarmCategory.harassment, HarmBlockThreshold.medium),
        SafetySetting(HarmCategory.hateSpeech, HarmBlockThreshold.medium),
        SafetySetting(HarmCategory.sexuallyExplicit, HarmBlockThreshold.medium),
        SafetySetting(HarmCategory.dangerousContent, HarmBlockThreshold.medium),
      ],
    );
  }

  // --------------------------
  // Utility: internal helpers
  // --------------------------
  void _setLoading(bool v) {
    _isLoading = v;
    notifyListeners();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }

  String _medicalTextPrompt(String query) => '''
You are a medical AI assistant. Analyze the query and provide helpful, general information.

IMPORTANT:
- This is educational, not medical advice.
- Encourage consulting a licensed clinician for diagnosis/treatment.
- Avoid definitive diagnoses, medications, or dosing.

Query: $query

Please provide:
1) Possible symptom/condition considerations (general, non-diagnostic)
2) General self-care or monitoring tips
3) Red-flag signs that warrant urgent care
4) Clear disclaimer to see a healthcare professional
''';

  String _medicalVisionPrompt(String extraContext) => '''
You are reviewing a medical-related image for educational purposes only.

IMPORTANT:
- Do NOT provide a diagnosis.
- Describe observable features in neutral terms.
- Suggest seeking clinician evaluation for interpretation.

Context: $extraContext

Provide:
1) Objective description of what can be observed
2) General possibilities (non-diagnostic)
3) When to seek professional evaluation
4) Disclaimer about limitations of AI analysis
''';

  String _pillIdPrompt() => '''
You are a pharmaceutical assistant viewing a medication image for educational purposes only.

IMPORTANT:
- Describe the appearance (color, shape, imprint).
- If uncertain, say you cannot identify it.
- Do not recommend dosing or medical advice.
- Suggest consulting a pharmacist or clinician.

Provide:
1) Appearance description
2) Possible IDs from visual features (if any)
3) General info only (if identifiable)
4) Safety warnings + consult recommendation
5) Clear disclaimer
''';

  // --------------------------
  // Public API: Text analysis
  // --------------------------
  Future<String> analyzeMedicalQuery(String query) async {
    _setLoading(true);
    _error = null;
    try {
      final prompt = _medicalTextPrompt(query);

      // Token counting (optional but useful for limits/cost awareness)
      try {
        final ct = await _model.countTokens([Content.text(prompt)]);
        // You could log ct.totalTokens for analytics
        // debugPrint('Input tokens: ${ct.totalTokens}');
      } catch (_) {
        // CountTokens not critical; ignore errors in production if desired.
      }

      final res = await _model.generateContent([Content.text(prompt)]);

      // Handle safety blocks / empty candidates
      final block = res.promptFeedback?.blockReason;
      if (block != null) {
        throw Exception('Prompt blocked by safety filter: $block');
      }

      final text = res.text;
      if (text == null || text.trim().isEmpty) {
        throw Exception('Empty response (possibly filtered).');
      }

      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error analyzing query: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  /// Streamed version for better UX (yields incremental text).
  Stream<String> streamMedicalAnalysis(String query) async* {
    final prompt = _medicalTextPrompt(query);
    try {
      final stream = _model.generateContentStream([Content.text(prompt)]);
      await for (final event in stream) {
        final chunk = event.text;
        if (chunk != null && chunk.isNotEmpty) {
          yield chunk;
        }
      }
    } catch (e) {
      yield 'Error: $e';
    }
  }

  // --------------------------
  // Public API: Image analysis
  // --------------------------
  /// Analyze a medical image (mobile/desktop): pass raw image bytes.
  Future<String> analyzeMedicalImageBytes(Uint8List imageBytes, {String context = ''}) async {
    _setLoading(true);
    _error = null;

    try {
      final prompt = _medicalVisionPrompt(context);
      final content = [
        Content.multi([
          TextPart(prompt),
          // Adjust mime if needed, e.g. 'image/png'
          DataPart('image/jpeg', imageBytes),
        ])
      ];

      final res = await _model.generateContent(content);

      final block = res.promptFeedback?.blockReason;
      if (block != null) {
        throw Exception('Prompt blocked by safety filter: $block');
      }

      final text = res.text;
      if (text == null || text.trim().isEmpty) {
        throw Exception('No response generated (possibly filtered).');
      }

      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error analyzing image: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  /// Identify medicine from an image (best-effort; never definitive).
  Future<String> identifyMedicineBytes(Uint8List imageBytes) async {
    _setLoading(true);
    _error = null;

    try {
      final content = [
        Content.multi([
          TextPart(_pillIdPrompt()),
          DataPart('image/jpeg', imageBytes),
        ])
      ];

      final res = await _model.generateContent(content);

      final block = res.promptFeedback?.blockReason;
      if (block != null) {
        throw Exception('Prompt blocked by safety filter: $block');
      }

      final text = res.text;
      if (text == null || text.trim().isEmpty) {
        throw Exception('No response generated (possibly filtered).');
      }

      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error identifying medicine: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

// --------------------------
// Legacy convenience wrappers
// --------------------------
// If you already use dart:io File in mobile/desktop code, convert to bytes:
// Do not use File on web. Use image pickers that give Uint8List instead.
// Example wrapper (keep outside web builds):
// Future<String> analyzeMedicalImageFile(File imageFile, String context) async {
//   final bytes = await imageFile.readAsBytes();
//   return analyzeMedicalImageBytes(bytes, context: context);
// }
}
