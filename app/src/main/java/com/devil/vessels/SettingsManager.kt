package com.devil.vessels

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject

enum class AppTheme { DARK, LIGHT, EYE_PROTECTION }
enum class AppFont { SERIF, SANS_SERIF, TYPEWRITER }
enum class LineSpacing { TIGHT, NORMAL, RELAXED }
enum class TextAlignment { LEFT, JUSTIFY }

class SettingsManager(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("vessels_settings", Context.MODE_PRIVATE)

    // --- STANDARD PREFERENCES ---
    private val _userNameFlow = MutableStateFlow<String?>(prefs.getString("user_name", null))
    val userNameFlow: StateFlow<String?> = _userNameFlow.asStateFlow()

    private val _themeFlow = MutableStateFlow(AppTheme.valueOf(prefs.getString("theme", AppTheme.DARK.name)!!))
    val themeFlow: StateFlow<AppTheme> = _themeFlow.asStateFlow()

    private val _textSizeFlow = MutableStateFlow(prefs.getFloat("text_size_multiplier", 1.0f))
    val textSizeFlow: StateFlow<Float> = _textSizeFlow.asStateFlow()

    private val _musicEnabledFlow = MutableStateFlow(prefs.getBoolean("music_enabled", true))
    val musicEnabledFlow: StateFlow<Boolean> = _musicEnabledFlow.asStateFlow()

    private val _hapticsEnabledFlow = MutableStateFlow(prefs.getBoolean("haptics_enabled", true))
    val hapticsEnabledFlow: StateFlow<Boolean> = _hapticsEnabledFlow.asStateFlow()

    private val _fontFlow = MutableStateFlow(AppFont.valueOf(prefs.getString("font", AppFont.SERIF.name)!!))
    val fontFlow: StateFlow<AppFont> = _fontFlow.asStateFlow()

    private val _lineSpacingFlow = MutableStateFlow(LineSpacing.valueOf(prefs.getString("line_spacing", LineSpacing.NORMAL.name)!!))
    val lineSpacingFlow: StateFlow<LineSpacing> = _lineSpacingFlow.asStateFlow()

    private val _textAlignFlow = MutableStateFlow(TextAlignment.valueOf(prefs.getString("text_align", TextAlignment.LEFT.name)!!))
    val textAlignFlow: StateFlow<TextAlignment> = _textAlignFlow.asStateFlow()

    // --- PROGRESS TRACKING ---
    private val _lastReadChapterFlow = MutableStateFlow(prefs.getInt("last_read_chapter", 0))
    val lastReadChapterFlow: StateFlow<Int> = _lastReadChapterFlow.asStateFlow()

    // SETTERS
    fun setUserName(name: String) { prefs.edit { putString("user_name", name) }; _userNameFlow.value = name }
    fun setTheme(theme: AppTheme) { prefs.edit { putString("theme", theme.name) }; _themeFlow.value = theme }
    fun setTextSize(multiplier: Float) { prefs.edit { putFloat("text_size_multiplier", multiplier) }; _textSizeFlow.value = multiplier }
    fun setMusicEnabled(enabled: Boolean) { prefs.edit { putBoolean("music_enabled", enabled) }; _musicEnabledFlow.value = enabled }
    fun setHapticsEnabled(enabled: Boolean) { prefs.edit { putBoolean("haptics_enabled", enabled) }; _hapticsEnabledFlow.value = enabled }
    fun setFont(font: AppFont) { prefs.edit { putString("font", font.name) }; _fontFlow.value = font }
    fun setLineSpacing(spacing: LineSpacing) { prefs.edit { putString("line_spacing", spacing.name) }; _lineSpacingFlow.value = spacing }
    fun setTextAlign(align: TextAlignment) { prefs.edit { putString("text_align", align.name) }; _textAlignFlow.value = align }

    // SAVES THE USER's EXACT PAGE WHEN THEY SWIPE
    fun setLastReadChapter(chapterIndex: Int) {
        prefs.edit { putInt("last_read_chapter", chapterIndex) }
        _lastReadChapterFlow.value = chapterIndex
    }

    // --- PERMANENT ANNOTATION STORAGE (JSON) ---
    fun saveBookmarks(bookmarks: Set<Int>) {
        prefs.edit { putStringSet("saved_bookmarks", bookmarks.map { it.toString() }.toSet()) }
    }
    fun getBookmarks(): Set<Int> {
        return prefs.getStringSet("saved_bookmarks", emptySet())?.mapNotNull { it.toIntOrNull() }?.toSet() ?: emptySet()
    }

    fun saveHighlights(highlights: List<Highlight>) {
        val array = JSONArray()
        highlights.forEach { h ->
            val obj = JSONObject().apply {
                put("id", h.id)
                put("chapterIndex", h.chapterIndex)
                put("paragraphIndex", h.paragraphIndex)
                put("textSnippet", h.textSnippet)
            }
            array.put(obj)
        }
        prefs.edit { putString("saved_highlights", array.toString()) }
    }

    fun getHighlights(): List<Highlight> {
        val jsonString = prefs.getString("saved_highlights", "[]") ?: "[]"
        val array = JSONArray(jsonString)
        val list = mutableListOf<Highlight>()
        for (i in 0 until array.length()) {
            val obj = array.getJSONObject(i)
            list.add(Highlight(obj.getString("id"), obj.getInt("chapterIndex"), obj.getInt("paragraphIndex"), obj.getString("textSnippet")))
        }
        return list
    }

    fun saveComments(comments: List<Comment>) {
        val array = JSONArray()
        comments.forEach { c ->
            val obj = JSONObject().apply {
                put("id", c.id)
                put("chapterIndex", c.chapterIndex)
                put("paragraphIndex", c.paragraphIndex)
                put("textSnippet", c.textSnippet)
                put("note", c.note)
            }
            array.put(obj)
        }
        prefs.edit { putString("saved_comments", array.toString()) }
    }

    fun getComments(): List<Comment> {
        val jsonString = prefs.getString("saved_comments", "[]") ?: "[]"
        val array = JSONArray(jsonString)
        val list = mutableListOf<Comment>()
        for (i in 0 until array.length()) {
            val obj = array.getJSONObject(i)
            list.add(Comment(obj.getString("id"), obj.getInt("chapterIndex"), obj.getInt("paragraphIndex"), obj.getString("textSnippet"), obj.getString("note")))
        }
        return list
    }
}