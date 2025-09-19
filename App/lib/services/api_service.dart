import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

class ApiService extends ChangeNotifier {
  static const String _baseUrl = 'https://uthsorgo-ai.onrender.com';

  bool _isLoading = false;
  String? _error;
  String _lastResponse = '';

  bool get isLoading => _isLoading;
  String? get error => _error;
  String get lastResponse => _lastResponse;

  void _setLoading(bool value) {
    _isLoading = value;
    notifyListeners();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }

  Uri _uri(String path, [Map<String, dynamic>? query]) {
    return Uri.parse('$_baseUrl$path').replace(queryParameters: query?.map((k, v) => MapEntry(k, v?.toString())));
  }

  String _formatLinks(List<dynamic>? links) {
    if (links == null || links.isEmpty) return '';
    final b = StringBuffer();
    b.writeln('\nSources:');
    for (final item in links) {
      final title = item['title'] ?? '';
      final url = item['url'] ?? '';
      if (title is String && title.isNotEmpty) {
        b.writeln('• $title — $url');
      } else {
        b.writeln('• $url');
      }
    }
    return b.toString().trim();
    }

  Future<String> analyzeMedicalQuery(String query) async {
    _setLoading(true);
    _error = null;
    try {
      final url = _uri('/query');
      final body = {
        'query': query,
        'query_type': 'general_medical',
        'include_web_search': true,
        'max_results': 10,
      };
      final res = await http
          .post(url, headers: {'Content-Type': 'application/json'}, body: jsonEncode(body))
          .timeout(const Duration(seconds: 60));

      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final drugs = (data['drugs'] as List?)?.cast<dynamic>() ?? const [];
      final links = (data['links'] as List?)?.cast<dynamic>() ?? const [];

      final b = StringBuffer();
      if (drugs.isNotEmpty) {
        b.writeln('Potentially relevant medications (informational):');
        for (final d in drugs) {
          if (d is Map<String, dynamic>) {
            final name = d['name'] ?? '';
            final desc = d['description'] ?? '';
            if (name is String && name.isNotEmpty) {
              b.writeln('\n— $name');
            }
            if (desc is String && desc.isNotEmpty) {
              b.writeln(desc.toString().trim());
            }
          }
        }
      } else {
        b.writeln('No specific medications found. Try refining your query or provide more details.');
      }

      final linksText = _formatLinks(links);
      if (linksText.isNotEmpty) {
        b.writeln('\n$linksText');
      }

      b.writeln('\nNote: This is general information only. Consult a healthcare professional.');

      final text = b.toString().trim();
      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error analyzing query: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  Future<String> analyzeTextMultimodal(String text) async {
    _setLoading(true);
    _error = null;
    try {
      final url = _uri('/multimodal/analyze');
      final res = await http
          .post(url, headers: {'Content-Type': 'application/json'}, body: jsonEncode({'text': text}))
          .timeout(const Duration(seconds: 60));

      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }

      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final findings = (data['findings'] ?? '').toString();
      final risks = (data['risks'] as List?)?.cast<dynamic>() ?? const [];
      final recs = (data['recommendations'] as List?)?.cast<dynamic>() ?? const [];
      final citations = (data['citations'] as List?)?.cast<dynamic>() ?? const [];

      final b = StringBuffer();
      if (findings.isNotEmpty) b.writeln(findings.trim());
      if (risks.isNotEmpty) {
        b.writeln('\nPotential risks:');
        for (final r in risks) {
          b.writeln('• ${r.toString()}');
        }
      }
      if (recs.isNotEmpty) {
        b.writeln('\nRecommendations:');
        for (final r in recs) {
          b.writeln('• ${r.toString()}');
        }
      }
      final linksText = _formatLinks(citations);
      if (linksText.isNotEmpty) {
        b.writeln('\n$linksText');
      }

      b.writeln('\nNote: This is general information only. Consult a healthcare professional.');

      final textOut = b.toString().trim();
      _lastResponse = textOut;
      return textOut;
    } catch (e) {
      _error = 'Error analyzing query: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  Future<String> analyzeMedicalImageBytes(Uint8List imageBytes, {String context = ''}) async {
    _setLoading(true);
    _error = null;
    try {
      final url = _uri('/multimodal/analyze');
      final request = http.MultipartRequest('POST', url);
      if (context.isNotEmpty) {
        request.fields['text'] = context;
      }
      request.files.add(http.MultipartFile.fromBytes(
        'files',
        imageBytes,
        filename: 'image.jpg',
        contentType: MediaType('image', 'jpeg'),
      ));

      final streamed = await request.send().timeout(const Duration(seconds: 90));
      final res = await http.Response.fromStream(streamed);

      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }

      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final findings = (data['findings'] ?? '').toString();
      final risks = (data['risks'] as List?)?.cast<dynamic>() ?? const [];
      final recs = (data['recommendations'] as List?)?.cast<dynamic>() ?? const [];
      final citations = (data['citations'] as List?)?.cast<dynamic>() ?? const [];

      final b = StringBuffer();
      if (findings.isNotEmpty) {
        b.writeln(findings.trim());
      }
      if (risks.isNotEmpty) {
        b.writeln('\nPotential risks:');
        for (final r in risks) {
          b.writeln('• ${r.toString()}');
        }
      }
      if (recs.isNotEmpty) {
        b.writeln('\nRecommendations:');
        for (final r in recs) {
          b.writeln('• ${r.toString()}');
        }
      }
      final linksText = _formatLinks(citations);
      if (linksText.isNotEmpty) {
        b.writeln('\n$linksText');
      }
      b.writeln('\nNote: Educational analysis only. Seek clinician evaluation for diagnosis/treatment.');

      final text = b.toString().trim();
      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error analyzing image: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  Future<String> identifyMedicineBytes(Uint8List imageBytes) async {
    _setLoading(true);
    _error = null;
    try {
      final url = _uri('/multimodal/medicine/understand');
      final request = http.MultipartRequest('POST', url);
      request.files.add(http.MultipartFile.fromBytes(
        'file',
        imageBytes,
        filename: 'medicine.jpg',
        contentType: MediaType('image', 'jpeg'),
      ));

      final streamed = await request.send().timeout(const Duration(seconds: 90));
      final res = await http.Response.fromStream(streamed);

      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }

      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final name = (data['name'] ?? '').toString();
      final identifiedText = (data['identified_text'] ?? '').toString();
      final purpose = (data['purpose'] ?? '').toString();
      final ingredients = (data['active_ingredients'] as List?)?.cast<dynamic>() ?? const [];
      final safety = (data['safety_notes'] as List?)?.cast<dynamic>() ?? const [];
      final links = (data['links'] as List?)?.cast<dynamic>() ?? const [];

      final b = StringBuffer();
      if (name.isNotEmpty) b.writeln('Name: $name');
      if (identifiedText.isNotEmpty) b.writeln('Identified text: $identifiedText');
      if (purpose.isNotEmpty) b.writeln('Purpose: $purpose');
      if (ingredients.isNotEmpty) {
        b.writeln('\nActive ingredients:');
        for (final ing in ingredients) {
          b.writeln('• ${ing.toString()}');
        }
      }
      if (safety.isNotEmpty) {
        b.writeln('\nSafety notes:');
        for (final s in safety) {
          b.writeln('• ${s.toString()}');
        }
      }
      final linksText = _formatLinks(links);
      if (linksText.isNotEmpty) {
        b.writeln('\n$linksText');
      }
      b.writeln('\nDisclaimer: Informational only. Consult a pharmacist or clinician.');

      final text = b.toString().trim();
      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error identifying medicine: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  Future<Map<String, dynamic>> triage(String symptoms) async {
    _setLoading(true);
    _error = null;
    try {
      final url = _uri('/triage');
      final res = await http
          .post(url, headers: {'Content-Type': 'application/json'}, body: jsonEncode({'symptoms': symptoms}))
          .timeout(const Duration(seconds: 30));
      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      return data;
    } catch (e) {
      _error = 'Error triaging: $e';
      return {'error': _error};
    } finally {
      _setLoading(false);
    }
  }

  Stream<String> fakeStreamFromText(String fullText, {Duration chunkDelay = const Duration(milliseconds: 25)}) async* {
    final buffer = StringBuffer();
    for (int i = 0; i < fullText.length; i++) {
      buffer.write(fullText[i]);
      if (i % 3 == 0) {
        await Future.delayed(chunkDelay);
        yield buffer.toString();
      }
    }
    yield buffer.toString();
  }

  Future<String> getDrugInfo({String name = '', String rxcui = ''}) async {
    _setLoading(true);
    _error = null;
    try {
      final query = <String, String>{};
      if (name.isNotEmpty) query['name'] = name;
      if (rxcui.isNotEmpty) query['rxcui'] = rxcui;
      final url = _uri('/drug/info', query);
      final res = await http.get(url).timeout(const Duration(seconds: 30));
      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final n = (data['name'] ?? '').toString();
      final brands = (data['brand_names'] as List?)?.cast<dynamic>() ?? const [];
      final label = (data['label'] as Map?)?.cast<String, dynamic>() ?? const {};
      final citations = (data['citations'] as List?)?.cast<dynamic>() ?? const [];

      final b = StringBuffer();
      if (n.isNotEmpty) b.writeln(n);
      if (brands.isNotEmpty) {
        b.writeln('Brands: ${brands.join(', ')}');
      }
      if (label.isNotEmpty) {
        void writeSection(String key, String title) {
          final v = (label[key] ?? '').toString();
          if (v.isNotEmpty) {
            b.writeln('\n$title');
            b.writeln(v.trim());
          }
        }
        writeSection('indications', 'Indications');
        writeSection('contraindications', 'Contraindications');
        writeSection('warnings', 'Warnings');
        writeSection('dosage_and_administration', 'Dosage & Administration');
      }
      final linksText = _formatLinks(citations);
      if (linksText.isNotEmpty) b.writeln('\n$linksText');

      final text = b.toString().trim();
      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error fetching drug info: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }

  Future<String> getDrugInteractions({String names = '', String rxcuis = ''}) async {
    _setLoading(true);
    _error = null;
    try {
      final query = <String, String>{};
      if (names.isNotEmpty) query['names'] = names;
      if (rxcuis.isNotEmpty) query['rxcuis'] = rxcuis;
      final url = _uri('/drug/interactions', query);
      final res = await http.get(url).timeout(const Duration(seconds: 30));
      if (res.statusCode != 200) {
        throw Exception('Server responded with ${res.statusCode}: ${res.body}');
      }
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final interactions = (data['interactions'] as List?)?.cast<dynamic>() ?? const [];

      final b = StringBuffer();
      if (interactions.isEmpty) {
        b.writeln('No interactions found.');
      } else {
        b.writeln('Potential interactions:');
        for (final it in interactions) {
          if (it is Map<String, dynamic>) {
            final a = (it['drug_a'] ?? '').toString();
            final bDrug = (it['drug_b'] ?? '').toString();
            final sev = (it['severity'] ?? '').toString();
            final desc = (it['description'] ?? '').toString();
            b.writeln('\n— $a + $bDrug');
            if (sev.isNotEmpty) b.writeln('Severity: $sev');
            if (desc.isNotEmpty) b.writeln(desc);
          }
        }
      }
      final text = b.toString().trim();
      _lastResponse = text;
      return text;
    } catch (e) {
      _error = 'Error fetching interactions: $e';
      return _error!;
    } finally {
      _setLoading(false);
    }
  }
} 