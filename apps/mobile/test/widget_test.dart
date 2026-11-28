import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mandob_go_mobile/screens/login_screen.dart';

void main() {
  testWidgets('Login screen renders brand title', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
    expect(find.text('Mandob GO'), findsOneWidget);
    expect(find.text('Activation code'), findsOneWidget);
  });
}