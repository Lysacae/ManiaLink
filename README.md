# ManiaLink

App bureau Windows (Electron + yt-dlp) pour télécharger des vidéos depuis une URL.

**Téléchargement :** [Releases](https://github.com/Lysacae/ManiaLink/releases)

Auteur : [Lysacae](https://github.com/Lysacae) · Discord : `lysacae`

## Installation

1. Télécharge le zip / Setup depuis la [dernière release](https://github.com/Lysacae/ManiaLink/releases/latest)
2. Lance l’installateur
3. SmartScreen → Informations complémentaires → Exécuter quand même

## Usage

1. Colle une URL → **Analyser**
2. Choisis le format → **Télécharger**
3. Suis **File** / **Historique**
4. **Paramètres** : dossier, géo/proxy, mises à jour, aide

À l’ouverture, une popup propose d’installer une nouvelle version GitHub si disponible (Installer / Plus tard). Même action via Paramètres → Vérifier les mises à jour.

Le VPN d’un navigateur (ex. Brave) ne s’applique pas à ManiaLink. Utilise un VPN système ou un proxy.

## Dev

```bash
npm install
npm run fetch-binaries
npm run make-icon
npm run dev
```

Build : `npm run dist`

## Changelog

### 1.2.2

- Nouvelle icône
- Titre de fichier modifiable avant le téléchargement
- Collage du presse-papier et bouton Analyser sur la ligne de l’URL
- Type de fichier affiché dans l’historique

### 1.2.1

- Correction de l’installation depuis la popup : l’app se fermait avant que l’installateur démarre, et ne se rouvrait pas

### 1.2.0

- Interface Bureau : barre d’outils grise, bleu système, coins droits

### 1.1.0

- Mises à jour GitHub à l’ouverture (popup Installer / Plus tard)
- Bouton « Vérifier les mises à jour » dans Paramètres
- Section Aide : GitHub Lysacae + Discord lysacae
- Auteur unique : Lysacae

### 1.0.0

- App Electron ManiaLink (FR, thème sombre)
- Connecteurs YouTube, X/Twitter, Twitch, fichier direct, générique yt-dlp
- File d’attente, historique, paramètres
- Contournement géo + proxy + cookies navigateur
- Conservation de l’URL/analyse entre onglets
- Retry auto si cookies navigateur verrouillés
- Installateur Windows + zip partageable
