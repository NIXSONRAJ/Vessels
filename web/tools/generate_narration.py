#!/usr/bin/env python3
"""
VESSELS — Expressive Female Neural Voice Narration Generator

Reads web/data/story.json (all 27 chapters, 1,104 paragraphs, 26,585 words verbatim)
and synthesizes chapter-by-chapter MP3 narration with paragraph-level prosody modulation
(rate, pitch, dramatic breath pauses, character tone tags, and FX cues for live Web Audio).

Default voice: en-IN-NeerjaExpressiveNeural (natural expressive female voice fitting
the South Indian setting of VESSELS). Also works with en-US-AriaNeural, en-US-AvaNeural,
en-IE-EmilyNeural, en-AU-NatashaNeural, en-GB-HollieNeural, etc.

Usage:
    pip install edge-tts
    python3 web/tools/generate_narration.py --voice en-IN-NeerjaExpressiveNeural --concurrency 10
    python3 web/tools/generate_narration.py --chapters 4 5   # specific chapters only
"""
import argparse
import asyncio
import json
import re
import sys
import time
from pathlib import Path

import edge_tts

# Exact 144-byte MPEG-2 Layer III silent frame (24 kHz, 48 kbps, mono, 24 ms per frame)
# Header fff364c4 = sync + MPEG2 + L3 + no CRC + 48kbps + 24kHz + no pad + mono
SILENT_FRAME_24MS = b"\xff\xf3\x64\xc4" + (b"\x00" * 140)
BYTES_PER_SEC = 6000.0  # 48 kbps CBR


def make_silence(seconds: float) -> tuple[bytes, float]:
    frames = max(1, round(seconds / 0.024))
    return SILENT_FRAME_24MS * frames, frames * 0.024


def classify_paragraph(chapter_id: int, p_idx: int, total_p: int, segments: list[dict]) -> dict:
    """Compute expressive voice modulation & live Web Audio FX tag for a paragraph."""
    raw = "".join(s.get("t", "") for s in segments).replace("\n", " ").strip()
    low = raw.lower()
    is_all_italic = all(s.get("i") or not s.get("t", "").strip() for s in segments)
    is_all_bold = all(s.get("b") or not s.get("t", "").strip() for s in segments)

    rate = "-8%"
    pitch = "-2Hz"
    fx = "narrator"
    pause_after = 0.42
    mood = "dread"

    # Timestamps & dossier headers (e.g., "5:09 AM. His apartment.")
    if re.match(r"^\d{1,2}:\d{2}\s*(AM|PM)", raw) or (is_all_bold and len(raw) < 70):
        return {"rate": "-13%", "pitch": "-4Hz", "fx": "timestamp", "pause_after": 0.78, "mood": "timestamp"}

    # The Devil speaking in Mirror World / Kitchen (Ch 21)
    if chapter_id == 21 and (
        "the devil said" in low
        or "you are the one who opened" in low
        or "you know what i am" in low
        or "you are offering something" in low
        or "yes, the devil" in low
        or low.startswith("come,")
        or low.startswith("good,")
        or "most honest thing i have heard" in low
        or "is not heroism" in low
    ):
        return {"rate": "-20%", "pitch": "-15Hz", "fx": "devil", "pause_after": 0.90, "mood": "devil"}

    # Demon speaking through Shiny's voice / thoughts
    if (
        "two to go in the first hour" in low
        or "next vessel for the next death" in low
        or "five before sunrise" in low
        or "through shiny's voice" in low
        or "the demon thought" in low
        or ("a soul" in low and "for the gate to close" in low)
    ):
        return {"rate": "-16%", "pitch": "-12Hz", "fx": "demon", "pause_after": 0.85, "mood": "demon"}

    # Possessed vessel beats
    if chapter_id in (16, 17, 18, 20) and ("behind shiny's eyes" in low or "shiny looked at him" in low or "shiny's hands" in low):
        rate, pitch, fx, mood, pause_after = "-14%", "-7Hz", "vessel", "vessel", 0.68
    elif "by the edge of a ruined well" in low or "in the pitch-black darkness" in low or "when it strikes twelve" in low:
        rate, pitch, fx, mood, pause_after = "-16%", "-6Hz", "whisper", "rhyme", 0.95
    elif is_all_italic and len(raw) < 260:
        rate, pitch, fx, mood, pause_after = "-12%", "-4Hz", "thought", "thought", 0.62
    elif '"' in raw:
        # Character dialogue color modulation
        if "jane" in low:
            rate, pitch, mood, fx = "-11%", "-5Hz", "jane", "dialogue"
        elif "shiny" in low:
            rate, pitch, mood, fx = "-5%", "+2Hz", "shiny", "dialogue"
        elif "ethan" in low:
            rate, pitch, mood, fx = "+2%", "+1Hz", "ethan", "dialogue"
        elif "max" in low:
            rate, pitch, mood, fx = "-10%", "-9Hz", "max", "dialogue"
        elif "kevin" in low:
            rate, pitch, mood, fx = "-7%", "-6Hz", "kevin", "dialogue"
        elif "cath" in low:
            rate, pitch, mood, fx = "-4%", "+3Hz", "cath", "dialogue"
        elif "nick" in low:
            rate, pitch, mood, fx = "-8%", "-7Hz", "nick", "dialogue"
        else:
            rate, pitch, mood, fx = "-6%", "-1Hz", "dialogue", "dialogue"
        pause_after = 0.48

    # Short chilling punchline beats
    if len(raw) <= 42 and fx in ("narrator", "thought"):
        rate = "-14%"
        pitch = "-5Hz"
        pause_after = 0.66
        mood = "reveal"

    # Climax / death / scream beats
    if any(k in low for k in ["screamed", "shattered", "died", "dead", "she jumped", "earth closed", "blood", "maxing out", "7.2"]):
        pause_after = max(pause_after, 0.72)

    # Opening / closing chapter resonance
    if p_idx == 0:
        pause_after = max(pause_after, 0.65)
    elif p_idx == total_p - 1:
        rate = "-15%"
        pitch = "-6Hz"
        pause_after = 1.15
        mood = "ending"

    return {"rate": rate, "pitch": pitch, "fx": fx, "pause_after": pause_after, "mood": mood}


def clean_text_for_tts(raw: str) -> str:
    txt = raw.replace("\n", " ... ")
    # Expand TOC dot leaders smoothly so narrator reads titles cleanly without saying "dot dot dot"
    txt = re.sub(r"\.{4,}", ", page ", txt)
    txt = re.sub(r"\s+—\s+", " — ", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


async def synth_paragraph(sem: asyncio.Semaphore, text: str, voice: str, rate: str, pitch: str, retries: int = 4) -> bytes:
    if not text or not re.search(r"[A-Za-z0-9]", text):
        return b""
    async with sem:
        last_err = None
        for attempt in range(retries):
            try:
                comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
                buf = bytearray()
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        buf.extend(chunk["data"])
                if buf:
                    # Trim any trailing non-aligned junk? edge-tts emits clean CBR frames
                    return bytes(buf)
                raise RuntimeError("Empty audio buffer")
            except Exception as e:
                last_err = e
                await asyncio.sleep(1.2 * (attempt + 1))
        raise RuntimeError(f"Failed after {retries} retries for '{text[:40]}...': {last_err}")


async def generate_chapter(ch: dict, out_dir: Path, voice: str, sem: asyncio.Semaphore, force: bool = False) -> dict:
    cid = ch["id"]
    mp3_path = out_dir / f"ch_{cid:02d}.mp3"
    cue_path = out_dir / f"ch_{cid:02d}.json"
    if not force and mp3_path.exists() and cue_path.exists() and mp3_path.stat().st_size > 1000:
        meta = json.loads(cue_path.read_text(encoding="utf-8"))
        return {"id": cid, "cached": True, "duration": meta["duration"], "bytes": mp3_path.stat().st_size}

    t0 = time.time()
    title_text = ch["title"].replace("\n", ". ").strip()
    paragraphs = ch["paragraphs"]

    # Kick off title + all paragraphs concurrently bounded by semaphore
    tasks = [synth_paragraph(sem, clean_text_for_tts(title_text), voice, "-14%", "-4Hz")]
    specs = []
    for p_idx, segs in enumerate(paragraphs):
        raw = "".join(s.get("t", "") for s in segs).strip()
        tts_txt = clean_text_for_tts(raw)
        spec = classify_paragraph(cid, p_idx, len(paragraphs), segs)
        specs.append(spec)
        tasks.append(synth_paragraph(sem, tts_txt, voice, spec["rate"], spec["pitch"]))

    results = await asyncio.gather(*tasks)

    chunks = []
    cursor_s = 0.0

    # Title card audio
    title_buf = results[0]
    if title_buf:
        chunks.append(title_buf)
        cursor_s += len(title_buf) / BYTES_PER_SEC
        sil, sil_s = make_silence(0.85)
        chunks.append(sil)
        cursor_s += sil_s

    cues = []
    for p_idx, (buf, spec) in enumerate(zip(results[1:], specs)):
        start_s = round(cursor_s, 3)
        if buf:
            chunks.append(buf)
            cursor_s += len(buf) / BYTES_PER_SEC
        end_s = round(cursor_s, 3)
        cues.append({
            "p": p_idx,
            "start": start_s,
            "end": end_s,
            "fx": spec["fx"],
            "mood": spec["mood"],
            "rate": spec["rate"],
            "pitch": spec["pitch"],
        })
        if buf:
            sil, sil_s = make_silence(spec["pause_after"])
            chunks.append(sil)
            cursor_s += sil_s

    final_bytes = b"".join(chunks)
    mp3_path.write_bytes(final_bytes)
    meta = {
        "id": cid,
        "title": ch["title"],
        "voice": voice,
        "duration": round(cursor_s, 3),
        "bytes": len(final_bytes),
        "cues": cues,
    }
    cue_path.write_text(json.dumps(meta, separators=(",", ":")), encoding="utf-8")
    elapsed = time.time() - t0
    print(f"[ch_{cid:02d}] {len(paragraphs):3d}p | {cursor_s:6.1f}s | {len(final_bytes)//1024:4d} KB | {elapsed:5.1f}s | {ch['title'].splitlines()[0][:36]}", flush=True)
    return {"id": cid, "cached": False, "duration": meta["duration"], "bytes": len(final_bytes)}


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default="en-IN-NeerjaExpressiveNeural")
    parser.add_argument("--concurrency", type=int, default=12)
    parser.add_argument("--chapters", type=int, nargs="*", default=None)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    story = json.loads((root / "data/story.json").read_text(encoding="utf-8"))
    out_dir = root / "assets/audio/narration"
    out_dir.mkdir(parents=True, exist_ok=True)

    targets = story["chapters"]
    if args.chapters is not None:
        want = set(args.chapters)
        targets = [c for c in targets if c["id"] in want]

    sem = asyncio.Semaphore(args.concurrency)
    manifest_items = []
    t_all = time.time()
    for ch in targets:
        res = await generate_chapter(ch, out_dir, args.voice, sem, force=args.force)
        manifest_items.append(res)

    # Rebuild full manifest from all existing cue json files
    all_meta = {}
    for p in sorted(out_dir.glob("ch_*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        all_meta[str(d["id"])] = {
            "audio": f"assets/audio/narration/ch_{d['id']:02d}.mp3",
            "cues": f"assets/audio/narration/ch_{d['id']:02d}.json",
            "duration": d["duration"],
            "bytes": d["bytes"],
            "voice": d["voice"],
        }
    manifest = {"voice": args.voice, "chapters": all_meta}
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    tot_s = sum(m["duration"] for m in all_meta.values())
    tot_mb = sum(m["bytes"] for m in all_meta.values()) / (1024 * 1024)
    print(f"DONE in {time.time()-t_all:.1f}s! {len(all_meta)} chapters | {tot_s/60:.1f} min total | {tot_mb:.1f} MB", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
