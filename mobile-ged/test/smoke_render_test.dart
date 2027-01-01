import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ged_magatte_niang_mobile/main.dart';
import 'package:ged_magatte_niang_mobile/services/ged_api_service.dart';
import 'package:ged_magatte_niang_mobile/screens/home_screen.dart';

class FakePgStringApi extends GedApiService {
  @override
  Future<int> syncPendingUploads() async => 0;
  @override
  Future<List<Map<String, dynamic>>> listOfflineFiles() async => [];
  @override
  Future<List<Map<String, dynamic>>> listPendingUploads() async => [];
  @override
  Future<List<dynamic>> fetchEntities() async => [
        {
          'id': 'p2m',
          'name': 'P2M SHOWROOM',
          'quotaBytes': '214748364800',
          'usedBytes': '14400',
          'usagePercent': '0.01',
          'documentsCount': '9',
        },
        {
          'id': 'serma-btp',
          'name': 'SERMA BTP',
          'quotaBytes': '2199023255552',
          'usedBytes': '0',
          'usagePercent': '0',
          'documentsCount': '0',
        },
      ];
  @override
  Future<List<dynamic>> fetchDocuments({String? entityId, String? folderId, String? query}) async => [
        {
          'id': '1',
          'entity_id': 'p2m',
          'title': 'P2M-div-6393 - couche l',
          'original_name': 'P2M-div-6393.PDF',
          'category': 'Back-office cost_item',
          'current_version': '1',
          'size_bytes': '1600',
          'mime_type': 'application/pdf',
        },
      ];
  @override
  Future<List<dynamic>> fetchNotifications() async => [
        {
          'id': 'n1',
          'entity_id': 'p2m',
          'level': 'INFO',
          'title': 'Nouveau document archivé',
          'body': 'Classé automatiquement dans 04_Catalogue_Stocks_P2M',
          'is_read': false,
        }
      ];
}

void main() {
  testWidgets('Render HomeScreen with PostgreSQL String BIGINTs without grey screen', (tester) async {
    tester.view.physicalSize = const Size(1080, 2340);
    tester.view.devicePixelRatio = 3.0;
    addTearDown(tester.view.resetPhysicalSize);

    final api = FakePgStringApi();
    await tester.pumpWidget(
      GedMagatteNiangApp(
        api: api,
        initialUser: const {'fullName': 'Magatte NIANG', 'role': 'DG', 'entityId': null},
      ),
    );
    await tester.pumpAndSettle();

    for (final label in ['Documents', 'Hors-ligne', 'Alertes', '7 Entités']) {
      await tester.tap(find.text(label));
      await tester.pumpAndSettle();
    }
    expect(find.byType(HomeScreen), findsOneWidget);
  });
}
