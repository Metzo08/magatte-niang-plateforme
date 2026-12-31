import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:open_filex/open_filex.dart';
import '../services/ged_api_service.dart';
import 'login_screen.dart';

class HomeScreen extends StatefulWidget {
  final GedApiService api;
  final Map<String, dynamic> user;
  const HomeScreen({super.key, required this.api, required this.user});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tabIndex = 0;
  String _selectedEntity = 'serma-btp';
  String _search = '';
  bool _loading = true;

  List<dynamic> _entities = [];
  List<dynamic> _documents = [];
  List<dynamic> _notifications = [];
  List<Map<String, dynamic>> _offlineFiles = [];

  @override
  void initState() {
    super.initState();
    final ue = widget.user['entityId']?.toString();
    if (ue != null && ue.isNotEmpty) _selectedEntity = ue;
    _refresh();
  }

  Future<void> _refresh() async {
    setState(() => _loading = true);
    try {
      final offline = await widget.api.listOfflineFiles();
      final entities = await widget.api.fetchEntities();
      final docs = await widget.api.fetchDocuments(entityId: _selectedEntity, query: _search);
      final notifs = await widget.api.fetchNotifications();
      if (!mounted) return;
      setState(() {
        _offlineFiles = offline;
        _entities = entities;
        _documents = docs;
        _notifications = notifs;
      });
    } catch (_) {
      final offline = await widget.api.listOfflineFiles();
      if (mounted) setState(() => _offlineFiles = offline);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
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

  Future<void> _doUpload({required String name, String? path, Uint8List? bytes}) async {
    try {
      await widget.api.uploadFile(
        filePath: path,
        bytes: bytes,
        fileName: name,
        entityId: _selectedEntity,
        title: name,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('« $name » téléversé avec succès.')));
      _refresh();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Erreur : $e')));
    }
  }

  Future<void> _downloadOffline(Map<String, dynamic> doc) async {
    try {
      final file = await widget.api.downloadForOffline(doc);
      if (!mounted) return;
      if (file == null) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Document vérifié (stockage hors-ligne natif sur Android/iOS).')));
      } else {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Document enregistré pour consultation hors-ligne.')));
        await OpenFilex.open(file.path);
      }
      _refresh();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Erreur : $e')));
    }
  }

  Future<void> _shareDoc(Map<String, dynamic> doc) async {
    String target = 'sbs-group';
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Partage interne'),
        content: DropdownButtonFormField<String>(
          value: target,
          items: const [
            DropdownMenuItem(value: 'serma-btp', child: Text('SERMA BTP')),
            DropdownMenuItem(value: 'sbs-group', child: Text('SB-S GROUP')),
            DropdownMenuItem(value: 'sbs-industries', child: Text('SB-S INDUSTRIE')),
            DropdownMenuItem(value: 'sbs-labo', child: Text('SB-S LABO')),
            DropdownMenuItem(value: 'sbs-logistik', child: Text('SB-S LOGISTIK')),
            DropdownMenuItem(value: 'p2m', child: Text('P2M SHOWROOM')),
            DropdownMenuItem(value: 'pgt', child: Text('PGT & Direction')),
          ],
          onChanged: (v) => target = v ?? target,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Annuler')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Partager')),
        ],
      ),
    );
    if (ok == true) {
      await widget.api.shareWithEntity(doc['id'].toString(), target);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Partagé avec $target.')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('GED Écosystème Magatte Niang', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
        backgroundColor: const Color(0xFF061020),
        foregroundColor: Colors.white,
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _refresh),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await widget.api.logout();
              if (!mounted) return;
              Navigator.of(context).pushReplacement(
                MaterialPageRoute(builder: (_) => LoginScreen(api: widget.api)),
              );
            },
          ),
        ],
      ),
      floatingActionButton: _tabIndex == 0
          ? FloatingActionButton.extended(
              backgroundColor: const Color(0xFF059669),
              foregroundColor: Colors.white,
              icon: const Icon(Icons.upload_file),
              label: const Text('Déposer'),
              onPressed: () {
                showModalBottomSheet(
                  context: context,
                  builder: (_) => SafeArea(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        ListTile(
                          leading: const Icon(Icons.attach_file),
                          title: const Text('Téléverser un document (PDF, Word, Excel, DWG)'),
                          onTap: () {
                            Navigator.pop(context);
                            _uploadFromPicker();
                          },
                        ),
                        ListTile(
                          leading: const Icon(Icons.camera_alt),
                          title: const Text('Prendre une photo (chantier / pièce)'),
                          onTap: () {
                            Navigator.pop(context);
                            _uploadFromCamera();
                          },
                        ),
                      ],
                    ),
                  ),
                );
              },
            )
          : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (i) => setState(() => _tabIndex = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.folder_open), label: 'Documents'),
          NavigationDestination(icon: Icon(Icons.offline_pin), label: 'Hors-ligne'),
          NavigationDestination(icon: Icon(Icons.notifications), label: 'Alertes'),
          NavigationDestination(icon: Icon(Icons.business), label: '7 Entités'),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _tabIndex == 0
              ? Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(12),
                      child: TextField(
                        decoration: const InputDecoration(
                          prefixIcon: Icon(Icons.search),
                          hintText: 'Rechercher un document...',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        onSubmitted: (v) {
                          _search = v;
                          _refresh();
                        },
                      ),
                    ),
                    Expanded(
                      child: ListView.builder(
                        itemCount: _documents.length,
                        itemBuilder: (_, idx) {
                          final doc = Map<String, dynamic>.from(_documents[idx] as Map);
                          return ListTile(
                            leading: const Icon(Icons.description, color: Color(0xFF059669)),
                            title: Text(doc['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                            subtitle: Text('${doc['category'] ?? ''} · v${doc['current_version'] ?? 1} · ${doc['original_name'] ?? ''}'),
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                IconButton(icon: const Icon(Icons.share), onPressed: () => _shareDoc(doc)),
                                IconButton(icon: const Icon(Icons.download), onPressed: () => _downloadOffline(doc)),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                )
              : _tabIndex == 1
                  ? ListView.builder(
                      itemCount: _offlineFiles.length,
                      itemBuilder: (_, idx) {
                        final f = _offlineFiles[idx];
                        return ListTile(
                          leading: const Icon(Icons.offline_pin, color: Colors.blue),
                          title: Text(f['title'].toString()),
                          subtitle: Text('Disponible hors-ligne · ${f['entity_id']}'),
                          onTap: () => OpenFilex.open(f['local_path'].toString()),
                        );
                      },
                    )
                  : _tabIndex == 2
                      ? ListView.builder(
                          itemCount: _notifications.length,
                          itemBuilder: (_, idx) {
                            final n = Map<String, dynamic>.from(_notifications[idx] as Map);
                            return ListTile(
                              leading: const Icon(Icons.notifications_active, color: Colors.amber),
                              title: Text(n['title']?.toString() ?? ''),
                              subtitle: Text(n['body']?.toString() ?? ''),
                            );
                          },
                        )
                      : ListView.builder(
                          itemCount: _entities.length,
                          itemBuilder: (_, idx) {
                            final e = Map<String, dynamic>.from(_entities[idx] as Map);
                            return ListTile(
                              leading: const Icon(Icons.storage, color: Color(0xFF059669)),
                              title: Text(e['name']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.bold)),
                              subtitle: Text('${e['documentsCount'] ?? 0} doc. · ${e['usagePercent'] ?? 0}% utilisé'),
                              onTap: () {
                                setState(() {
                                  _selectedEntity = e['id'].toString();
                                  _tabIndex = 0;
                                });
                                _refresh();
                              },
                            );
                          },
                        ),
    );
  }
}
