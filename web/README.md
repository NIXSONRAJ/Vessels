# VESSELS — 16-Bit Animated Graphic Storyboard Book & Top-Down RPG

An interactive, unabridged **2D animated graphic storyboard book**, **multi-panel manga reader**, **playable 16-bit top-down tile-based RPG open world**, and **expressive female-narrated horror audiobook** adapting the full 27-chapter novella from this repository (`app/src/main/java/com/devil/vessels/StoryContent.kt` — **26,585 words verbatim**, zero omissions).

## Features

- **100% Unabridged Manuscript (`data/story.json`)**: All 27 sections (`TITLE PAGE` through `PROLOGUE`, `Chapters 1–11`, all Five Sins, `The Devil`, `What Shiny Remembered`, `The Hole in the Garden`, `EPILOGUE`, `ABOUT THE AUTHOR`, and `ACKNOWLEDGEMENTS`) with bold and italic formatting preserved identically.
- **Three Synchronized Modes**:
  1. **Storybook**: Split screen pairing a live animated 16-bit pixel-art manga storyboard canvas (with rain, lightning, flickering lantern cones, drifting mist, animated pixel sprites, mirror fractures, Geo-K2 waveform, and SFX bursts) with the full interactive verbatim book page.
  2. **Manga Grid**: Multi-panel graphic-novel spread with dynamic panel layouts, animated splash plates, SFX lettering, and click-to-narrate panels.
  3. **Open World RPG**: Playable top-down tile-based RPG across 5 connected maps (**Harrington House**, **Garden & Basement**, **Varadan Estate**, **Nick's Apartment**, and **The Mirror World**), 7 selectable characters (`Nick`, `Shiny`, `Jane`, `Max`, `Kevin`, `Ethan`, `Cath`), dynamic Story Hour phase dial (changing rain, darkness, bodies/blankets, wedged chair, mirror cracks, Geo-K2 readings, and possessed black eyes), WASD/Arrow/Click-to-walk/D-pad movement, and interactive hotspots with pixel portraits and verbatim story excerpts.
- **Expressive Female Voice Narration (`src/audio.js` + `assets/audio/narration/`)**:
  - Pre-synthesized **Neural Female Expressive Voice (`en-IN-NeerjaExpressiveNeural`)** across all chapters with paragraph-level prosody modulation (rate, pitch, dramatic breath pauses, character tones) and exact cue timestamps.
  - **Live Web Audio API FX**: Dynamic haunted reverb / low-pass resonance for Devil, Demon, Vessel, and Whispered Thought passages.
  - **Live Multi-Accent Fallback**: Browser Web Speech API female voice ranking with selectable accent and modulation presets.
  - **Original Atmospheric Score & Foley**: Uses the repository's original `bg_music.ogg` (auto-ducked while narrating) and `page_turn.mp3`, plus procedural Web Audio API Geo-K2 alarm, thunder, mirror crack, and heartbeat foley.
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
