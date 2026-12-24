// VESSELS — Annotations, Highlights, Notes & Bookmark Persistence (matching original Android engine)

const STORAGE_KEY = 'vessels_annotations_v1';

export class AnnotationsStore {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          highlights: parsed.highlights || {},
          notes: parsed.notes || {},
          bookmarks: parsed.bookmarks || [],
          lastPos: parsed.lastPos || null,
        };
      }
    } catch { /* ignore storage errors */ }
    return { highlights: {}, notes: {}, bookmarks: [], lastPos: null };
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch { /* ignore quota errors */ }
  }

  _key(chId, pIdx) {
    return `${chId}:${pIdx}`;
  }

  isHighlighted(chId, pIdx) {
    return Boolean(this.data.highlights[this._key(chId, pIdx)]);
  }

  toggleHighlight(chId, pIdx) {
    const k = this._key(chId, pIdx);
    if (this.data.highlights[k]) {
      delete this.data.highlights[k];
      this._save();
      return false;
    }
    this.data.highlights[k] = Date.now();
    this._save();
    return true;
  }

  getNote(chId, pIdx) {
    return this.data.notes[this._key(chId, pIdx)] || '';
  }

  setNote(chId, pIdx, text) {
    const k = this._key(chId, pIdx);
    const trimmed = text.trim();
    if (!trimmed) {
      delete this.data.notes[k];
    } else {
      this.data.notes[k] = trimmed;
    }
    this._save();
  }

  isBookmarked(chId) {
    return this.data.bookmarks.includes(chId);
  }

  toggleBookmark(chId) {
    const idx = this.data.bookmarks.indexOf(chId);
    let active;
    if (idx >= 0) {
      this.data.bookmarks.splice(idx, 1);
      active = false;
    } else {
      this.data.bookmarks.push(chId);
      active = true;
    }
    this._save();
    return active;
  }

  setLastPosition(chId, pIdx = 0) {
    this.data.lastPos = { chId, pIdx, ts: Date.now() };
    this._save();
  }

  getLastPosition() {
    return this.data.lastPos;
  }

  getTotalCount() {
    return Object.keys(this.data.highlights).length
      + Object.keys(this.data.notes).length
      + this.data.bookmarks.length;
  }

  listAll(chapters) {
    const items = [];
    const byId = new Map(chapters.map((c) => [c.id, c]));

    for (const chId of this.data.bookmarks) {
      const ch = byId.get(chId);
      if (ch) {
        items.push({
          kind: 'bookmark',
          chId,
          pIdx: 0,
          chapterTitle: ch.title.replace(/\n/g, ' — '),
          pageLabel: ch.pageLabel,
          excerpt: 'Saved Chapter Bookmark Ribbon',
          note: '',
        });
      }
    }

    const keys = new Set([...Object.keys(this.data.highlights), ...Object.keys(this.data.notes)]);
    for (const k of keys) {
      const [cStr, pStr] = k.split(':');
      const chId = Number(cStr);
      const pIdx = Number(pStr);
      const ch = byId.get(chId);
      if (!ch || !ch.paragraphs[pIdx]) continue;
      const fullText = ch.paragraphs[pIdx].map((s) => s.t).join('').replace(/\n/g, ' ').trim();
      items.push({
        kind: this.data.notes[k] ? 'note' : 'highlight',
        chId,
        pIdx,
        chapterTitle: ch.title.replace(/\n/g, ' — '),
        pageLabel: ch.pageLabel,
        excerpt: fullText.length > 180 ? `${fullText.slice(0, 177)}…` : fullText,
        note: this.data.notes[k] || '',
        highlighted: Boolean(this.data.highlights[k]),
      });
    }
    return items;
  }
}
