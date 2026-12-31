import 'package:flutter/material.dart';
import 'services/ged_api_service.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final api = GedApiService();
  await api.init();
  final savedUser = await api.getSavedUser();
  runApp(GedMagatteNiangApp(api: api, initialUser: savedUser));
}

class GedMagatteNiangApp extends StatelessWidget {
  final GedApiService api;
  final Map<String, dynamic>? initialUser;

  const GedMagatteNiangApp({super.key, required this.api, this.initialUser});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'GED Écosystème Magatte Niang',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF059669)),
        useMaterial3: true,
      ),
      builder: (context, child) {
        return LayoutBuilder(
          builder: (context, constraints) {
            if (constraints.maxWidth > 520) {
              return Container(
                color: const Color(0xFF020617),
                alignment: Alignment.center,
                child: Container(
                  width: 420,
                  height: constraints.maxHeight > 860 ? 840 : constraints.maxHeight - 24,
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(32),
                    border: Border.all(color: const Color(0xFF334155), width: 6),
                    boxShadow: const [
                      BoxShadow(color: Colors.black54, blurRadius: 32, spreadRadius: 4),
                    ],
                  ),
                  child: child ?? const SizedBox.shrink(),
                ),
              );
            }
            return child ?? const SizedBox.shrink();
          },
        );
      },
      home: initialUser != null
          ? HomeScreen(api: api, user: initialUser!)
          : LoginScreen(api: api),
    );
  }
}
