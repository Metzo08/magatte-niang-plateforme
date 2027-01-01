import 'package:file_picker/file_picker.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:open_filex/open_filex.dart';
import '../services/ged_api_service.dart';
import 'login_screen.dart';

class _EntityTheme {
  final String asset;
  final String badge;
  final String tagline;
  final Color accent;
  final Color accent2;
  const _EntityTheme({
    required this.asset,
    required this.badge,
    required this.tagline,
    required this.accent,
    required this.accent2,
  });
}

const Map<String, _EntityTheme> _entityThemes = {
  'serma-btp': _EntityTheme(
    asset: 'assets/images/serma-btp.jpg',
    badge: 'BTP & CHARPENTE',
    tagline: 'Bureau d’études, charpente métallique, BIM/3D et chantiers',
    accent: Color(0xFFE11D48),
    accent2: Color(0xFF38BDF8),
  ),
  'pgt': _EntityTheme(
    asset: 'assets/images/pgt.jpg',
    badge: 'DIRECTION & TRANSIT',
    tagline: 'Sourcing international, transit et gouvernance Direction Générale',
    accent: Color(0xFF3B82F6),
    accent2: Color(0xFF22D3EE),
  ),
  'sbs-group': _EntityTheme(
    asset: 'assets/images/sbs-group.jpg',
    badge: 'HOLDING & MARCHÉS',
    tagline: 'Archivage DAO, devis, offres techniques & financières, marchés BTP',
    accent: Color(0xFF10B981),
    accent2: Color(0xFF2DD4BF),
  ),
  'sbs-labo': _EntityTheme(
    asset: 'assets/images/sbs-labo.png',
    badge: 'GÉOTECHNIQUE C2/A3',
    tagline: 'PV géotechniques C2/A3, essais béton et rapports carottages',
    accent: Color(0xFF14B8A6),
    accent2: Color(0xFF22D3EE),
  ),
  'p2m': _EntityTheme(
    asset: 'assets/images/p2m.jpg',
    badge: 'SHOWROOM MATÉRIAUX',
    tagline: 'Showroom carrelage & sanitaires, devis, factures et bons de sortie',
    accent: Color(0xFFF59E0B),
    accent2: Color(0xFFFACC15),
  ),
  'sbs-industries': _EntityTheme(
    asset: 'assets/images/sbs-industries.png',
    badge: 'PRÉFABRICATION BÉTON',
    tagline: 'Production usine, stocks briques/hourdis/pavés, factures et BPE',
    accent: Color(0xFFF97316),
    accent2: Color(0xFFFBBF24),
  ),
  'sbs-logistik': _EntityTheme(
    asset: 'assets/images/sbs-logistik.png',
    badge: 'FLOTTE & ENGINS',
    tagline: 'Flotte d’engins, contrats de location, maintenance et SAV',
    accent: Color(0xFF8B5CF6),
    accent2: Color(0xFF818CF8),
  ),
};

const _defaultTheme = _EntityTheme(
  asset: 'assets/images/sbs-group.jpg',
  badge: 'ESPACE GED',
  tagline: 'Archives documentaires sécurisées',
  accent: Color(0xFF10B981),
  accent2: Color(0xFF38BDF8),
);

num _toNum(dynamic v, [num fallback = 0]) {
  if (v == null) return fallback;
  if (v is num) return v;
  return num.tryParse(v.toString()) ?? fallback;
}

String _formatBytes(num bytes) {
  if (bytes <= 0) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go', 'To'];
  double v = bytes.toDouble();
  int u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return '${v.toStringAsFixed(u >= 3 ? 2 : 0)} ${units[u]}';
}

String _classifyKind(Map<String, dynamic> doc) {
  final name = (doc['original_name'] ?? '').toString().toLowerCase();
  final mime = (doc['mime_type'] ?? '').toString().toLowerCase();
  if (RegExp(r'\.(mp4|mov|avi|mkv|webm|m4v|3gp|mp3|wav|m4a|ogg)$').hasMatch(name) ||
      mime.startsWith('video/') ||
      mime.startsWith('audio/')) {
    return 'VIDEO';
  }
  if (RegExp(r'\.(png|jpg|jpeg|webp|gif|bmp|tif|tiff)$').hasMatch(name) || mime.startsWith('image/')) {
    return 'IMAGE';
  }
  if (RegExp(r'\.(exe|msi|apk|dmg|deb|iso|zip|rar|7z|tar|gz)$').hasMatch(name)) {
    return 'SOFTWARE';
  }
  if (RegExp(r'\.(dwg|dxf|ifc|rvt|skp|stl|obj|glb|gltf)$').hasMatch(name)) {
    return 'BIM';
  }
  return 'DOC';
}

class HomeScreen extends StatefulWidget {
  final GedApiService api;
  final Map<String, dynamic> user;
  const HomeScreen({super.key, required this.api, required this.user});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tabIndex = 3; // Démarre sur la vue premium "7 Entités" pour la DG
  String _selectedEntity = 'serma-btp';
  String _search = '';
  String _kindFilter = 'ALL';
  bool _loading = true;
  bool _uploading = false;
  bool _isOffline = false;
  bool _syncingQueue = false;

  List<dynamic> _entities = [];
  List<dynamic> _documents = [];
  List<dynamic> _notifications = [];
  List<Map<String, dynamic>> _offlineFiles = [];
  List<Map<String, dynamic>> _pendingUploads = [];

  @override
  void initState() {
    super.initState();
    final ue = widget.user['entityId']?.toString();
    final role = widget.user['role']?.toString() ?? '';
    if (ue != null && ue.isNotEmpty) _selectedEntity = ue;
    // Un responsable d'entité arrive directement dans ses Documents; la DG arrive sur les 7 Entités
    _tabIndex = role == 'DG' ? 3 : 0;
    _refresh();
  }

  Future<void> _refresh() async {
    setState(() => _loading = true);
    try {
      // Tente d'abord de synchroniser automatiquement les dépôts mis en attente hors-ligne
      final synced = await widget.api.syncPendingUploads();
      final offline = await widget.api.listOfflineFiles();
      final pending = await widget.api.listPendingUploads();
      final entities = await widget.api.fetchEntities();
      final docs = await widget.api.fetchDocuments(entityId: _selectedEntity, query: _search);
      final notifs = await widget.api.fetchNotifications();
      if (!mounted) return;
      setState(() {
        _isOffline = false;
        _offlineFiles = offline;
        _pendingUploads = pending;
        _entities = entities;
        _documents = docs;
        _notifications = notifs;
      });
      if (synced > 0) {
        _showSnack('$synced fichier(s) hors-ligne synchronisé(s) automatiquement.');
      }
    } catch (_) {
      // Mode hors-ligne : on charge le cache local des entités, documents, fichiers hors-ligne et file d'attente
      final offline = await widget.api.listOfflineFiles();
      final pending = await widget.api.listPendingUploads();
      final cachedEntities = await widget.api.getCachedEntities();
      final cachedDocs = await widget.api.getCachedDocuments(entityId: _selectedEntity);
      if (mounted) {
        setState(() {
          _isOffline = true;
          _offlineFiles = offline;
          _pendingUploads = pending;
          if (_entities.isEmpty && cachedEntities.isNotEmpty) _entities = cachedEntities;
          if (cachedDocs.isNotEmpty) _documents = cachedDocs;
        });
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _syncQueueNow() async {
    if (_syncingQueue) return;
    setState(() => _syncingQueue = true);
    try {
      final synced = await widget.api.syncPendingUploads();
      final pending = await widget.api.listPendingUploads();
      if (!mounted) return;
      setState(() => _pendingUploads = pending);
      if (synced > 0) {
        _showSnack('$synced fichier(s) envoyé(s) avec succès.');
        _refresh();
      } else {
        _showSnack('Réseau toujours indisponible. Les fichiers restent sécurisés en attente.', isError: true);
      }
    } finally {
      if (mounted) setState(() => _syncingQueue = false);
    }
  }

  Future<void> _deleteOfflineFile(Map<String, dynamic> f) async {
    final id = f['id']?.toString() ?? '';
    if (id.isEmpty) return;
    await widget.api.removeOfflineFile(id);
    final updated = await widget.api.listOfflineFiles();
    if (!mounted) return;
    setState(() => _offlineFiles = updated);
    _showSnack('Fichier retiré du stockage hors-ligne du téléphone.');
  }

  Future<void> _deletePendingUpload(Map<String, dynamic> item) async {
    final qid = item['queue_id']?.toString() ?? '';
    if (qid.isEmpty) return;
    await widget.api.removePendingUpload(qid);
    final updated = await widget.api.listPendingUploads();
    if (!mounted) return;
    setState(() => _pendingUploads = updated);
    _showSnack('Envoi en attente annulé.');
  }

  Future<void> _uploadFromPicker() async {
    final res = await FilePicker.platform.pickFiles(withData: kIsWeb);
    if (res == null) return;
    final f = res.files.single;
    if (kIsWeb) {
      if (f.bytes == null) return;
      await _doUpload(name: f.name, bytes: f.bytes);
    } else {
      if (f.path == null) return;
      await _doUpload(name: f.name, path: f.path);
    }
  }

  Future<void> _uploadFromCamera() async {
    final photo = await ImagePicker().pickImage(source: ImageSource.camera, imageQuality: 85);
    if (photo == null) return;
    if (kIsWeb) {
      await _doUpload(name: photo.name, bytes: await photo.readAsBytes());
    } else {
      await _doUpload(name: photo.name, path: photo.path);
    }
  }

  Future<void> _uploadVideoGallery() async {
    final video = await ImagePicker().pickVideo(source: ImageSource.gallery);
    if (video == null) return;
    if (kIsWeb) {
      await _doUpload(name: video.name, bytes: await video.readAsBytes());
    } else {
      await _doUpload(name: video.name, path: video.path);
    }
  }

  Future<void> _doUpload({required String name, String? path, Uint8List? bytes}) async {
    setState(() => _uploading = true);
    try {
      await widget.api.uploadFile(
        filePath: path,
        bytes: bytes,
        fileName: name,
        entityId: _selectedEntity,
        title: name,
      );
      if (!mounted) return;
      _showSnack('« $name » téléversé avec succès.', isError: false);
      _refresh();
    } catch (e) {
      // Si pas de réseau ou erreur de connexion, on place le fichier dans la file d'attente hors-ligne
      if (!kIsWeb && (path != null || bytes != null)) {
        try {
          await widget.api.enqueuePendingUpload(
            filePath: path,
            bytes: bytes,
            fileName: name,
            entityId: _selectedEntity,
          );
          final pending = await widget.api.listPendingUploads();
          if (!mounted) return;
          setState(() {
            _isOffline = true;
            _pendingUploads = pending;
          });
          _showSnack('Hors-ligne : « $name » mis en file d’attente (envoi auto dès le retour du réseau).');
          return;
        } catch (_) {}
      }
      if (!mounted) return;
      _showSnack('Erreur : $e', isError: true);
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  Future<void> _downloadOffline(Map<String, dynamic> doc) async {
    try {
      final file = await widget.api.downloadForOffline(doc);
      if (!mounted) return;
      if (file == null) {
        _showSnack('Document vérifié (stockage hors-ligne natif sur Android).');
      } else {
        _showSnack('Document enregistré pour consultation hors-ligne.');
        await OpenFilex.open(file.path);
      }
      _refresh();
    } catch (e) {
      if (!mounted) return;
      _showSnack('Erreur : $e', isError: true);
    }
  }

  Future<void> _openShareSheet(Map<String, dynamic> doc) async {
    String target = 'sbs-group';
    String? generatedLink;
    bool busy = false;

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: const Color(0xFF0F172A),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => SafeArea(
          top: false,
          child: SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(
              20,
              16,
              20,
              MediaQuery.of(ctx).viewInsets.bottom + MediaQuery.of(ctx).padding.bottom + 28,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(color: const Color(0xFF334155), borderRadius: BorderRadius.circular(99)),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Partager : ${doc['title'] ?? doc['original_name']}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Colors.white),
              ),
              const SizedBox(height: 16),
              const Text(
                'Partage interne vers une des 7 entités',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8)),
              ),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                initialValue: target,
                dropdownColor: const Color(0xFF0B1220),
                decoration: InputDecoration(
                  filled: true,
                  fillColor: const Color(0xFF020617),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFF334155))),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                ),
                items: const [
                  DropdownMenuItem(value: 'serma-btp', child: Text('SERMA BTP')),
                  DropdownMenuItem(value: 'sbs-group', child: Text('SB-S GROUP')),
                  DropdownMenuItem(value: 'pgt', child: Text('PGT & Direction')),
                  DropdownMenuItem(value: 'sbs-labo', child: Text('SB-S LABO')),
                  DropdownMenuItem(value: 'p2m', child: Text('P2M SHOWROOM')),
                  DropdownMenuItem(value: 'sbs-industries', child: Text('SB-S INDUSTRIE')),
                  DropdownMenuItem(value: 'sbs-logistik', child: Text('SB-S LOGISTIK')),
                ],
                onChanged: (v) => setSheetState(() => target = v ?? target),
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFF4F46E5),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: busy
                      ? null
                      : () async {
                          setSheetState(() => busy = true);
                          try {
                            await widget.api.shareWithEntity(doc['id'].toString(), target);
                            if (ctx.mounted) Navigator.pop(ctx);
                            _showSnack('Document partagé avec l’entité $target.');
                          } catch (e) {
                            _showSnack('Erreur : $e', isError: true);
                          } finally {
                            if (ctx.mounted) setSheetState(() => busy = false);
                          }
                        },
                  icon: const Icon(Icons.business_outlined, size: 18),
                  label: const Text('Partager dans cette entité (72h)'),
                ),
              ),
              const Divider(height: 28, color: Color(0xFF1E293B)),
              const Text(
                'Partage externe (entreprise hors groupe)',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8)),
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: busy
                      ? null
                      : () async {
                          setSheetState(() => busy = true);
                          try {
                            final link = await widget.api.createPublicShareLink(doc['id'].toString());
                            setSheetState(() => generatedLink = link);
                            await Clipboard.setData(ClipboardData(text: link));
                            _showSnack('Lien sécurisé généré et copié !');
                          } catch (e) {
                            _showSnack('Erreur : $e', isError: true);
                          } finally {
                            if (ctx.mounted) setSheetState(() => busy = false);
                          }
                        },
                  icon: const Icon(Icons.link_rounded, size: 18),
                  label: const Text('Générer et copier le lien externe (72h)'),
                ),
              ),
              if (generatedLink != null) ...[
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF020617),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFF10B981).withValues(alpha: 0.5)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Lien sécurisé copié (prêt à coller sur WhatsApp ou Email) :',
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF34D399)),
                      ),
                      const SizedBox(height: 6),
                      SelectableText(
                        generatedLink!,
                        style: const TextStyle(fontSize: 11, color: Color(0xFF6EE7B7), fontFamily: 'monospace'),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
        ),
      ),
    );
  }

  void _showSnack(String msg, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
        backgroundColor: isError ? const Color(0xFFBE123C) : const Color(0xFF059669),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  void _openUploadSheet() {
    final theme = _entityThemes[_selectedEntity] ?? _defaultTheme;
    showModalBottomSheet(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF0F172A),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(20, 14, 20, MediaQuery.of(ctx).padding.bottom + 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(color: const Color(0xFF334155), borderRadius: BorderRadius.circular(99)),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Container(width: 10, height: 10, decoration: BoxDecoration(color: theme.accent, shape: BoxShape.circle)),
                  const SizedBox(width: 8),
                  Text(
                    'Déposer dans ${_currentEntityName()}',
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Colors.white),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              const Text(
                'PDF, Office, Vidéos, Logiciels, Archives & Plans BIM (jusqu’à 500 Mo)',
                style: TextStyle(fontSize: 11.5, color: Color(0xFF94A3B8)),
              ),
              const SizedBox(height: 14),
              _uploadTile(
                icon: Icons.upload_file_rounded,
                color: theme.accent,
                title: 'Fichier, logiciel ou archive',
                subtitle: 'PDF, Word, Excel, DWG, ZIP, APK, EXE…',
                onTap: () {
                  Navigator.pop(ctx);
                  _uploadFromPicker();
                },
              ),
              const SizedBox(height: 10),
              _uploadTile(
                icon: Icons.camera_alt_rounded,
                color: const Color(0xFF10B981),
                title: 'Prendre une photo (chantier / pièce)',
                subtitle: 'Capture directe haute qualité',
                onTap: () {
                  Navigator.pop(ctx);
                  _uploadFromCamera();
                },
              ),
              const SizedBox(height: 10),
              _uploadTile(
                icon: Icons.video_library_rounded,
                color: const Color(0xFF38BDF8),
                title: 'Importer une vidéo (MP4 / MOV)',
                subtitle: 'Depuis la galerie du téléphone',
                onTap: () {
                  Navigator.pop(ctx);
                  _uploadVideoGallery();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _uploadTile({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: const Color(0xFF020617),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFF1E293B)),
        ),
        child: Row(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.16),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: color.withValues(alpha: 0.4)),
              ),
              child: Icon(icon, color: color, size: 22),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5)),
                  const SizedBox(height: 2),
                  Text(subtitle, style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 11.5)),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: Color(0xFF64748B)),
          ],
        ),
      ),
    );
  }

  Map<String, dynamic>? _currentEntityObj() {
    for (final e in _entities) {
      if (e['id']?.toString() == _selectedEntity) return Map<String, dynamic>.from(e as Map);
    }
    return null;
  }

  String _currentEntityName() {
    final e = _currentEntityObj();
    return e?['name']?.toString() ?? _selectedEntity.toUpperCase();
  }

  Future<void> _logout() async {
    await widget.api.logout();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => LoginScreen(api: widget.api)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final curTheme = _entityThemes[_selectedEntity] ?? _defaultTheme;
    return Scaffold(
      backgroundColor: const Color(0xFF020617),
      appBar: AppBar(
        backgroundColor: const Color(0xFF0B1220),
        surfaceTintColor: Colors.transparent,
        titleSpacing: 16,
        title: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: const Color(0xFF10B981).withValues(alpha: 0.18),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFF10B981).withValues(alpha: 0.45)),
              ),
              child: const Icon(Icons.storage_rounded, color: Color(0xFF34D399), size: 18),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'GED Magatte Niang',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Colors.white),
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    '${widget.user['fullName'] ?? ''} · ${widget.user['role'] ?? ''}',
                    style: const TextStyle(fontSize: 10.5, color: Color(0xFF94A3B8)),
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _refresh,
            tooltip: 'Actualiser',
            icon: _loading
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF34D399)))
                : const Icon(Icons.refresh_rounded, color: Color(0xFFCBD5E1)),
          ),
          IconButton(
            onPressed: _logout,
            tooltip: 'Déconnexion',
            icon: const Icon(Icons.logout_rounded, color: Color(0xFFFDA4AF)),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: const Color(0xFF1E293B)),
        ),
      ),
      body: Column(
        children: [
          if (_isOffline || _pendingUploads.isNotEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: _isOffline ? const Color(0xFF451A03) : const Color(0xFF064E3B),
                border: Border(
                  bottom: BorderSide(
                    color: _isOffline ? const Color(0xFFF59E0B).withValues(alpha: 0.45) : const Color(0xFF10B981).withValues(alpha: 0.45),
                  ),
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    _isOffline ? Icons.cloud_off_rounded : Icons.cloud_upload_rounded,
                    size: 16,
                    color: _isOffline ? const Color(0xFFFBBF24) : const Color(0xFF34D399),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _isOffline
                          ? (_pendingUploads.isNotEmpty
                              ? 'Mode hors-ligne · ${_pendingUploads.length} envoi(s) en attente'
                              : 'Mode hors-ligne · Consultation du cache local')
                          : '${_pendingUploads.length} fichier(s) prêt(s) à synchroniser',
                      style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w600),
                    ),
                  ),
                  if (_pendingUploads.isNotEmpty)
                    InkWell(
                      onTap: _syncingQueue ? null : _syncQueueNow,
                      borderRadius: BorderRadius.circular(8),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFF10B981),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          _syncingQueue ? 'Envoi…' : 'Synchroniser',
                          style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          Expanded(child: _buildBody()),
        ],
      ),
      floatingActionButton: _tabIndex == 0
          ? FloatingActionButton.extended(
              onPressed: _uploading ? null : _openUploadSheet,
              backgroundColor: curTheme.accent,
              foregroundColor: Colors.white,
              elevation: 6,
              icon: _uploading
                  ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.upload_file_rounded),
              label: Text(_uploading ? 'Envoi…' : 'Déposer', style: const TextStyle(fontWeight: FontWeight.w800)),
            )
          : null,
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: Color(0xFF1E293B), width: 1)),
        ),
        child: NavigationBar(
          selectedIndex: _tabIndex,
          onDestinationSelected: (i) => setState(() => _tabIndex = i),
          destinations: [
            const NavigationDestination(icon: Icon(Icons.folder_outlined), selectedIcon: Icon(Icons.folder_rounded), label: 'Documents'),
            NavigationDestination(
              icon: Badge(
                isLabelVisible: _pendingUploads.isNotEmpty,
                label: Text('${_pendingUploads.length}'),
                child: const Icon(Icons.offline_pin_outlined),
              ),
              selectedIcon: const Icon(Icons.offline_pin_rounded),
              label: 'Hors-ligne',
            ),
            NavigationDestination(
              icon: Badge(
                isLabelVisible: _notifications.isNotEmpty,
                label: Text('${_notifications.length}'),
                child: const Icon(Icons.notifications_outlined),
              ),
              selectedIcon: const Icon(Icons.notifications_rounded),
              label: 'Alertes',
            ),
            const NavigationDestination(icon: Icon(Icons.domain_outlined), selectedIcon: Icon(Icons.domain_rounded), label: '7 Entités'),
          ],
        ),
      ),
    );
  }

  Widget _buildBody() {
    if (_tabIndex == 0) return _buildDocumentsTab();
    if (_tabIndex == 1) return _buildOfflineTab();
    if (_tabIndex == 2) return _buildNotificationsTab();
    return _buildEntitiesTab();
  }

  // ==================== ONGLET 1 : DOCUMENTS (DESIGN IDENTITAIRE PAR ENTITÉ) ====================
  Widget _buildDocumentsTab() {
    final ent = _currentEntityObj();
    final theme = _entityThemes[_selectedEntity] ?? _defaultTheme;
    final used = _toNum(ent?['usedBytes'], 0);
    final quota = _toNum(ent?['quotaBytes'], 1);
    final pct = _toNum(ent?['usagePercent'], 0);

    final filtered = _documents.where((raw) {
      final doc = Map<String, dynamic>.from(raw as Map);
      if (_kindFilter != 'ALL' && _classifyKind(doc) != _kindFilter) return false;
      return true;
    }).toList();

    return RefreshIndicator(
      color: theme.accent,
      onRefresh: _refresh,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 96),
        children: [
          // Bannière héroïque de l'entité active
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: Container(
              decoration: BoxDecoration(
                color: const Color(0xFF0F172A),
                border: Border.all(color: theme.accent.withValues(alpha: 0.45)),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Stack(
                children: [
                  Positioned.fill(
                    child: Opacity(
                      opacity: 0.30,
                      child: Image.asset(theme.asset, fit: BoxFit.cover),
                    ),
                  ),
                  Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            const Color(0xFF020617).withValues(alpha: 0.92),
                            const Color(0xFF020617).withValues(alpha: 0.72),
                          ],
                        ),
                      ),
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        height: 4,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(colors: [theme.accent, theme.accent2]),
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  width: 48,
                                  height: 48,
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(color: Colors.white24),
                                    image: DecorationImage(image: AssetImage(theme.asset), fit: BoxFit.cover),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF020617).withValues(alpha: 0.8),
                                          borderRadius: BorderRadius.circular(99),
                                          border: Border.all(color: theme.accent.withValues(alpha: 0.5)),
                                        ),
                                        child: Text(
                                          theme.badge,
                                          style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: theme.accent2, letterSpacing: 0.6),
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        _currentEntityName(),
                                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white),
                                      ),
                                    ],
                                  ),
                                ),
                                if (_entities.length > 1)
                                  TextButton.icon(
                                    style: TextButton.styleFrom(
                                      foregroundColor: const Color(0xFFCBD5E1),
                                      backgroundColor: const Color(0xFF020617).withValues(alpha: 0.65),
                                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    ),
                                    onPressed: () => setState(() => _tabIndex = 3),
                                    icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                                    label: const Text('Changer', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(
                              theme.tagline,
                              style: const TextStyle(fontSize: 12, color: Color(0xFFCBD5E1)),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '${_formatBytes(used)} / ${_formatBytes(quota)}',
                                  style: const TextStyle(fontSize: 11, fontFamily: 'monospace', color: Color(0xFF94A3B8)),
                                ),
                                Text(
                                  '${filtered.length} doc. · $pct%',
                                  style: TextStyle(fontSize: 11, fontFamily: 'monospace', fontWeight: FontWeight.w700, color: theme.accent2),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(99),
                              child: LinearProgressIndicator(
                                value: (pct.toDouble() / 100.0).clamp(0.0, 1.0),
                                minHeight: 6,
                                backgroundColor: const Color(0xFF1E293B),
                                valueColor: AlwaysStoppedAnimation<Color>(theme.accent),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 12),

          // Recherche plein texte sombre
          TextField(
            style: const TextStyle(color: Colors.white, fontSize: 13.5),
            decoration: InputDecoration(
              hintText: 'Rechercher dans ${_currentEntityName()}…',
              hintStyle: const TextStyle(color: Color(0xFF64748B)),
              prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF94A3B8)),
              filled: true,
              fillColor: const Color(0xFF0F172A),
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFF1E293B))),
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFF1E293B))),
              focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: theme.accent)),
            ),
            onChanged: (v) {
              _search = v;
              _refresh();
            },
          ),

          const SizedBox(height: 10),

          // Puces filtres par type de fichier
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (final entry in const [
                  ['ALL', 'Tous'],
                  ['DOC', 'Documents'],
                  ['VIDEO', 'Vidéos'],
                  ['IMAGE', 'Images'],
                  ['SOFTWARE', 'Logiciels & ZIP'],
                  ['BIM', 'BIM / CAO'],
                ])
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(entry[1]),
                      selected: _kindFilter == entry[0],
                      selectedColor: theme.accent,
                      backgroundColor: const Color(0xFF0F172A),
                      side: BorderSide(color: _kindFilter == entry[0] ? theme.accent : const Color(0xFF1E293B)),
                      labelStyle: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: _kindFilter == entry[0] ? Colors.white : const Color(0xFFCBD5E1),
                      ),
                      onSelected: (_) => setState(() => _kindFilter = entry[0]),
                    ),
                  ),
              ],
            ),
          ),

          const SizedBox(height: 14),

          if (filtered.isEmpty)
            _buildEmptyState(
              icon: Icons.folder_open_rounded,
              color: theme.accent,
              title: 'Espace ${_currentEntityName()} prêt',
              subtitle: 'Déposez un document PDF, Office, une vidéo, un logiciel ou une photo de chantier en appuyant sur « Déposer ».',
              actionLabel: 'Déposer maintenant',
              onAction: _openUploadSheet,
            )
          else
            ...filtered.map((raw) {
              final doc = Map<String, dynamic>.from(raw as Map);
              final kind = _classifyKind(doc);
              final iconData = kind == 'VIDEO'
                  ? Icons.movie_rounded
                  : kind == 'SOFTWARE'
                      ? Icons.inventory_2_rounded
                      : kind == 'IMAGE'
                          ? Icons.image_rounded
                          : kind == 'BIM'
                              ? Icons.architecture_rounded
                              : Icons.description_rounded;
              final iconColor = kind == 'VIDEO'
                  ? const Color(0xFFF43F5E)
                  : kind == 'SOFTWARE'
                      ? const Color(0xFF8B5CF6)
                      : kind == 'IMAGE'
                          ? const Color(0xFF10B981)
                          : kind == 'BIM'
                              ? const Color(0xFFF59E0B)
                              : const Color(0xFF38BDF8);

              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFF0F172A),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFF1E293B)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: iconColor.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: iconColor.withValues(alpha: 0.35)),
                      ),
                      child: Icon(iconData, color: iconColor, size: 22),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            doc['title']?.toString() ?? doc['original_name']?.toString() ?? 'Document',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            '${doc['category'] ?? 'Général'} · v${doc['current_version'] ?? 1} · ${_formatBytes(_toNum(doc['size_bytes'], 0))}',
                            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 11.5),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      tooltip: 'Hors-ligne & ouvrir',
                      icon: const Icon(Icons.download_for_offline_rounded, color: Color(0xFF34D399)),
                      onPressed: () => _downloadOffline(doc),
                    ),
                    IconButton(
                      tooltip: 'Partager',
                      icon: const Icon(Icons.share_rounded, color: Color(0xFF818CF8)),
                      onPressed: () => _openShareSheet(doc),
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  // ==================== ONGLET 2 : HORS-LIGNE ====================
  Widget _buildOfflineTab() {
    if (_offlineFiles.isEmpty && _pendingUploads.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: _buildEmptyState(
            icon: Icons.offline_pin_rounded,
            color: const Color(0xFF10B981),
            title: 'Aucun document hors-ligne',
            subtitle: 'Téléchargez vos fichiers importants depuis l’onglet Documents pour les consulter sur chantier même sans connexion internet. Vos dépôts hors-ligne apparaîtront aussi ici.',
          ),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        if (_pendingUploads.isNotEmpty) ...[
          Row(
            children: [
              const Icon(Icons.schedule_send_rounded, color: Color(0xFFFBBF24), size: 18),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'En attente d’envoi (${_pendingUploads.length})',
                  style: const TextStyle(color: Color(0xFFFDE68A), fontWeight: FontWeight.w800, fontSize: 13.5),
                ),
              ),
              FilledButton.tonalIcon(
                onPressed: _syncingQueue ? null : _syncQueueNow,
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981).withValues(alpha: 0.2),
                  foregroundColor: const Color(0xFF34D399),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                ),
                icon: _syncingQueue
                    ? const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF34D399)))
                    : const Icon(Icons.sync_rounded, size: 16),
                label: Text(_syncingQueue ? 'Envoi…' : 'Synchroniser', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ..._pendingUploads.map((item) {
            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(
                color: const Color(0xFF1E1B12),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFF59E0B).withValues(alpha: 0.35)),
              ),
              child: ListTile(
                leading: Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF59E0B).withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.cloud_upload_outlined, color: Color(0xFFFBBF24)),
                ),
                title: Text(
                  item['file_name']?.toString() ?? 'Fichier',
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                subtitle: Text(
                  '${item['entity_id'] ?? ''} · Envoi auto dès retour réseau',
                  style: const TextStyle(color: Color(0xFFFDE68A), fontSize: 11.5),
                ),
                trailing: IconButton(
                  tooltip: 'Annuler cet envoi',
                  icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFFDA4AF), size: 20),
                  onPressed: () => _deletePendingUpload(item),
                ),
                onTap: () => OpenFilex.open(item['local_path'].toString()),
              ),
            );
          }),
          const SizedBox(height: 14),
        ],
        if (_offlineFiles.isNotEmpty) ...[
          Row(
            children: [
              const Icon(Icons.offline_pin_rounded, color: Color(0xFF34D399), size: 18),
              const SizedBox(width: 8),
              Text(
                'Documents disponibles hors-ligne (${_offlineFiles.length})',
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 13.5),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ..._offlineFiles.map((f) {
            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(
                color: const Color(0xFF0F172A),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFF1E293B)),
              ),
              child: ListTile(
                leading: Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: const Color(0xFF10B981).withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.offline_pin_rounded, color: Color(0xFF34D399)),
                ),
                title: Text(
                  f['title']?.toString() ?? '',
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                subtitle: Text(
                  '${f['entity_id'] ?? ''} · Disponible hors-ligne',
                  style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 11.5),
                ),
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      tooltip: 'Ouvrir',
                      icon: const Icon(Icons.open_in_new_rounded, color: Color(0xFF38BDF8), size: 20),
                      onPressed: () => OpenFilex.open(f['local_path'].toString()),
                    ),
                    IconButton(
                      tooltip: 'Supprimer du téléphone',
                      icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFFDA4AF), size: 20),
                      onPressed: () => _deleteOfflineFile(f),
                    ),
                  ],
                ),
                onTap: () => OpenFilex.open(f['local_path'].toString()),
              ),
            );
          }),
        ],
      ],
    );
  }

  // ==================== ONGLET 3 : ALERTES ====================
  Widget _buildNotificationsTab() {
    if (_notifications.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: _buildEmptyState(
            icon: Icons.notifications_active_rounded,
            color: const Color(0xFF38BDF8),
            title: 'Aucune alerte en cours',
            subtitle: 'Vous recevrez ici les notifications de partages internes, nouveaux dépôts et alertes de quota.',
          ),
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(14),
      itemCount: _notifications.length,
      itemBuilder: (_, i) {
        final n = Map<String, dynamic>.from(_notifications[i] as Map);
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFF0F172A),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFF1E293B)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: const Color(0xFF38BDF8).withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.notifications_rounded, color: Color(0xFF38BDF8), size: 20),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(n['title']?.toString() ?? 'Notification', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5)),
                    const SizedBox(height: 3),
                    Text(n['body']?.toString() ?? '', style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12)),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  // ==================== ONGLET 4 : LES 7 ENTITÉS (CARTES VISUELLES PREMIUM) ====================
  Widget _buildEntitiesTab() {
    num totalQuota = 0;
    num totalUsed = 0;
    for (final e in _entities) {
      totalQuota += _toNum(e['quotaBytes'], 0);
      totalUsed += _toNum(e['usedBytes'], 0);
    }

    return RefreshIndicator(
      color: const Color(0xFF10B981),
      onRefresh: _refresh,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
        children: [
          // Carte synthèse globale Direction Générale
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F172A), Color(0xFF0B1F2E)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFF1E293B)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('STOCKAGE MUTUALISÉ', style: TextStyle(fontSize: 10, fontFamily: 'monospace', color: Color(0xFF94A3B8))),
                      const SizedBox(height: 4),
                      Text(
                        '${_formatBytes(totalQuota)} alloués',
                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF34D399)),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${_entities.length} espaces cloisonnés · Utilisé : ${_formatBytes(totalUsed)}',
                        style: const TextStyle(fontSize: 11.5, color: Color(0xFFCBD5E1)),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: const Color(0xFF10B981).withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFF10B981).withValues(alpha: 0.4)),
                  ),
                  child: const Text('SFTP Isolé', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6EE7B7))),
                ),
              ],
            ),
          ),

          const SizedBox(height: 14),

          ..._entities.map((raw) {
            final e = Map<String, dynamic>.from(raw as Map);
            final id = e['id']?.toString() ?? '';
            final theme = _entityThemes[id] ?? _defaultTheme;
            final quota = _toNum(e['quotaBytes'], 0);
            final used = _toNum(e['usedBytes'], 0);
            final pct = _toNum(e['usagePercent'], 0);
            final docsCount = _toNum(e['documentsCount'], 0);

            return Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () {
                  setState(() {
                    _selectedEntity = id;
                    _tabIndex = 0;
                  });
                  _refresh();
                },
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFF0F172A),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: theme.accent.withValues(alpha: 0.42)),
                    ),
                    child: Stack(
                      children: [
                        Positioned.fill(
                          child: Opacity(
                            opacity: 0.34,
                            child: Image.asset(theme.asset, fit: BoxFit.cover),
                          ),
                        ),
                        Positioned.fill(
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: [
                                  const Color(0xFF020617).withValues(alpha: 0.62),
                                  const Color(0xFF020617).withValues(alpha: 0.94),
                                ],
                              ),
                            ),
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              height: 4,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(colors: [theme.accent, theme.accent2]),
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                              decoration: BoxDecoration(
                                                color: const Color(0xFF020617).withValues(alpha: 0.78),
                                                borderRadius: BorderRadius.circular(99),
                                                border: Border.all(color: Colors.white24),
                                              ),
                                                child: Row(
                                                  mainAxisSize: MainAxisSize.min,
                                                  children: [
                                                    Container(width: 6, height: 6, decoration: BoxDecoration(color: theme.accent, shape: BoxShape.circle)),
                                                    const SizedBox(width: 6),
                                                    Flexible(
                                                      child: Text(
                                                        theme.badge,
                                                        maxLines: 1,
                                                        overflow: TextOverflow.ellipsis,
                                                        style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: Color(0xFFE2E8F0)),
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                            ),
                                            const SizedBox(height: 6),
                                            Text(
                                              e['name']?.toString() ?? id,
                                              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white),
                                            ),
                                            const SizedBox(height: 3),
                                            Text(
                                              e['description']?.toString() ?? theme.tagline,
                                              maxLines: 2,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(fontSize: 11.5, color: Color(0xFFCBD5E1)),
                                            ),
                                          ],
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF020617).withValues(alpha: 0.85),
                                          borderRadius: BorderRadius.circular(99),
                                          border: Border.all(color: const Color(0xFF34D399).withValues(alpha: 0.45)),
                                        ),
                                        child: Text(
                                          _formatBytes(quota),
                                          style: const TextStyle(fontSize: 11, fontFamily: 'monospace', fontWeight: FontWeight.w800, color: Color(0xFF6EE7B7)),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 12),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text('${_formatBytes(used)} utilisés', style: const TextStyle(fontSize: 11, fontFamily: 'monospace', color: Color(0xFFCBD5E1))),
                                      Text('$pct%', style: const TextStyle(fontSize: 11, fontFamily: 'monospace', color: Color(0xFFCBD5E1))),
                                    ],
                                  ),
                                  const SizedBox(height: 5),
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(99),
                                    child: LinearProgressIndicator(
                                      value: (pct.toDouble() / 100.0).clamp(0.0, 1.0),
                                      minHeight: 6,
                                      backgroundColor: const Color(0xFF020617).withValues(alpha: 0.8),
                                      valueColor: AlwaysStoppedAnimation<Color>(theme.accent),
                                    ),
                                  ),
                                  const SizedBox(height: 12),
                                  Container(
                                    width: double.infinity,
                                    padding: const EdgeInsets.symmetric(vertical: 10),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF020617).withValues(alpha: 0.82),
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(color: Colors.white12),
                                    ),
                                    alignment: Alignment.center,
                                    child: Text(
                                      'Ouvrir l’espace ($docsCount doc.)',
                                      style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: Colors.white),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildEmptyState({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    String? actionLabel,
    VoidCallback? onAction,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 32),
      decoration: BoxDecoration(
        color: const Color(0xFF0F172A),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFF1E293B)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 58,
            height: 58,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.15),
              shape: BoxShape.circle,
              border: Border.all(color: color.withValues(alpha: 0.4)),
            ),
            child: Icon(icon, color: color, size: 28),
          ),
          const SizedBox(height: 14),
          Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800, color: Colors.white)),
          const SizedBox(height: 6),
          Text(subtitle, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, color: Color(0xFF94A3B8), height: 1.45)),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 16),
            FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: color,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              onPressed: onAction,
              icon: const Icon(Icons.upload_file_rounded, size: 18),
              label: Text(actionLabel, style: const TextStyle(fontWeight: FontWeight.w800)),
            ),
          ],
        ],
      ),
    );
  }
}
