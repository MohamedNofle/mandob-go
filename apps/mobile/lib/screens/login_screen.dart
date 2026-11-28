import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';
import '../api.dart';
import '../services/local_db.dart';
import 'home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _code = TextEditingController();
  bool _loading = false;
  String? _error;

  Future<void> _submit() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      var deviceId = await LocalDb.instance.getMeta('deviceIdentifier');
      deviceId ??= const Uuid().v4();
      final res = await api.activate(
        activationCode: _code.text.trim(),
        deviceIdentifier: deviceId,
        platform: 'ANDROID',
        model: 'Android',
      );
      final data = res['data'] as Map<String, dynamic>;
      final device = data['device'] as Map<String, dynamic>;
      api.setSession(token: data['accessToken'] as String, deviceId: device['id'] as String);
      await LocalDb.instance.setMeta('token', data['accessToken'] as String);
      await LocalDb.instance.setMeta('deviceId', device['id'] as String);
      await LocalDb.instance.setMeta('deviceIdentifier', deviceId);
      final user = data['user'] as Map<String, dynamic>?;
      if (user != null) {
        await LocalDb.instance.setMeta('companyId', user['companyId']?.toString() ?? '');
        await LocalDb.instance.setMeta('companyName', user['companyName']?.toString() ?? '');
      }
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const HomeScreen()),
      );
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Mandob GO',
                  style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
              const Text('Representative', style: TextStyle(color: Colors.grey)),
              const SizedBox(height: 24),
              TextField(
                controller: _code,
                decoration: const InputDecoration(
                  labelText: 'Activation code',
                  hintText: '8-digit code from supervisor',
                ),
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(_error!, style: const TextStyle(color: Colors.redAccent)),
              ],
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _loading ? null : _submit,
                  child: Text(_loading ? 'Activating…' : 'Activate device'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}