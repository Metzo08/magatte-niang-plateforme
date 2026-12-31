# Application Mobile GED — Écosystème Magatte Niang (Flutter Android & iOS)

## Fonctionnalités incluses
- Connexion sécurisée JWT + renouvellement automatique (`flutter_secure_storage`)
- Accès aux dossiers autorisés des 7 entités (SERMA BTP 2 To + 6 entités × 500 Go)
- Consultation & recherche documentaire plein texte
- Téléversement de fichiers (`file_picker`) et photos terrain (`image_picker` caméra)
- Téléchargement et **consultation hors-ligne** des documents enregistrés (`path_provider` + `open_filex`)
- Partage interne vers les autres entités & notifications

## Compilation Android & iOS
```bash
flutter create . --platforms=android,ios
flutter pub get
flutter build apk --release      # Android (.apk)
flutter build appbundle          # Google Play (.aab)
flutter build ipa                # iOS App Store (sur macOS)
```
