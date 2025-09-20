import 'dart:math';
import 'package:flutter/material.dart';
import 'package:agora_rtc_engine/agora_rtc_engine.dart';
import 'package:permission_handler/permission_handler.dart';

class VideoCallScreen extends StatefulWidget {
  final String appId;
  final String channelName;
  final String? token; // null for testing with App ID only
  final int? uid; // optional fixed uid

  const VideoCallScreen({
    super.key,
    required this.appId,
    required this.channelName,
    this.token,
    this.uid,
  });

  @override
  State<VideoCallScreen> createState() => _VideoCallScreenState();
}

class _VideoCallScreenState extends State<VideoCallScreen> {
  RtcEngine? _engine;
  bool _isJoined = false;
  int? _remoteUid;
  bool _muted = false;
  bool _cameraOff = false;
  bool _initDone = false;
  String? _initError;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      await _ensurePermissions();

      final engine = createAgoraRtcEngine();
      await engine.initialize(RtcEngineContext(appId: widget.appId));

      engine.registerEventHandler(RtcEngineEventHandler(
        onJoinChannelSuccess: (RtcConnection connection, int elapsed) {
          setState(() => _isJoined = true);
        },
        onUserJoined: (RtcConnection connection, int remoteUid, int elapsed) {
          setState(() => _remoteUid = remoteUid);
        },
        onUserOffline: (RtcConnection connection, int remoteUid, UserOfflineReasonType reason) {
          setState(() => _remoteUid = null);
        },
      ));

      await engine.enableVideo();
      await engine.startPreview();

      await engine.joinChannel(
        token: widget.token ?? "",
        channelId: widget.channelName,
        uid: widget.uid ?? Random().nextInt(1 << 31),
        options: const ChannelMediaOptions(
          clientRoleType: ClientRoleType.clientRoleBroadcaster,
          channelProfile: ChannelProfileType.channelProfileCommunication,
        ),
      );

      setState(() {
        _engine = engine;
        _initDone = true;
      });
    } catch (e) {
      setState(() {
        _initError = e.toString();
        _initDone = true;
      });
    }
  }

  Future<void> _ensurePermissions() async {
    // On web, permission_handler uses browser prompts; on mobile, request permissions.
    try {
      final statuses = await [Permission.camera, Permission.microphone].request();
      if (statuses[Permission.camera] != PermissionStatus.granted ||
          statuses[Permission.microphone] != PermissionStatus.granted) {
        // proceed; web may report differently, but Agora will handle
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    _leave();
    super.dispose();
  }

  Future<void> _leave() async {
    final engine = _engine;
    if (engine == null) return;
    try {
      await engine.leaveChannel();
      await engine.stopPreview();
      await engine.release();
    } catch (_) {}
  }

  void _toggleMute() async {
    final engine = _engine;
    if (engine == null) return;
    setState(() => _muted = !_muted);
    await engine.muteLocalAudioStream(_muted);
  }

  void _toggleCamera() async {
    final engine = _engine;
    if (engine == null) return;
    setState(() => _cameraOff = !_cameraOff);
    await engine.muteLocalVideoStream(_cameraOff);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0F172A),
      appBar: AppBar(
        title: const Text('Video Consultation'),
        backgroundColor: const Color(0xFF0F172A),
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: SafeArea(
        child: _buildBody(),
      ),
    );
  }

  Widget _buildBody() {
    if (!_initDone) {
      return const Center(
        child: CircularProgressIndicator(color: Colors.white),
      );
    }

    if (_initError != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, color: Colors.white70, size: 48),
              const SizedBox(height: 12),
              Text(
                'Unable to initialize video: \n\n"+_initError!+"',
                style: const TextStyle(color: Colors.white70),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text('Back'),
              )
            ],
          ),
        ),
      );
    }

    return Stack(
      children: [
        // Remote video or placeholder
        Positioned.fill(
          child: Container(
            color: const Color(0xFF111827),
            child: _remoteUid != null && _engine != null
                ? AgoraVideoView(
                    controller: VideoViewController.remote(
                      rtcEngine: _engine!,
                      canvas: VideoCanvas(uid: _remoteUid),
                      connection: RtcConnection(channelId: widget.channelName),
                    ),
                  )
                : Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.person_outline, color: Colors.white38, size: 72),
                        const SizedBox(height: 12),
                        Text(
                          _isJoined ? 'Waiting for the other participant…' : 'Joining…',
                          style: const TextStyle(color: Colors.white70, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
          ),
        ),

        // Local preview (pip)
        if (_engine != null)
          Positioned(
            right: 16,
            top: 16,
            child: Container(
              width: 120,
              height: 180,
              decoration: BoxDecoration(
                color: Colors.black,
                borderRadius: BorderRadius.circular(16),
                boxShadow: [
                  BoxShadow(color: Colors.black.withOpacity(0.3), blurRadius: 10, offset: const Offset(0, 6)),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: _cameraOff
                  ? Container(color: Colors.black54, child: const Icon(Icons.videocam_off, color: Colors.white70))
                  : AgoraVideoView(
                      controller: VideoViewController(
                        rtcEngine: _engine!,
                        canvas: const VideoCanvas(uid: 0),
                      ),
                    ),
            ),
          ),

        // Controls
        if (_engine != null)
          Positioned(
            left: 0,
            right: 0,
            bottom: 24,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                _roundButton(
                  icon: _muted ? Icons.mic_off_rounded : Icons.mic_rounded,
                  color: _muted ? Colors.amber : Colors.white,
                  background: Colors.white12,
                  onTap: _toggleMute,
                ),
                const SizedBox(width: 16),
                _roundButton(
                  icon: _cameraOff ? Icons.videocam_off_rounded : Icons.videocam_rounded,
                  color: _cameraOff ? Colors.amber : Colors.white,
                  background: Colors.white12,
                  onTap: _toggleCamera,
                ),
                const SizedBox(width: 16),
                _roundButton(
                  icon: Icons.call_end_rounded,
                  color: Colors.white,
                  background: const Color(0xFFEF4444),
                  onTap: () {
                    Navigator.of(context).pop();
                  },
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _roundButton({required IconData icon, required Color color, required Color background, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 56,
        height: 56,
        decoration: BoxDecoration(color: background, shape: BoxShape.circle),
        child: Icon(icon, color: color),
      ),
    );
  }
}



