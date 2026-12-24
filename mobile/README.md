# VESSELS Storyboard & 16-Bit RPG — Android Mobile App

A standalone, **100% offline native Android APK** (`com.devil.vessels.storyboard`) packaging the complete unabridged 27-chapter animated manga storyboard book, multi-panel comic grid, playable 5-map top-down 16-bit RPG open world, and all **215.4 minutes** of expressive female neural voice narration (`en-IN-NeerjaExpressiveNeural`).

Installs cleanly **alongside** the original Kotlin/Jetpack Compose e-reader (`com.devil.vessels` in `../app/`).

## Download

Grab the signed, installable APK directly from [`mobile/release/vessels-storyboard-rpg-android.apk`](release/vessels-storyboard-rpg-android.apk) (`~87 MB`, 100% offline — matches the repository's `app/release/app-release.apk` convention).

## Architecture

- **`MainActivity.java`**: Fullscreen obsidian dark hardware-accelerated `WebView` with edge-to-edge system bars, `FLAG_KEEP_SCREEN_ON`, persistent `localStorage` for highlights/notes/bookmarks/resume position, portrait & landscape support, and smart hardware Back button handling (closes open dialogs/RPG dialogue or returns to cover before exiting).
- **`AssetHttpServer.java`**: Embedded loopback HTTP/1.1 server on `127.0.0.1:0` with full **Byte-Range (`206 Partial Content`)** streaming straight from uncompressed APK assets (`AssetManager.openFd()`), enabling instant zero-copy seeking across all 27 MP3 chapters, `bg_music.ogg`, ES modules, and WebP manga plates completely offline.
- **Zero Duplicate Assets in Git**: `build_apk.sh` packages `../web/` directly at build time.

## Rebuild Locally

Requires OpenJDK 11+ and Android SDK (`ANDROID_HOME`, platform `android-35`, build-tools `35.0.0`):

```bash
bash mobile/build_apk.sh
```

Output: `mobile/build/vessels-storyboard-rpg-android.apk`
