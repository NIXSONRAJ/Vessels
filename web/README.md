# VESSELS — 16-Bit Animated Graphic Storyboard Book & Top-Down RPG

An interactive, unabridged **2D animated graphic storyboard book**, **multi-panel manga reader**, **playable 16-bit top-down tile-based RPG open world**, and **expressive female-narrated horror audiobook** adapting the full 27-chapter novella from this repository (`app/src/main/java/com/devil/vessels/StoryContent.kt` — **26,585 words verbatim**, zero omissions).

## Features

- **100% Unabridged Manuscript (`data/story.json`)**: All 27 sections (`TITLE PAGE` through `PROLOGUE`, `Chapters 1–11`, all Five Sins, `The Devil`, `What Shiny Remembered`, `The Hole in the Garden`, `EPILOGUE`, `ABOUT THE AUTHOR`, and `ACKNOWLEDGEMENTS`) with bold and italic formatting preserved identically.
- **Three Synchronized, Mobile-Responsive Modes**:
  1. **Storybook**: Split screen pairing a live animated 16-bit pixel-art manga storyboard canvas with the full interactive verbatim book page. Adapts cleanly to **phone portrait** (collapsible storyboard panel via `Hide Art` / `Show Art`, 0px horizontal overflow) and **phone landscape** (side-by-side two-page open graphic novel spread).
  2. **Manga Grid**: Multi-panel graphic-novel spread with dynamic panel layouts, animated splash plates, SFX lettering, and click-to-narrate panels.
  3. **Open World RPG**: Playable top-down tile-based RPG across 5 connected maps (**Harrington House**, **Garden & Basement**, **Varadan Estate**, **Nick's Apartment**, and **The Mirror World**), 7 selectable characters (`Nick`, `Shiny`, `Jane`, `Max`, `Kevin`, `Ethan`, `Cath`), **autonomous story-aware patrolling NPCs** with player-tracking & contextual floating thought bubbles, 14°C cold breath puffs, lantern moths, ceiling leaks, dynamic Story Hour phase dial, **Game Boy handheld shell** in phone portrait (D-pad, angled `MAP`/`HOUR` pills, round `B`/`A` buttons), and **PPSSPP fullscreen widescreen handheld** in phone landscape (translucent PSP D-pad + `△`/`○`/`□`/`×` action diamond).
- **Full-Cast Multi-Voice Neural Narration (`src/audio.js` + `assets/audio/narration/`)**:
  - **27/27 chapters (219.4 min)** split into inline narrator vs. character dialogue turns: `en-IN-NeerjaExpressiveNeural` narrator + distinct voices for **Nick**, **Shiny**, **Jane**, **Max**, **Kevin**, **Ethan**, **Cath**, **The Demon**, **The Devil**, and **EVP Child Voice**, with live speaker portrait switching in the narration bar.
  - **Live Web Audio API FX & Spatial Open-World Ambience**: Haunted reverb/low-pass for Devil/Demon/Mirror passages, plus interior/exterior cyclone rain & wind howl, lightning-synced thunder, surface-specific footsteps (wood/tile/stone/mud/water/mirror), proximity Geo-K2 clicks, Mirror World drone, distant Hole weeping, dripping leaks, and proximity heartbeat near possessed Shiny/Demon.
  - **Original Atmospheric Score & Foley**: Uses the repository's original `bg_music.ogg` (auto-ducked while narrating) and `page_turn.mp3`.
- **Original Reader Features Preserved**: Blood-red paragraph highlights, inline notes, top-right drop bookmark ribbon, Deep Navigator drawer with Precision Jump, Dark/Sepia/Light themes, Classic/Modern/Dossier typography, and 3px chapter progress mini-scrubber.

## Running Locally

```bash
cd web
python3 -m http.server 4173
```

Open `http://localhost:4173` in a modern browser (headphones and Dark Mode recommended).

## Regenerating Narration With Another Accent

```bash
pip install edge-tts
python3 web/tools/generate_narration.py --voice en-US-AriaNeural --force
```
