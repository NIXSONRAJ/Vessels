package com.devil.vessels

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.util.UUID

data class Highlight(
    val id: String = UUID.randomUUID().toString(),
    val chapterIndex: Int,
    val paragraphIndex: Int,
    val textSnippet: String
)

data class Comment(
    val id: String = UUID.randomUUID().toString(),
    val chapterIndex: Int,
    val paragraphIndex: Int,
    val textSnippet: String,
    var note: String
)

// ADDED 'SETTINGS' HERE TO FIX THE CRASH
enum class Screen {
    LOADING, NAME_INPUT, COVER_INTRO, WARNING, HOME_MENU, READER, ANNOTATIONS, SETTINGS
}

object AppRouter {
    var currentScreen by mutableStateOf(Screen.LOADING)
    var targetChapterToLoad by mutableIntStateOf(-1)
    var targetParagraphToLoad by mutableIntStateOf(-1)

    fun navigateTo(screen: Screen, chapterIndex: Int = -1, paragraphIndex: Int = -1) {
        targetChapterToLoad = chapterIndex
        targetParagraphToLoad = paragraphIndex
        currentScreen = screen
    }
}