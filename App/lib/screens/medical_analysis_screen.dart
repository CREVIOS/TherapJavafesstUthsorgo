import 'dart:io';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:image_picker/image_picker.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../services/api_service.dart';
import 'booking_screen.dart';

class ChatMessage {
  final String id;
  final String content;
  final bool isUser;
  final File? image;
  final bool isStreaming;
  final DateTime timestamp;

  ChatMessage({
    required this.id,
    required this.content,
    required this.isUser,
    this.image,
    this.isStreaming = false,
    DateTime? timestamp,
  }) : timestamp = timestamp ?? DateTime.now();

  ChatMessage copyWith({
    String? content,
    bool? isStreaming,
  }) {
    return ChatMessage(
      id: id,
      content: content ?? this.content,
      isUser: isUser,
      image: image,
      isStreaming: isStreaming ?? this.isStreaming,
      timestamp: timestamp,
    );
  }
}

class MedicalAnalysisScreen extends StatefulWidget {
  const MedicalAnalysisScreen({super.key});

  @override
  State<MedicalAnalysisScreen> createState() => _MedicalAnalysisScreenState();
}

class _MedicalAnalysisScreenState extends State<MedicalAnalysisScreen>
    with TickerProviderStateMixin {
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final ImagePicker _picker = ImagePicker();
  final FocusNode _textFocusNode = FocusNode();

  List<ChatMessage> _messages = [];
  File? _selectedImage;
  bool _isAnalyzing = false;
  String? _streamingMessageId;

  @override
  void dispose() {
    _textController.dispose();
    _scrollController.dispose();
    _textFocusNode.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _pickImage(ImageSource source) async {
    try {
      final XFile? image = await _picker.pickImage(
        source: source,
        maxWidth: 1024,
        maxHeight: 1024,
        imageQuality: 85,
      );
      if (image != null) {
        setState(() {
          _selectedImage = File(image.path);
        });
      }
    } catch (e) {
      _showErrorSnackbar('Failed to pick image: ${e.toString()}');
    }
  }

  Future<void> _sendMessage() async {
    final text = _textController.text.trim();
    if (text.isEmpty && _selectedImage == null) return;

    // Create user message
    final userMessage = ChatMessage(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      content: text,
      isUser: true,
      image: _selectedImage,
    );

    setState(() {
      _messages.add(userMessage);
      _textController.clear();
      _selectedImage = null;
      _isAnalyzing = true;
    });

    _scrollToBottom();

    // Create assistant message placeholder
    final assistantMessageId = 'assistant_${DateTime.now().millisecondsSinceEpoch}';
    final assistantMessage = ChatMessage(
      id: assistantMessageId,
      content: '',
      isUser: false,
      isStreaming: true,
    );

    setState(() {
      _messages.add(assistantMessage);
      _streamingMessageId = assistantMessageId;
    });

    _scrollToBottom();

    try {
      final api = Provider.of<ApiService>(context, listen: false);
      String fullResponse;

      if (userMessage.image != null) {
        final bytes = await userMessage.image!.readAsBytes();
        fullResponse = await api.analyzeMedicalImageBytes(bytes, context: text);
      } else {
        fullResponse = await api.analyzeTextMultimodal(text);
      }

      // Stream the response
      await for (final partial in api.fakeStreamFromText(fullResponse)) {
        if (!mounted) return;
        setState(() {
          final index = _messages.indexWhere((m) => m.id == assistantMessageId);
          if (index != -1) {
            _messages[index] = _messages[index].copyWith(content: partial);
          }
        });
        _scrollToBottom();
      }

      // Finalize the message
      if (mounted) {
        setState(() {
          final index = _messages.indexWhere((m) => m.id == assistantMessageId);
          if (index != -1) {
            _messages[index] = _messages[index].copyWith(
              content: fullResponse,
              isStreaming: false,
            );
          }
          _streamingMessageId = null;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          final index = _messages.indexWhere((m) => m.id == assistantMessageId);
          if (index != -1) {
            _messages[index] = _messages[index].copyWith(
              content: 'Error: ${e.toString()}',
              isStreaming: false,
            );
          }
          _streamingMessageId = null;
        });
        _showErrorSnackbar('Analysis failed: ${e.toString()}');
      }
    } finally {
      if (mounted) {
        setState(() {
          _isAnalyzing = false;
        });
      }
    }
  }

  Future<void> _identifyMedicine() async {
    if (_selectedImage == null) {
      _showErrorSnackbar('Please attach a medicine image first');
      return;
    }

    final text = _textController.text.trim();

    // Create user message
    final userMessage = ChatMessage(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      content: text.isEmpty ? 'Identify this medicine' : text,
      isUser: true,
      image: _selectedImage,
    );

    setState(() {
      _messages.add(userMessage);
      _textController.clear();
      _selectedImage = null;
      _isAnalyzing = true;
    });

    _scrollToBottom();

    // Create assistant message placeholder
    final assistantMessageId = 'assistant_${DateTime.now().millisecondsSinceEpoch}';
    final assistantMessage = ChatMessage(
      id: assistantMessageId,
      content: '',
      isUser: false,
      isStreaming: true,
    );

    setState(() {
      _messages.add(assistantMessage);
      _streamingMessageId = assistantMessageId;
    });

    _scrollToBottom();

    try {
      final api = Provider.of<ApiService>(context, listen: false);
      String fullResponse;

      final bytes = await userMessage.image!.readAsBytes();
      fullResponse = await api.identifyMedicineBytes(bytes);

      // Stream the response
      await for (final partial in api.fakeStreamFromText(fullResponse)) {
        if (!mounted) return;
        setState(() {
          final index = _messages.indexWhere((m) => m.id == assistantMessageId);
          if (index != -1) {
            _messages[index] = _messages[index].copyWith(content: partial);
          }
        });
        _scrollToBottom();
      }

      // Finalize the message
      if (mounted) {
        setState(() {
          final index = _messages.indexWhere((m) => m.id == assistantMessageId);
          if (index != -1) {
            _messages[index] = _messages[index].copyWith(
              content: fullResponse,
              isStreaming: false,
            );
          }
          _streamingMessageId = null;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          final index = _messages.indexWhere((m) => m.id == assistantMessageId);
          if (index != -1) {
            _messages[index] = _messages[index].copyWith(
              content: 'Error: ${e.toString()}',
              isStreaming: false,
            );
          }
          _streamingMessageId = null;
        });
        _showErrorSnackbar('Medicine identification failed: ${e.toString()}');
      }
    } finally {
      if (mounted) {
        setState(() {
          _isAnalyzing = false;
        });
      }
    }
  }

  Future<void> _generateReport() async {
    if (_messages.isEmpty) {
      _showErrorSnackbar('No conversation to report');
      return;
    }

    // Collect all conversation context
    final conversationContext = StringBuffer();
    for (final message in _messages) {
      if (message.isUser) {
        conversationContext.writeln('User: ${message.content}');
        if (message.image != null) {
          conversationContext.writeln('(Image attached)');
        }
      } else {
        conversationContext.writeln('Assistant: ${message.content}');
      }
      conversationContext.writeln();
    }

    try {
      final api = Provider.of<ApiService>(context, listen: false);
      final triageResult = await api.triage(conversationContext.toString());

      if (!mounted) return;

      final department = triageResult['department'] as String?;
      final firstAid = triageResult['first_aid'] as String?;

      // Show triage results first
      if (firstAid?.isNotEmpty == true) {
        _showTriageDialog(department ?? 'General Medicine', firstAid!);
      }
    } catch (e) {
      _showErrorSnackbar('Failed to generate report: ${e.toString()}');
    }
  }

  void _showTriageDialog(String department, String firstAid) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.blue.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.local_hospital, color: Colors.blue),
            ),
            const SizedBox(width: 12),
            const Text('Triage Assessment'),
          ],
        ),
        content: ConstrainedBox(
          constraints: const BoxConstraints(maxHeight: 400, minWidth: 280),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Recommended Department:',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  department,
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: Colors.blue,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'First Aid Suggestions:',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  firstAid,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Got it'),
          ),
          ElevatedButton.icon(
            onPressed: () {
              Navigator.pop(context);
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => BookingScreen(
                    prefillDepartment: department,
                    triageFirstAid: firstAid,
                  ),
                ),
              );
            },
            icon: const Icon(Icons.calendar_today_rounded, size: 18),
            label: const Text('Book'),
          ),
        ],
      ),
    );
  }

  void _clearChat() {
    setState(() {
      _messages.clear();
      _selectedImage = null;
      _isAnalyzing = false;
      _streamingMessageId = null;
    });
    Provider.of<ApiService>(context, listen: false).clearError();
  }

  void _showErrorSnackbar(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.2),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.error_outline_rounded, color: Colors.white, size: 18),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ],
        ),
        backgroundColor: const Color(0xFFEF4444),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        margin: const EdgeInsets.all(20),
        elevation: 8,
      ),
    );
  }

  void _showImagePicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (context) => Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFE5E7EB),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(height: 24),
                const Text(
                  'Add Medical Image',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF111827),
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Attach X-rays, lab results, or symptom photos',
                  style: TextStyle(
                    fontSize: 16,
                    color: Color(0xFF6B7280),
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 32),
                Row(
                  children: [
                    Expanded(
                      child: _buildImageOption(
                        icon: Icons.camera_alt_rounded,
                        label: 'Camera',
                        onTap: () {
                          Navigator.pop(context);
                          _pickImage(ImageSource.camera);
                        },
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: _buildImageOption(
                        icon: Icons.photo_library_rounded,
                        label: 'Gallery',
                        onTap: () {
                          Navigator.pop(context);
                          _pickImage(ImageSource.gallery);
                        },
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildImageOption({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 24),
          decoration: BoxDecoration(
            border: Border.all(color: const Color(0xFFE5E7EB)),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF8B5CF6), Color(0xFF6366F1)],
                  ),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(icon, color: Colors.white, size: 28),
              ),
              const SizedBox(height: 16),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          children: [
            // Header
            Container(
              height: 60,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: const Color(0xFFF9FAFB),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                    ),
                    child: IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(
                        Icons.arrow_back_ios_new_rounded,
                        size: 18,
                        color: Color(0xFF374151),
                      ),
                      padding: EdgeInsets.zero,
                    ),
                  ),
                  const Expanded(
                    child: Text(
                      'Medical Analysis',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF111827),
                      ),
                    ),
                  ),
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: const Color(0xFFF9FAFB),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                    ),
                    child: PopupMenuButton(
                      icon: const Icon(
                        Icons.more_horiz_rounded,
                        size: 20,
                        color: Color(0xFF6B7280),
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                      itemBuilder: (context) => [
                        if (_messages.length >= 2)
                          PopupMenuItem(
                            value: 'report',
                            child: const Row(
                              children: [
                                Icon(Icons.summarize_rounded, size: 20, color: Color(0xFF6366F1)),
                                SizedBox(width: 12),
                                Text('Generate Report'),
                              ],
                            ),
                          ),
                        PopupMenuItem(
                          value: 'clear',
                          child: const Row(
                            children: [
                              Icon(Icons.refresh_rounded, size: 20, color: Color(0xFF6B7280)),
                              SizedBox(width: 12),
                              Text('Clear Chat'),
                            ],
                          ),
                        ),
                      ],
                      onSelected: (value) {
                        if (value == 'clear') _clearChat();
                        if (value == 'report') _generateReport();
                      },
                    ),
                  ),
                ],
              ),
            ),

            // Chat Content
            Expanded(
              child: _messages.isEmpty
                  ? _buildEmptyState()
                  : ListView.builder(
                controller: _scrollController,
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                itemCount: _messages.length,
                itemBuilder: (context, index) {
                  final message = _messages[index];
                  return _buildMessageBubble(message, index);
                },
              ),
            ),

            // Input Area
            Container(
              padding: const EdgeInsets.all(20),
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(
                  top: BorderSide(color: Color(0xFFF3F4F6)),
                ),
              ),
              child: Column(
                children: [
                  // Image preview
                  if (_selectedImage != null) ...[
                    Container(
                      margin: const EdgeInsets.only(bottom: 16),
                      child: Stack(
                        children: [
                          Container(
                            height: 80,
                            width: 80,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(16),
                              image: DecorationImage(
                                image: FileImage(_selectedImage!),
                                fit: BoxFit.cover,
                              ),
                            ),
                          ),
                          Positioned(
                            top: -6,
                            right: -6,
                            child: GestureDetector(
                              onTap: () => setState(() => _selectedImage = null),
                              child: Container(
                                width: 24,
                                height: 24,
                                decoration: const BoxDecoration(
                                  color: Color(0xFFEF4444),
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.close_rounded,
                                  color: Colors.white,
                                  size: 14,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: _isAnalyzing ? null : _identifyMedicine,
                        icon: const Icon(Icons.medication_outlined),
                        label: const Text('Identify Medicine'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF10B981),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                  ],

                  // Input row
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                      color: const Color(0xFFF9FAFB),
                    ),
                    child: Row(
                      children: [
                        // Attachment button
                        Container(
                          width: 40,
                          height: 40,
                          decoration: const BoxDecoration(
                            shape: BoxShape.circle,
                          ),
                          child: IconButton(
                            onPressed: _isAnalyzing ? null : _showImagePicker,
                            icon: Icon(
                              Icons.add_rounded,
                              color: _isAnalyzing
                                  ? const Color(0xFFD1D5DB)
                                  : const Color(0xFF6B7280),
                              size: 20,
                            ),
                            padding: EdgeInsets.zero,
                          ),
                        ),

                        // Text input
                        Expanded(
                          child: TextField(
                            controller: _textController,
                            focusNode: _textFocusNode,
                            enabled: !_isAnalyzing,
                            maxLines: 4,
                            minLines: 1,
                            decoration: const InputDecoration(
                              hintText: 'Ask me anything...',
                              hintStyle: TextStyle(
                                color: Color(0xFF9CA3AF),
                                fontSize: 16,
                                fontWeight: FontWeight.w400,
                              ),
                              border: InputBorder.none,
                              contentPadding: EdgeInsets.symmetric(
                                vertical: 10,
                                horizontal: 8,
                              ),
                            ),
                            style: const TextStyle(
                              fontSize: 16,
                              color: Color(0xFF111827),
                            ),
                            onSubmitted: (_) => _sendMessage(),
                          ),
                        ),

                        // Send button
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: _isAnalyzing ||
                                (_textController.text.trim().isEmpty && _selectedImage == null)
                                ? const Color(0xFFE5E7EB)
                                : const Color(0xFF111827),
                            shape: BoxShape.circle,
                          ),
                          child: Material(
                            color: Colors.transparent,
                            child: InkWell(
                              onTap: _isAnalyzing ? null : _sendMessage,
                              borderRadius: BorderRadius.circular(20),
                              child: Container(
                                width: 40,
                                height: 40,
                                child: _isAnalyzing
                                    ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Color(0xFF6B7280),
                                  ),
                                )
                                    : Icon(
                                  Icons.arrow_upward_rounded,
                                  color: _isAnalyzing ||
                                      (_textController.text.trim().isEmpty && _selectedImage == null)
                                      ? const Color(0xFF9CA3AF)
                                      : Colors.white,
                                  size: 20,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(40),
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // AI Orb
              Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Color(0xFF8B5CF6),
                      Color(0xFF6366F1),
                    ],
                    stops: [0.0, 1.0],
                  ),
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF8B5CF6).withOpacity(0.3),
                      offset: const Offset(0, 8),
                      blurRadius: 24,
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.health_and_safety_rounded,
                  color: Colors.white,
                  size: 48,
                ),
              ).animate()
                  .scale(delay: 200.ms, duration: 800.ms, curve: Curves.elasticOut),

              const SizedBox(height: 40),

              // Welcome Text
              const Text(
                'Hi there, how can I help you today?',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF111827),
                  height: 1.3,
                ),
                textAlign: TextAlign.center,
              ).animate().fadeIn(delay: 400.ms),

              const SizedBox(height: 32),

              // Action Buttons
              LayoutBuilder(
                builder: (context, constraints) {
                  final isNarrow = constraints.maxWidth < 340;
                  return Wrap(
                    alignment: WrapAlignment.center,
                    spacing: 16,
                    runSpacing: 16,
                    children: [
                      if (isNarrow) ...[
                        _buildActionButton(
                          icon: Icons.chat_bubble_outline_rounded,
                          label: 'Ask',
                          color: const Color(0xFF8B5CF6),
                          onTap: () => _textFocusNode.requestFocus(),
                        ),
                        _buildActionButton(
                          icon: Icons.add_photo_alternate_outlined,
                          label: 'Image',
                          color: const Color(0xFF10B981),
                          onTap: () => _showImagePicker(),
                        ),
                      ] else ...[
                        _buildActionButton(
                          icon: Icons.chat_bubble_outline_rounded,
                          label: 'Ask Anything',
                          color: const Color(0xFF8B5CF6),
                          onTap: () => _textFocusNode.requestFocus(),
                        ),
                        _buildActionButton(
                          icon: Icons.add_photo_alternate_outlined,
                          label: 'Analyze Image',
                          color: const Color(0xFF10B981),
                          onTap: () => _showImagePicker(),
                        ),
                      ],
                    ],
                  ).animate().fadeIn(delay: 600.ms, duration: 400.ms);
                },
              ),

              const SizedBox(height: 40),

              // Disclaimer
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0F9FF),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFE0F2FE)),
                ),
                child: const Row(
                  children: [
                    Icon(
                      Icons.info_outline_rounded,
                      color: Color(0xFF0369A1),
                      size: 20,
                    ),
                    SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'This AI provides general information. Always consult healthcare professionals for medical advice.',
                        style: TextStyle(
                          fontSize: 14,
                          color: Color(0xFF0369A1),
                          fontWeight: FontWeight.w500,
                          height: 1.4,
                        ),
                      ),
                    ),
                  ],
                ),
              ).animate().fadeIn(delay: 800.ms),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildActionButton({
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          decoration: BoxDecoration(
            color: color.withOpacity(0.1),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: color.withOpacity(0.2)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, color: color, size: 18),
              const SizedBox(width: 8),
              Text(
                label,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: color,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMessageBubble(ChatMessage message, int index) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Row(
        mainAxisAlignment: message.isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (!message.isUser) ...[
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF8B5CF6), Color(0xFF6366F1)],
                ),
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF8B5CF6).withOpacity(0.3),
                    offset: const Offset(0, 2),
                    blurRadius: 8,
                  ),
                ],
              ),
              child: const Icon(
                Icons.auto_awesome_rounded,
                color: Colors.white,
                size: 16,
              ),
            ),
            const SizedBox(width: 12),
          ],
          Flexible(
            child: Container(
              constraints: BoxConstraints(
                maxWidth: MediaQuery.of(context).size.width * 0.75,
              ),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: message.isUser ? const Color(0xFF111827) : const Color(0xFFF9FAFB),
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(20),
                  topRight: const Radius.circular(20),
                  bottomLeft: Radius.circular(message.isUser ? 20 : 4),
                  bottomRight: Radius.circular(message.isUser ? 4 : 20),
                ),
                border: message.isUser ? null : Border.all(color: const Color(0xFFE5E7EB)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (message.image != null) ...[
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.file(
                        message.image!,
                        height: 200,
                        width: double.infinity,
                        fit: BoxFit.cover,
                      ),
                    ),
                    if (message.content.isNotEmpty) const SizedBox(height: 12),
                  ],
                  if (message.content.isNotEmpty)
                    Text(
                      message.content,
                      style: TextStyle(
                        color: message.isUser ? Colors.white : const Color(0xFF374151),
                        fontSize: 16,
                        fontWeight: FontWeight.w400,
                        height: 1.5,
                      ),
                    ),
                  if (message.isStreaming) ...[
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: message.isUser ? Colors.white : const Color(0xFF8B5CF6),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'Generating...',
                          style: TextStyle(
                            color: message.isUser ? Colors.white.withOpacity(0.7) : const Color(0xFF6B7280),
                            fontSize: 14,
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (message.isUser) ...[
            const SizedBox(width: 12),
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: const Color(0xFFE5E7EB),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.person_rounded,
                color: Color(0xFF6B7280),
                size: 16,
              ),
            ),
          ],
        ],
      ),
    ).animate()
        .fadeIn(duration: 400.ms, delay: (100 * index).ms)
        .slideY(begin: 0.3, curve: Curves.easeOut);
  }
}