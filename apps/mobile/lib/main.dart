import 'package:flutter/material.dart';
import 'api.dart';
import 'services/local_db.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final token = await LocalDb.instance.getMeta('token');
  final deviceId = await LocalDb.instance.getMeta('deviceId');
  if (token != null && token.isNotEmpty) {
    api.setSession(token: token, deviceId: deviceId);
  }
  runApp(MandobApp(startLoggedIn: api.hasToken));
}

class MandobApp extends StatelessWidget {
  const MandobApp({super.key, required this.startLoggedIn});
  final bool startLoggedIn;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Mandob GO',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.light,
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF7F8F7),
        canvasColor: const Color(0xFFF7F8F7),
        cardColor: const Color(0xFFFFFFFF),
        dividerColor: const Color(0xFFE8ECEA),
        colorScheme: const ColorScheme.light(
          primary: Color(0xFF47705F),
          onPrimary: Colors.white,
          secondary: Color(0xFFD9A441),
          surface: Color(0xFFFFFFFF),
          onSurface: Color(0xFF2F3B38),
        ),
      ),
      home: startLoggedIn ? const HomeScreen() : const LoginScreen(),
    );
  }
}