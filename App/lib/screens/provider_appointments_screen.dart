import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

class ProviderAppointmentsScreen extends StatefulWidget {
  const ProviderAppointmentsScreen({super.key});

  @override
  State<ProviderAppointmentsScreen> createState() => _ProviderAppointmentsScreenState();
}

class _ProviderAppointmentsScreenState extends State<ProviderAppointmentsScreen> {
  bool _scanning = false;
  String? _lastCode;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Appointments (Provider)'),
      ),
      body: Column(
        children: [
          Expanded(
            child: Container(
              margin: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.grey.withOpacity(0.2)),
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: MobileScanner(
                  onDetect: (capture) {
                    if (_scanning) return;
                    final barcodes = capture.barcodes;
                    if (barcodes.isNotEmpty) {
                      final code = barcodes.first.rawValue ?? '';
                      setState(() {
                        _scanning = true;
                        _lastCode = code;
                      });
                      _showProfile(code);
                    }
                  },
                ),
              ),
            ),
          ),
          if (_lastCode != null)
            Padding(
              padding: const EdgeInsets.all(16),
              child: Text('Last scanned: $_lastCode'),
            ),
        ],
      ),
    );
  }

  void _showProfile(String code) async {
    await showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Patient Profile'),
        content: Text('Scanned appointment ID: $code\n\nFetch and display patient profile here.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text('Close')),
        ],
      ),
    );
    if (mounted) setState(() => _scanning = false);
  }
} 