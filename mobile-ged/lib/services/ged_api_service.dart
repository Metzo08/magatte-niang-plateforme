import 'dart:convert';
import 'dart:io' show Directory, File;
import 'dart:typed_data';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

class GedApiService {
  static const _storage = FlutterSecureStorage();
  static const _accessKey = 'ged_access_token';
  static const _refreshKey = 'ged_refresh_token';
  static const _userKey = 'ged_user_json';
  static const _apiUrlKey = 'ged_api_url';
  static const _offlineMetaKey = 'ged_offline_files_v1';
  static const _cachedEntitiesKey = 'ged_cache_entities_v1';
  static const _cachedDocsPrefix = 'ged_cache_docs_v1_';
  static const _pendingUploadsKey = 'ged_pending_uploads_v1';

  String baseUrl = 'https://ged-api.magatteniang-expert.sn';

  Future<String?> _readSecret(String key) async {
    if (kIsWeb) {
      final prefs = await SharedPreferences.getInstance();
      return prefs.getString(key);
    }
    return _storage.read(key: key);
  }

  Future<void> _writeSecret(String key, String value) async {
    if (kIsWeb) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(key, value);
      return;
    }
    await _storage.write(key: key, value: value);
  }

  Future<void> _clearSecrets() async {
    if (kIsWeb) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_accessKey);
      await prefs.remove(_refreshKey);
      await prefs.remove(_userKey);
      return;
    }
    await _storage.deleteAll();
  }

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    final savedUrl = prefs.getString(_apiUrlKey);
    if (savedUrl != null && savedUrl.isNotEmpty) {
      baseUrl = savedUrl.replaceAll(RegExp(r'/+$'), '');
    }
  }

  Future<void> setBaseUrl(String url) async {
    baseUrl = url.trim().replaceAll(RegExp(r'/+$'), '');
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_apiUrlKey, baseUrl);
  }

  Future<Map<String, dynamic>?> getSavedUser() async {
    final raw = await _readSecret(_userKey);
    if (raw == null) return null;
    return jsonDecode(raw) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await http
        .post(
          Uri.parse('$baseUrl/api/auth/login'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'email': email.trim(), 'password': password}),
        )
        .timeout(const Duration(seconds: 15));
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200 && res.statusCode != 201) {
      throw Exception(data['message'] ?? 'Échec de connexion');
    }
    await _writeSecret(_accessKey, data['accessToken'] as String);
    await _writeSecret(_refreshKey, data['refreshToken'] as String);
    await _writeSecret(_userKey, jsonEncode(data['user']));
    return data['user'] as Map<String, dynamic>;
  }

  Future<void> logout() async {
    final rt = await _readSecret(_refreshKey);
    if (rt != null) {
      try {
        await http
            .post(
              Uri.parse('$baseUrl/api/auth/logout'),
              headers: {'Content-Type': 'application/json'},
              body: jsonEncode({'refreshToken': rt}),
            )
            .timeout(const Duration(seconds: 8));
      } catch (_) {}
    }
    await _clearSecrets();
  }

  Future<Map<String, String>> _authHeaders() async {
    final token = await _readSecret(_accessKey);
    return {
      if (token != null) 'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    };
  }

  Future<http.Response> _authedGet(String path) async {
    var res = await http
        .get(Uri.parse('$baseUrl$path'), headers: await _authHeaders())
        .timeout(const Duration(seconds: 12));
    if (res.statusCode == 401 && await _tryRefresh()) {
      res = await http
          .get(Uri.parse('$baseUrl$path'), headers: await _authHeaders())
          .timeout(const Duration(seconds: 12));
    }
    return res;
  }

  Future<bool> _tryRefresh() async {
    final rt = await _readSecret(_refreshKey);
    if (rt == null) return false;
    final res = await http
        .post(
          Uri.parse('$baseUrl/api/auth/refresh'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'refreshToken': rt}),
        )
        .timeout(const Duration(seconds: 10));
    if (res.statusCode == 200 || res.statusCode == 201) {
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      await _writeSecret(_accessKey, data['accessToken'] as String);
      await _writeSecret(_refreshKey, data['refreshToken'] as String);
      return true;
    }
    return false;
  }

  // ==================== CACHE LOCAL (ENTITÉS & DOCUMENTS) ====================

  Future<void> _saveCachedEntities(List<dynamic> entities) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_cachedEntitiesKey, jsonEncode(entities));
  }

  Future<List<dynamic>> getCachedEntities() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_cachedEntitiesKey);
    if (raw == null) return [];
    try {
      return jsonDecode(raw) as List<dynamic>;
    } catch (_) {
      return [];
    }
  }

  Future<void> _saveCachedDocuments(String? entityId, List<dynamic> docs) async {
    final prefs = await SharedPreferences.getInstance();
    final key = '$_cachedDocsPrefix${entityId ?? 'all'}';
    await prefs.setString(key, jsonEncode(docs));
  }

  Future<List<dynamic>> getCachedDocuments({String? entityId}) async {
    final prefs = await SharedPreferences.getInstance();
    final key = '$_cachedDocsPrefix${entityId ?? 'all'}';
    final raw = prefs.getString(key);
    if (raw == null) return [];
    try {
      return jsonDecode(raw) as List<dynamic>;
    } catch (_) {
      return [];
    }
  }

  Future<List<dynamic>> fetchEntities() async {
    final res = await _authedGet('/api/entities');
    if (res.statusCode != 200) throw Exception('Erreur chargement entités');
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final entities = (data['entities'] as List?) ?? [];
    await _saveCachedEntities(entities);
    return entities;
  }

  Future<List<dynamic>> fetchFolders(String entityId) async {
    final res = await _authedGet('/api/folders?entityId=${Uri.encodeComponent(entityId)}');
    if (res.statusCode != 200) return [];
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return (data['folders'] as List?) ?? [];
  }

  Future<List<dynamic>> fetchDocuments({String? entityId, String? folderId, String? query}) async {
    final qs = <String>[];
    if (entityId != null && entityId.isNotEmpty) qs.add('entityId=${Uri.encodeComponent(entityId)}');
    if (folderId != null && folderId.isNotEmpty) qs.add('folderId=${Uri.encodeComponent(folderId)}');
    if (query != null && query.trim().isNotEmpty) qs.add('q=${Uri.encodeComponent(query.trim())}');
    final res = await _authedGet('/api/documents${qs.isEmpty ? '' : '?${qs.join('&')}'}');
    if (res.statusCode != 200) throw Exception('Erreur chargement documents');
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final docs = (data['documents'] as List?) ?? [];
    if ((query == null || query.trim().isEmpty) && (folderId == null || folderId.isEmpty)) {
      await _saveCachedDocuments(entityId, docs);
    }
    return docs;
  }

  Future<List<dynamic>> fetchNotifications() async {
    final res = await _authedGet('/api/notifications');
    if (res.statusCode != 200) return [];
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return (data['notifications'] as List?) ?? [];
  }

  Future<void> uploadFile({
    String? filePath,
    Uint8List? bytes,
    required String fileName,
    required String entityId,
    String? folderId,
    String? title,
    String category = 'Mobile / Terrain',
  }) async {
    final token = await _readSecret(_accessKey);
    final req = http.MultipartRequest('POST', Uri.parse('$baseUrl/api/documents'));
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    req.fields['entityId'] = entityId;
    req.fields['category'] = category;
    if (folderId != null && folderId.isNotEmpty) req.fields['folderId'] = folderId;
    if (title != null && title.trim().isNotEmpty) req.fields['title'] = title.trim();
    if (bytes != null) {
      req.files.add(http.MultipartFile.fromBytes('file', bytes, filename: fileName));
    } else if (filePath != null) {
      req.files.add(await http.MultipartFile.fromPath('file', filePath, filename: fileName));
    } else {
      throw Exception('Aucun fichier sélectionné.');
    }

    final streamed = await req.send().timeout(const Duration(seconds: 60));
    if (streamed.statusCode < 200 || streamed.statusCode >= 300) {
      final body = await streamed.stream.bytesToString();
      throw Exception('Échec upload (${streamed.statusCode}) : $body');
    }
  }

  // ==================== FILE D'ATTENTE D'ENVOI HORS-LIGNE ====================

  /// Copie le fichier localement dans ged_pending_uploads/ pour envoi automatique au retour du réseau
  Future<Map<String, dynamic>> enqueuePendingUpload({
    String? filePath,
    Uint8List? bytes,
    required String fileName,
    required String entityId,
    String category = 'Mobile / Terrain',
  }) async {
    if (kIsWeb) {
      throw Exception('File d’attente hors-ligne disponible sur application Android.');
    }
    final dir = await getApplicationDocumentsDirectory();
    final queueDir = Directory('${dir.path}/ged_pending_uploads');
    if (!queueDir.existsSync()) queueDir.createSync(recursive: true);

    final queueId = DateTime.now().millisecondsSinceEpoch.toString();
    final safeName = fileName.replaceAll(RegExp(r'[^\w.\-]'), '_');
    final targetFile = File('${queueDir.path}/${queueId}_$safeName');

    if (bytes != null) {
      await targetFile.writeAsBytes(bytes);
    } else if (filePath != null && File(filePath).existsSync()) {
      await File(filePath).copy(targetFile.path);
    } else {
      throw Exception('Fichier introuvable pour mise en file d’attente.');
    }

    final entry = <String, dynamic>{
      'queue_id': queueId,
      'file_name': fileName,
      'local_path': targetFile.path,
      'entity_id': entityId,
      'category': category,
      'queued_at': DateTime.now().toIso8601String(),
    };

    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_pendingUploadsKey);
    final List<dynamic> list = raw != null ? (jsonDecode(raw) as List) : [];
    list.insert(0, entry);
    await prefs.setString(_pendingUploadsKey, jsonEncode(list));
    return entry;
  }

  Future<List<Map<String, dynamic>>> listPendingUploads() async {
    if (kIsWeb) return [];
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_pendingUploadsKey);
    if (raw == null) return [];
    final List<dynamic> list = jsonDecode(raw) as List;
    return list
        .map((e) => Map<String, dynamic>.from(e as Map))
        .where((e) => File(e['local_path'].toString()).existsSync())
        .toList();
  }

  Future<void> removePendingUpload(String queueId) async {
    if (kIsWeb) return;
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_pendingUploadsKey);
    if (raw == null) return;
    final List<dynamic> list = jsonDecode(raw) as List;
    for (final item in list) {
      if (item['queue_id']?.toString() == queueId) {
        final f = File(item['local_path'].toString());
        if (f.existsSync()) {
          try {
            f.deleteSync();
          } catch (_) {}
        }
      }
    }
    list.removeWhere((e) => e['queue_id']?.toString() == queueId);
    await prefs.setString(_pendingUploadsKey, jsonEncode(list));
  }

  /// Tente d'envoyer tous les fichiers en attente. Retourne le nombre de fichiers synchronisés.
  Future<int> syncPendingUploads() async {
    if (kIsWeb) return 0;
    final pending = await listPendingUploads();
    if (pending.isEmpty) return 0;
    int synced = 0;
    for (final item in pending) {
      try {
        await uploadFile(
          filePath: item['local_path'].toString(),
          fileName: item['file_name'].toString(),
          entityId: item['entity_id'].toString(),
          category: item['category']?.toString() ?? 'Mobile / Terrain',
        );
        await removePendingUpload(item['queue_id'].toString());
        synced++;
      } catch (_) {
        // Réseau encore indisponible ou erreur serveur : on conserve le fichier en file d'attente
      }
    }
    return synced;
  }

  // ==================== DOCUMENTS TÉLÉCHARGÉS HORS-LIGNE ====================

  /// Télécharge un document et le conserve localement pour consultation hors-ligne
  Future<File?> downloadForOffline(Map<String, dynamic> doc) async {
    final id = doc['id'].toString();
    final name = (doc['original_name'] ?? 'document.pdf').toString().replaceAll(RegExp(r'[^\w.\-]'), '_');
    final res = await _authedGet('/api/documents/$id/download');
    if (res.statusCode != 200) {
      throw Exception('Téléchargement impossible (${res.statusCode})');
    }
    if (kIsWeb) {
      return null;
    }
    final dir = await getApplicationDocumentsDirectory();
    final offlineDir = Directory('${dir.path}/ged_offline');
    if (!offlineDir.existsSync()) offlineDir.createSync(recursive: true);

    final file = File('${offlineDir.path}/${id}_$name');
    await file.writeAsBytes(res.bodyBytes);

    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_offlineMetaKey);
    final List<dynamic> list = raw != null ? (jsonDecode(raw) as List) : [];
    list.removeWhere((e) => e['id'] == id);
    list.insert(0, {
      'id': id,
      'title': doc['title'] ?? name,
      'original_name': name,
      'entity_id': doc['entity_id'] ?? '',
      'local_path': file.path,
      'size_bytes': res.bodyBytes.length,
      'saved_at': DateTime.now().toIso8601String(),
    });
    await prefs.setString(_offlineMetaKey, jsonEncode(list));
    return file;
  }

  Future<List<Map<String, dynamic>>> listOfflineFiles() async {
    if (kIsWeb) return [];
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_offlineMetaKey);
    if (raw == null) return [];
    final List<dynamic> list = jsonDecode(raw) as List;
    return list
        .map((e) => Map<String, dynamic>.from(e as Map))
        .where((e) => File(e['local_path'].toString()).existsSync())
        .toList();
  }

  /// Supprime un fichier téléchargé hors-ligne de la mémoire du téléphone
  Future<void> removeOfflineFile(String id) async {
    if (kIsWeb) return;
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_offlineMetaKey);
    if (raw == null) return;
    final List<dynamic> list = jsonDecode(raw) as List;
    for (final item in list) {
      if (item['id']?.toString() == id) {
        final f = File(item['local_path'].toString());
        if (f.existsSync()) {
          try {
            f.deleteSync();
          } catch (_) {}
        }
      }
    }
    list.removeWhere((e) => e['id']?.toString() == id);
    await prefs.setString(_offlineMetaKey, jsonEncode(list));
  }

  Future<void> shareWithEntity(String documentId, String targetEntityId) async {
    final res = await http
        .post(
          Uri.parse('$baseUrl/api/shares'),
          headers: await _authHeaders(),
          body: jsonEncode({
            'documentId': documentId,
            'targetEntityId': targetEntityId,
            'permission': 'DOWNLOAD',
            'expiresInHours': 72,
          }),
        )
        .timeout(const Duration(seconds: 15));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('Partage interne impossible.');
    }
  }

  Future<String> createPublicShareLink(String documentId, {int expiresInHours = 72}) async {
    final res = await http
        .post(
          Uri.parse('$baseUrl/api/shares'),
          headers: await _authHeaders(),
          body: jsonEncode({
            'documentId': documentId,
            'permission': 'DOWNLOAD',
            'expiresInHours': expiresInHours,
            'createPublicLink': true,
          }),
        )
        .timeout(const Duration(seconds: 15));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('Impossible de générer le lien sécurisé.');
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final token = data['share']?['public_token']?.toString();
    if (token == null || token.isEmpty) {
      throw Exception('Jeton de partage manquant.');
    }
    return '$baseUrl/api/shares/public/$token';
  }
}
