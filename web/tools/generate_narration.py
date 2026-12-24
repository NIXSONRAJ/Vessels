#!/usr/bin/env python3
"""
VESSELS — Multi-Voice Full-Cast Neural Narration Generator

Reads web/data/story.json (all 27 chapters, 1,104 paragraphs, 26,585 words verbatim).
Splits paragraphs into narrator vs. inline quoted character dialogue spans so:
  - Narrator speaks in one cohesive chilling voice (en-IN-NeerjaExpressiveNeural)
  - Each character speaks their own quoted lines in their OWN distinct neural voice:
      Nick   -> en-IN-PrabhatNeural
      Shiny  -> en-GB-HollieNeural   (Demon/Possessed -> slowed/lowered w/ fx='demon')
      Jane   -> en-IE-EmilyNeural
      Max    -> en-GB-OliverNeural
      Kevin  -> en-US-AndrewNeural
      Ethan  -> en-US-BrianNeural
      Cath   -> en-US-AvaNeural
      Devil  -> en-US-ChristopherNeural (-22%, -18Hz, fx='devil')
  - Emits exact sub-paragraph speaker spans + paragraph boundaries in ch_XX.json
    so the UI updates the active character name badge & sprite highlight live as
    each voice swaps inside the exact same paragraph!

Usage:
    python3 web/tools/generate_narration.py --concurrency 14 --force
    python3 web/tools/generate_narration.py --dry-run --chapters 14 21
"""
import argparse
import asyncio
import json
import re
import time
from pathlib import Path

import edge_tts

# Exact 144-byte MPEG-2 Layer III silent frame (24 kHz, 48 kbps, mono, 24 ms/frame)
SILENT_FRAME_24MS = b"\xff\xf3\x64\xc4" + (b"\x00" * 140)
BYTES_PER_SEC = 6000.0

CAST = {
    "narrator": {"voice": "en-IN-NeerjaExpressiveNeural", "rate": "-8%",  "pitch": "-2Hz",  "label": "NARRATOR",         "fx": "narrator"},
    "nick":     {"voice": "en-IN-PrabhatNeural",          "rate": "-4%",  "pitch": "-4Hz",  "label": "NICK MERCER",      "fx": "dialogue"},
    "shiny":    {"voice": "en-GB-HollieNeural",           "rate": "-4%",  "pitch": "+0Hz",  "label": "SHINY MAGDELENE",  "fx": "dialogue"},
    "jane":     {"voice": "en-IE-EmilyNeural",            "rate": "-11%", "pitch": "-4Hz",  "label": "JANE HARRINGTON",  "fx": "dialogue"},
    "max":      {"voice": "en-GB-OliverNeural",           "rate": "-9%",  "pitch": "-6Hz",  "label": "MAX HARRINGTON",   "fx": "dialogue"},
    "kevin":    {"voice": "en-US-AndrewNeural",           "rate": "-6%",  "pitch": "-4Hz",  "label": "KEVIN SHELBY",     "fx": "dialogue"},
    "ethan":    {"voice": "en-US-BrianNeural",            "rate": "+3%",  "pitch": "+1Hz",  "label": "ETHAN GOODMAN",    "fx": "dialogue"},
    "cath":     {"voice": "en-US-AvaNeural",              "rate": "-3%",  "pitch": "+1Hz",  "label": "CATH VALENTINE",   "fx": "dialogue"},
    "devil":    {"voice": "en-US-ChristopherNeural",      "rate": "-20%", "pitch": "-16Hz", "label": "THE DEVIL",        "fx": "devil"},
    "demon":    {"voice": "en-GB-HollieNeural",           "rate": "-16%", "pitch": "-14Hz", "label": "THE DEMON",        "fx": "demon"},
    "child":    {"voice": "en-US-AnaNeural",              "rate": "-12%", "pitch": "+2Hz",  "label": "EVP · CHILD VOICE","fx": "whisper"},
}

CHAR_NAMES = ("nick", "shiny", "jane", "max", "kevin", "ethan", "cath", "demon", "devil")
SPEECH_VERB_RE = r"(?:said|asked|replied|whispered|murmured|confirmed|answered|called|shouted|cried|yelled|told|spoke|breathed|gasped|stopped|continued|added)"


def make_silence(seconds: float) -> tuple[bytes, float]:
    frames = max(1, round(seconds / 0.024))
    return SILENT_FRAME_24MS * frames, frames * 0.024


def clean_text_for_tts(raw: str) -> str:
    txt = raw.replace("\n", " ... ")
    txt = re.sub(r"\.{4,}", ", page ", txt)
    txt = txt.replace("\u201c", '"').replace("\u201d", '"')
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def _gender_of(spk: str | None) -> str | None:
    if spk in ("shiny", "jane", "cath", "child"):
        return "f"
    if spk in ("nick", "max", "kevin", "ethan", "devil"):
        return "m"
    return None


def detect_speaker(after: str, before: str, pre: str, whole_low: str, chapter_id: int, para_spk: str | None, prev_speaker: str | None, last_m: str | None, last_f: str | None) -> str:
    """Attribute a quoted dialogue span accurately to its speaking character."""
    after_low = after[:80].lower()
    before_low = before[-110:].lower()
    pre_low = pre.lower().strip()

    # 1. Explicit attribution RIGHT AFTER quote: '"..." Nick said.' / '"..." the devil said.'
    m_after = re.search(rf"\b({'|'.join(CHAR_NAMES)})\b(?:\s+\w+){{0,3}}\s+{SPEECH_VERB_RE}", after_low)
    if m_after:
        return m_after.group(1)
    m_after2 = re.search(rf"{SPEECH_VERB_RE}\s+(?:the\s+)?({'|'.join(CHAR_NAMES)})\b", after_low[:60])
    if m_after2:
        return m_after2.group(1)
    m_after3 = re.match(rf"^[\s,;—\-]*({'|'.join(CHAR_NAMES)})\b", after_low[:30])
    if m_after3 and not re.match(rf"^[\s,;—\-]*({'|'.join(CHAR_NAMES)})\b\s+(?:looked|turned|watched|stared|stepped|walked|was|sat)", after_low[:60]):
        return m_after3.group(1)

    # 2. Explicit attribution with speech verb/colon right before quote: 'Max said: "..."'
    m_before = re.findall(rf"\b({'|'.join(CHAR_NAMES)})\b(?:\s+\w+){{0,4}}\s*(?:{SPEECH_VERB_RE}|:)", pre_low)
    if m_before:
        return m_before[-1]

    # 3. Same-paragraph continuation! ("..." Jane said. She looked at Nick. "And you opened it.")
    if para_spk and para_spk in CHAR_NAMES:
        # Only switch away if `pre` clearly starts with a DIFFERENT named character acting as subject
        m_subj = re.match(rf"^(?:then\s+|but\s+|and\s+)?({'|'.join(CHAR_NAMES)})\b", pre_low)
        if m_subj and m_subj.group(1) != para_spk:
            return m_subj.group(1)
        if re.match(r"^(?:she)\b", pre_low) and _gender_of(para_spk) == "f":
            return para_spk
        if re.match(r"^(?:he)\b", pre_low) and _gender_of(para_spk) == "m":
            return para_spk
        if pre_low.startswith("it looked") and chapter_id == 21 and "shiny" in whole_low:
            return "demon"
        return para_spk

    # 4. Special story moments
    if chapter_id == 21:
        if "through shiny" in whole_low or "the demon said" in after_low or "it said" in after_low:
            return "demon"
        if "the devil said" in after_low:
            return "devil"
    if chapter_id == 17 and "not your fault" in whole_low:
        return "child"
    if chapter_id == 14 and "i completed the symbol" in whole_low:
        return "nick"
    if "by the edge of a ruined well" in whole_low or "in the pitch-black darkness" in whole_low or "when it strikes twelve" in whole_low:
        return "narrator"
    if "inconsistent with any single-perpetrator" in whole_low or "challenge to my professional" in whole_low:
        return "max"

    # 5. Subject pronoun immediately after or before quote (e.g. '"I completed the symbol," he stopped.')
    if re.match(r"^[,\s—\-]*she\b", after_low) and last_f:
        return last_f
    if re.match(r"^[,\s—\-]*he\b", after_low) and last_m:
        return last_m
    if re.match(r"^[,\s—\-]*it\s+said\b", after_low):
        return "demon"

    # 6. Explicit subject in previous line context when no attribution verb after quote
    m_sub_pre = re.match(rf"^(?:then\s+)?({'|'.join(CHAR_NAMES)})\b", pre_low)
    if m_sub_pre:
        return m_sub_pre.group(1)

    # 7. Fall back to single unique name near quote or gendered memory
    nearby = (before_low[-50:] + " " + after_low[:50])
    found = [n for n in CHAR_NAMES if re.search(rf"\b{n}\b", nearby)]
    if len(found) == 1:
        return found[0]
    if "mrs. harrington" in nearby:
        return "jane"
    if "papa," in whole_low:
        return "child"
    if prev_speaker and prev_speaker in CHAR_NAMES:
        return prev_speaker
    return "narrator"


def split_paragraph_into_turns(chapter_id: int, p_idx: int, total_p: int, segs: list[dict], prev_speaker: str | None, last_m: str | None, last_f: str | None) -> tuple[list[dict], str | None, str | None, str | None]:
    """Return (turns, prev_speaker, last_m, last_f)."""
    raw = "".join(s.get("t", "") for s in segs).strip()
    clean = clean_text_for_tts(raw)
    if not clean or not re.search(r"[A-Za-z0-9]", clean):
        return [], prev_speaker, last_m, last_f

    low = clean.lower()
    is_all_italic = all(s.get("i") or not s.get("t", "").strip() for s in segs)
    is_all_bold = all(s.get("b") or not s.get("t", "").strip() for s in segs)

    # Update gender memory from plain narrative mentions of named characters!
    for nm in re.findall(rf"\b({'|'.join(CHAR_NAMES)})\b", low):
        if _gender_of(nm) == "m":
            last_m = nm
        elif _gender_of(nm) == "f":
            last_f = nm

    # Timestamps & dossier headers
    if re.match(r"^\d{1,2}:\d{2}\s*(AM|PM)", clean) or (is_all_bold and len(clean) < 70):
        return [{
            "text": clean, "speaker": "narrator", "voice": CAST["narrator"]["voice"],
            "rate": "-13%", "pitch": "-4Hz", "fx": "timestamp", "mood": "timestamp",
            "label": "DOSSIER TIMESTAMP", "pause_after": 0.72,
        }], prev_speaker, last_m, last_f

    # Special unquoted Devil lines in Ch 21
    if chapter_id == 21 and (
        low.startswith("you are the one who opened")
        or low.startswith("you know what i am")
        or low.startswith("you are offering something")
        or low.startswith("you know, the devil said")
        or low.startswith("that is the most honest thing")
        or low.startswith("come, the devil said")
        or low.startswith("good, the devil said")
        or low.startswith("yes, the devil said")
    ):
        m_say = re.match(r'^([^,]+),\s*(the devil said[^.]*\.)\s*(.*)$', clean, re.I)
        if m_say:
            d1, tag, rest = m_say.group(1), m_say.group(2), m_say.group(3).strip()
            turns = [
                {"text": d1, "speaker": "devil", **CAST["devil"], "mood": "devil", "pause_after": 0.16},
                {"text": tag, "speaker": "narrator", **CAST["narrator"], "rate": "-12%", "mood": "narrator", "pause_after": 0.28},
            ]
            if rest:
                turns.append({"text": rest, "speaker": "devil", **CAST["devil"], "mood": "devil", "pause_after": 0.75})
            return turns, "devil", "devil", last_f
        return [{"text": clean, "speaker": "devil", **CAST["devil"], "mood": "devil", "pause_after": 0.85}], "devil", "devil", last_f

    # Unquoted Demon thought / EVP lines
    if "two to go in the first hour" in low or "next vessel for the next death" in low or "five before sunrise" in low:
        return [{"text": clean, "speaker": "demon", **CAST["demon"], "mood": "demon", "pause_after": 0.82}], "demon", last_m, last_f

    # Folklore rhymes
    if "by the edge of a ruined well" in low or "in the pitch-black darkness" in low or "when it strikes twelve" in low:
        return [{
            "text": clean, "speaker": "narrator", "voice": CAST["narrator"]["voice"],
            "rate": "-16%", "pitch": "-6Hz", "fx": "whisper", "mood": "rhyme",
            "label": "FOLK WARNING", "pause_after": 0.90,
        }], prev_speaker, last_m, last_f

    # Quoted dialogue -> split into alternating narrator & character voice turns!
    if '"' in clean:
        turns = []
        last_pos = 0
        para_spk = None
        last_spk = prev_speaker
        # Track gender right up to the quote using chapter-level memory
        m_mem, f_mem = last_m, last_f
        # Override m_mem if Nick is the explicit subject at start of line
        if re.match(r"^(?:then\s+)?nick\b", low):
            m_mem = "nick"
        for m in re.finditer(r'"([^"]+)"', clean):
            q_start, q_end = m.span()
            q_text = m.group(1).strip()
            pre = clean[last_pos:q_start].strip()
            before_ctx = clean[:q_start]
            after_ctx = clean[q_end:]

            if pre and re.search(r"[A-Za-z0-9]", pre):
                turns.append({
                    "text": pre, "speaker": "narrator", **CAST["narrator"],
                    "mood": "narrator", "pause_after": 0.14,
                })

            if len(q_text) >= 1 and re.search(r"[A-Za-z0-9]", q_text):
                spk = detect_speaker(after_ctx, before_ctx, pre, low, chapter_id, para_spk, last_spk, m_mem, f_mem)
                if spk == "shiny" and chapter_id == 21 and ("through shiny" in low or "a soul" in low):
                    spk = "demon"
                profile = dict(CAST.get(spk, CAST["narrator"]))
                if spk == "shiny" and chapter_id in (16, 17, 18, 20) and any(k in low for k in ("tea", "glass", "still", "quiet", "door")):
                    profile["rate"] = "-8%"
                    profile["pitch"] = "-3Hz"
                turns.append({
                    "text": q_text, "speaker": spk,
                    "voice": profile["voice"], "rate": profile["rate"], "pitch": profile["pitch"],
                    "fx": profile["fx"], "label": profile["label"],
                    "mood": spk if spk != "narrator" else "dialogue",
                    "pause_after": 0.16,
                })
                if spk in CHAR_NAMES:
                    para_spk = spk
                    last_spk = spk
                    if _gender_of(spk) == "m":
                        m_mem = spk
                    elif _gender_of(spk) == "f":
                        f_mem = spk
            last_pos = q_end

        tail = clean[last_pos:].strip()
        if tail and re.search(r"[A-Za-z0-9]", tail):
            turns.append({
                "text": tail, "speaker": "narrator", **CAST["narrator"],
                "mood": "narrator", "pause_after": 0.36,
            })
        elif turns:
            turns[-1]["pause_after"] = 0.44

        if p_idx == total_p - 1 and turns:
            turns[-1]["pause_after"] = 1.1
        if turns:
            return turns, last_spk, m_mem, f_mem

    # Plain narration paragraph
    rate, pitch, fx, mood, pause = CAST["narrator"]["rate"], CAST["narrator"]["pitch"], "narrator", "narrator", 0.40
    if is_all_italic and len(clean) < 260:
        rate, pitch, fx, mood, pause = "-12%", "-4Hz", "thought", "thought", 0.58
    elif len(clean) <= 42:
        rate, pitch, mood, pause = "-14%", "-5Hz", "reveal", 0.62
    if any(k in low for k in ["screamed", "shattered", "died", "she jumped", "earth closed", "maxing out", "7.2"]):
        pause = max(pause, 0.70)
    if p_idx == total_p - 1:
        rate, pitch, mood, pause = "-15%", "-6Hz", "ending", 1.10

    return [{
        "text": clean, "speaker": "narrator", "voice": CAST["narrator"]["voice"],
        "rate": rate, "pitch": pitch, "fx": fx, "mood": mood,
        "label": "WHISPERED THOUGHT" if mood == "thought" else "DEAD STILL" if mood == "reveal" else "FINAL ECHO" if mood == "ending" else "NARRATOR",
        "pause_after": pause,
    }], prev_speaker, last_m, last_f


FALLBACK_VOICES = {
    "en-IE-EmilyNeural": "en-US-AriaNeural",
    "en-GB-HollieNeural": "en-US-AvaNeural",
    "en-IN-NeerjaExpressiveNeural": "en-IN-NeerjaNeural",
    "en-GB-OliverNeural": "en-US-GuyNeural",
    "en-IN-PrabhatNeural": "en-US-AndrewNeural",
    "en-US-ChristopherNeural": "en-US-GuyNeural",
}


async def synth_turn(sem: asyncio.Semaphore, turn: dict, retries: int = 6) -> bytes:
    txt = turn["text"]
    if not txt or not re.search(r"[A-Za-z0-9]", txt):
        return b""
    txt = re.sub(r"^[,;:]+\s*", "", txt).strip()
    if not txt:
        return b""
    primary_voice = turn["voice"]
    alt_voice = FALLBACK_VOICES.get(primary_voice, "en-US-AriaNeural")
    async with sem:
        last_err = None
        for attempt in range(retries):
            use_voice = primary_voice if attempt < 3 else alt_voice
            try:
                comm = edge_tts.Communicate(txt, use_voice, rate=turn["rate"], pitch=turn["pitch"])
                buf = bytearray()
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        buf.extend(chunk["data"])
                if buf:
                    return bytes(buf)
                raise RuntimeError("Empty audio buffer")
            except Exception as e:
                last_err = e
                await asyncio.sleep(1.8 * (attempt + 1))
        raise RuntimeError(f"Failed ({primary_voice}/{alt_voice}) '{txt[:35]}': {last_err}")


async def generate_chapter(ch: dict, out_dir: Path, sem: asyncio.Semaphore, force: bool = False, dry_run: bool = False) -> dict:
    cid = ch["id"]
    mp3_path = out_dir / f"ch_{cid:02d}.mp3"
    cue_path = out_dir / f"ch_{cid:02d}.json"
    if not dry_run and not force and cue_path.exists() and mp3_path.exists():
        old = json.loads(cue_path.read_text(encoding="utf-8"))
        if old.get("multivoice"):
            return {"id": cid, "cached": True, "duration": old["duration"], "bytes": mp3_path.stat().st_size}

    t0 = time.time()
    title_turn = {
        "text": clean_text_for_tts(ch["title"].replace("\n", ". ")),
        "speaker": "narrator", "voice": CAST["narrator"]["voice"],
        "rate": "-14%", "pitch": "-4Hz", "fx": "timestamp", "mood": "timestamp",
        "label": "CHAPTER TITLE", "pause_after": 0.85,
    }

    para_turns = []
    prev_spk = None
    last_m = None
    last_f = None
    for p_idx, segs in enumerate(ch["paragraphs"]):
        turns, prev_spk, last_m, last_f = split_paragraph_into_turns(
            cid, p_idx, len(ch["paragraphs"]), segs, prev_spk, last_m, last_f
        )
        para_turns.append(turns)

    if dry_run:
        print(f"=== [ch_{cid:02d}] {ch['title'].splitlines()[0]} ===")
        for p_idx, turns in enumerate(para_turns):
            if any(t["speaker"] != "narrator" for t in turns):
                desc = " | ".join(f"[{t['speaker'].upper()}:{t['text'][:38]}]" for t in turns)
                print(f"  p{p_idx:02d}: {desc}")
        return {"id": cid, "cached": False, "duration": 0, "bytes": 0}

    flat_tasks = [synth_turn(sem, title_turn)]
    for turns in para_turns:
        for t in turns:
            flat_tasks.append(synth_turn(sem, t))

    results = await asyncio.gather(*flat_tasks)

    chunks = []
    cursor_s = 0.0
    title_buf = results[0]
    if title_buf:
        chunks.append(title_buf)
        cursor_s += len(title_buf) / BYTES_PER_SEC
        sil, sil_s = make_silence(0.85)
        chunks.append(sil)
        cursor_s += sil_s

    cues = []
    r_idx = 1
    cast_used = set()
    for p_idx, turns in enumerate(para_turns):
        p_start = round(cursor_s, 3)
        sub_spans = []
        primary_fx = "narrator"
        primary_mood = "narrator"
        primary_spk = "narrator"
        for t in turns:
            buf = results[r_idx]
            r_idx += 1
            s_start = round(cursor_s, 3)
            if buf:
                chunks.append(buf)
                cursor_s += len(buf) / BYTES_PER_SEC
            s_end = round(cursor_s, 3)
            sub_spans.append({
                "start": s_start,
                "end": s_end,
                "speaker": t["speaker"],
                "label": t["label"],
                "fx": t["fx"],
                "mood": t["mood"],
            })
            cast_used.add(t["speaker"])
            if t["speaker"] != "narrator" and primary_spk == "narrator":
                primary_spk = t["speaker"]
                primary_fx = t["fx"]
                primary_mood = t["mood"]
            if buf:
                sil, sil_s = make_silence(t["pause_after"])
                chunks.append(sil)
                cursor_s += sil_s
        p_end = round(cursor_s, 3)
        cues.append({
            "p": p_idx,
            "start": p_start,
            "end": p_end,
            "speaker": primary_spk,
            "fx": primary_fx,
            "mood": primary_mood,
            "spans": sub_spans,
        })

    final_bytes = b"".join(chunks)
    mp3_path.write_bytes(final_bytes)
    meta = {
        "id": cid,
        "title": ch["title"],
        "multivoice": True,
        "voice": "Multi-Cast Neural (Narrator + 8 Characters)",
        "cast": sorted(cast_used),
        "duration": round(cursor_s, 3),
        "bytes": len(final_bytes),
        "cues": cues,
    }
    cue_path.write_text(json.dumps(meta, separators=(",", ":")), encoding="utf-8")
    elapsed = time.time() - t0
    print(f"[ch_{cid:02d}] {len(para_turns):3d}p | {len(flat_tasks)-1:3d} turns | cast={len(cast_used)} | {cursor_s:6.1f}s | {len(final_bytes)//1024:4d} KB | {elapsed:4.1f}s", flush=True)
    return {"id": cid, "cached": False, "duration": meta["duration"], "bytes": len(final_bytes)}


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--concurrency", type=int, default=14)
    parser.add_argument("--chapters", type=int, nargs="*", default=None)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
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
    t_all = time.time()
    for ch in targets:
        await generate_chapter(ch, out_dir, sem, force=args.force, dry_run=args.dry_run)

    if args.dry_run:
        return

    all_meta = {}
    for p in sorted(out_dir.glob("ch_*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        all_meta[str(d["id"])] = {
            "audio": f"assets/audio/narration/ch_{d['id']:02d}.mp3",
            "cues": f"assets/audio/narration/ch_{d['id']:02d}.json",
            "duration": d["duration"],
            "bytes": d["bytes"],
            "voice": d["voice"],
            "multivoice": bool(d.get("multivoice")),
            "cast": d.get("cast", ["narrator"]),
        }
    manifest = {
        "voice": "Multi-Cast Neural (Narrator: Neerja Expressive + 8 Character Voices)",
        "multivoice": True,
        "cast": {k: {"voice": v["voice"], "label": v["label"]} for k, v in CAST.items()},
        "chapters": all_meta,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    tot_s = sum(m["duration"] for m in all_meta.values())
    tot_mb = sum(m["bytes"] for m in all_meta.values()) / (1024 * 1024)
    print(f"DONE in {time.time()-t_all:.1f}s! {len(all_meta)} multi-voice chapters | {tot_s/60:.1f} min | {tot_mb:.1f} MB", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
