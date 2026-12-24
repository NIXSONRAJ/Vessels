# VESSELS 🩸
> *A Single Night. Seven Sins. No Sunrise.*

**VESSELS** is a custom-built, interactive psychological horror novella for Android. More than just an e-reader, it is a fully immersive, cinematic application engineered to deliver a highly atmospheric storytelling experience. 

Built entirely from scratch using **Kotlin** and **Jetpack Compose**, this project abandons standard text-viewers in favor of a bespoke **Advanced Paragraph Engine**, allowing for deep reader interaction, precision navigation, and an eerie, reactive sensory environment.

> **New — Interactive Web PWA ([`web/`](web/)) & Android Mobile App v2.1.0 ([`mobile/`](mobile/)):** Experience the complete unabridged 27-chapter novella (**26,585 words verbatim**) as a **2D animated graphic storyboard book** (adapts cleanly to phone portrait & landscape two-page spread), **multi-panel manga grid**, **playable 16-bit top-down RPG open world** (**Game Boy** shell in portrait, **PPSSPP** widescreen handheld in landscape, living autonomous story-aware NPCs with thought bubbles & spatial ambience), and **full-cast multi-voice neural audio drama** (219.4 min: `en-IN-NeerjaExpressiveNeural` narrator + 8 distinct character voices with live portrait switching + Devil/Demon Web Audio FX). Installable as a **Mobile PWA** or download the standalone offline **Android APK** at [`mobile/release/vessels-storyboard-rpg-android.apk`](mobile/release/vessels-storyboard-rpg-android.apk) (installs cleanly alongside the original e-reader app). See [`web/README.md`](web/README.md) and [`mobile/README.md`](mobile/README.md).

---

## 📱 The Architecture

This application was architected to rival premium reading platforms (like Apple Books and Play Books) while maintaining a strict, minimalist, A24-film aesthetic.

### 📖 The Reading Engine
* **Advanced Paragraph Engine:** The text is not rendered as a single block. The engine parses the novella paragraph-by-paragraph, allowing for microscopic touch-targeting.
* **Dual Navigation:** Seamless edge-tapping (Tachiyomi-style) to turn pages, or physical swiping utilizing Compose `HorizontalPager`.
* **Dynamic Pagination:** The engine automatically calculates and assigns Roman Numerals (`I, II, III`) to Front/Back Matter, and standard integers to the main story.
* **The Mini-Scrubber:** A highly subtle, 3-pixel high progress bar anchored to the bottom of the screen, tracking chapter progression without cluttering the UI.

### 🩸 The Annotation Ecosystem
* **Inline Interactions:** Long-pressing any specific paragraph triggers a custom Bottom Sheet, allowing the reader to illuminate the text with a Blood Red highlight.
* **Inline Comments:** Readers can attach personal notes to specific paragraphs. A subtle chat-bubble icon permanently anchors itself to the annotated text.
* **The Apple-Style Ribbon:** Tapping the global bookmark icon triggers a fluid animation of a heavy red ribbon dropping from the top-right corner of the screen.
* **The Deep Navigator:** A centralized dashboard that serializes and stores all user thoughts and highlights via JSON. Features a **Precision Jump** button that teleports the user into the reader and auto-scrolls down to the exact paragraph they commented on.

### 🎛️ The Typographic & Sensory Suite
* **Cinematic Typography:** Dynamic settings allow the user to instantly re-render the entire book using Classic (Serif), Modern (Sans-Serif), or Dossier (Typewriter) fonts, alongside custom line-spacing and alignment controls.
* **Sensory Engine:** Powered by Android's `Media3 ExoPlayer`. Features an isolated, looping atmospheric drone and a tactile, pitch-perfect paper-swipe sound effect that only triggers on successful page snaps.
* **Haptics:** Surgical vibration feedback tied to UI interactions.

---

## 🛠️ Tech Stack

* **Language:** Kotlin
* **UI Framework:** Jetpack Compose (Material 3)
* **Media / Audio:** AndroidX Media3 (ExoPlayer)
* **Concurrency:** Kotlin Coroutines & StateFlow
* **Data Persistence:** SharedPreferences with custom JSON serialization for annotation state management.

