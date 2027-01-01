import 'package:flutter/material.dart';
import 'services/ged_api_service.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  ErrorWidget.builder = (FlutterErrorDetails details) {
    return Material(
      color: const Color(0xFF020617),
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            'Affichage en cours de récupération…\n${details.exceptionAsString()}',
            textAlign: TextAlign.center,
            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
          ),
        ),
      ),
    );
  };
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
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF020617),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF10B981),
          brightness: Brightness.dark,
          surface: const Color(0xFF0F172A),
        ),
        useMaterial3: true,
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0B1220),
          foregroundColor: Colors.white,
          elevation: 0,
        ),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: const Color(0xFF0B1220),
          indicatorColor: const Color(0xFF10B981).withValues(alpha: 0.22),
          labelTextStyle: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return TextStyle(
              fontSize: 11,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: selected ? const Color(0xFF34D399) : const Color(0xFF94A3B8),
            );
          }),
          iconTheme: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return IconThemeData(
              color: selected ? const Color(0xFF34D399) : const Color(0xFF94A3B8),
            );
          }),
        ),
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
