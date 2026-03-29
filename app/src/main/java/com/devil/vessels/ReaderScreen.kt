package com.devil.vessels

import androidx.compose.animation.*
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

@OptIn(ExperimentalFoundationApi::class, ExperimentalMaterial3Api::class)
@Composable
fun ReaderScreen(
    settingsManager: SettingsManager,
    audioManager: VesselsAudioManager,
    chapters: List<Chapter>,
    highlights: MutableList<Highlight>,
    comments: MutableList<Comment>,
    onAnnotationsChanged: () -> Unit // Triggers save to hard drive
) {
    val coroutineScope = rememberCoroutineScope()
    var isUiVisible by remember { mutableStateOf(false) }

    // Navigation and Progress
    val initialPage = if (AppRouter.targetChapterToLoad != -1) AppRouter.targetChapterToLoad else settingsManager.lastReadChapterFlow.value
    val pagerState = rememberPagerState(initialPage = initialPage, pageCount = { chapters.size })

    // GLOBAL BOOKMARKS (Loaded from hard drive)
    var globalBookmarks by remember { mutableStateOf(settingsManager.getBookmarks()) }

    var showTocSheet by remember { mutableStateOf(false) }
    var selectedParagraphIndex by remember { mutableIntStateOf(-1) }
    var showActionSheet by remember { mutableStateOf(false) }
    var showCommentDialog by remember { mutableStateOf(false) }

    val textSizeMultiplier by settingsManager.textSizeFlow.collectAsState(initial = 1.0f)
    val currentFont by settingsManager.fontFlow.collectAsState(initial = AppFont.SERIF)
    val currentSpacing by settingsManager.lineSpacingFlow.collectAsState(initial = LineSpacing.NORMAL)
    val currentAlign by settingsManager.textAlignFlow.collectAsState(initial = TextAlignment.LEFT)
    val musicEnabled by settingsManager.musicEnabledFlow.collectAsState(initial = true)

    val mappedFontFamily = when (currentFont) {
        AppFont.SERIF -> FontFamily.Serif
        AppFont.SANS_SERIF -> FontFamily.SansSerif
        AppFont.TYPEWRITER -> FontFamily.Monospace
    }
    val mappedLineHeight = when (currentSpacing) {
        LineSpacing.TIGHT -> (24 * textSizeMultiplier).sp
        LineSpacing.NORMAL -> (32 * textSizeMultiplier).sp
        LineSpacing.RELAXED -> (42 * textSizeMultiplier).sp
    }
    val mappedTextAlign = when (currentAlign) {
        TextAlignment.LEFT -> TextAlign.Left
        TextAlignment.JUSTIFY -> TextAlign.Justify
    }
    val baseTextStyle = TextStyle(fontFamily = mappedFontFamily, lineHeight = mappedLineHeight, fontSize = (18 * textSizeMultiplier).sp, color = MaterialTheme.colorScheme.onBackground)

    // SAVE PROGRESS & PLAY SOUND ON SWIPE
    var previousPage by remember { mutableIntStateOf(pagerState.currentPage) }
    LaunchedEffect(pagerState.currentPage) {
        settingsManager.setLastReadChapter(pagerState.currentPage) // Save to hard drive!
        if (pagerState.currentPage != previousPage) {
            audioManager.playPageTurnSfx()
            previousPage = pagerState.currentPage
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {

        HorizontalPager(state = pagerState, modifier = Modifier.fillMaxSize()) { pageIndex ->
            val chapter = chapters[pageIndex]
            val listState = rememberLazyListState()

            // PRECISION JUMPING
            LaunchedEffect(pageIndex) {
                if (AppRouter.targetChapterToLoad == pageIndex && AppRouter.targetParagraphToLoad != -1) {
                    kotlinx.coroutines.delay(100)
                    listState.animateScrollToItem(AppRouter.targetParagraphToLoad + 1)
                    AppRouter.targetParagraphToLoad = -1
                }
            }

            Box(modifier = Modifier.fillMaxSize()) {
                LazyColumn(state = listState, modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 24.dp, end = 24.dp, top = 80.dp, bottom = 120.dp)) {
                    item {
                        Text(chapter.title, style = baseTextStyle.copy(fontSize = (28 * textSizeMultiplier).sp, fontWeight = FontWeight.Black, lineHeight = (36 * textSizeMultiplier).sp), textAlign = if (chapter.type == PageType.FRONT_MATTER) TextAlign.Center else mappedTextAlign, modifier = Modifier.padding(bottom = 32.dp).fillMaxWidth())
                    }
                    itemsIndexed(chapter.paragraphs) { pIndex, paragraph ->
                        val isHighlighted = highlights.any { it.chapterIndex == pageIndex && it.paragraphIndex == pIndex }
                        val hasComment = comments.any { it.chapterIndex == pageIndex && it.paragraphIndex == pIndex }

                        Box(modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp).background(if (isHighlighted) Color(0xFF880000).copy(alpha = 0.2f) else Color.Transparent).pointerInput(Unit) {
                            detectTapGestures(
                                onTap = { offset ->
                                    val tapX = offset.x
                                    when {
                                        tapX < size.width * 0.3f -> if (pagerState.currentPage > 0) coroutineScope.launch { pagerState.animateScrollToPage(pagerState.currentPage - 1) }
                                        tapX > size.width * 0.7f -> if (pagerState.currentPage < chapters.size - 1) coroutineScope.launch { pagerState.animateScrollToPage(pagerState.currentPage + 1) }
                                        else -> isUiVisible = !isUiVisible
                                    }
                                },
                                onLongPress = {
                                    audioManager.performHapticFeedback()
                                    selectedParagraphIndex = pIndex
                                    showActionSheet = true
                                }
                            )
                        }) {
                            Text(paragraph, style = baseTextStyle, textAlign = if (chapter.type == PageType.FRONT_MATTER) TextAlign.Center else mappedTextAlign, modifier = Modifier.fillMaxWidth())
                            if (hasComment) {
                                Icon(Icons.Default.ChatBubble, contentDescription = "Has Comment", tint = Color(0xFF880000), modifier = Modifier.align(Alignment.TopEnd).offset(x = 12.dp, y = (-12).dp).size(20.dp))
                            }
                        }
                    }
                }

                // APPLE-STYLE GLOBAL BOOKMARK RIBBON
                AnimatedVisibility(visible = globalBookmarks.contains(pageIndex), enter = slideInVertically(initialOffsetY = { -it }) + fadeIn(), exit = slideOutVertically(targetOffsetY = { -it }) + fadeOut(), modifier = Modifier.align(Alignment.TopEnd).padding(end = 32.dp, top = 20.dp)) {
                    Icon(Icons.Default.Bookmark, contentDescription = "Bookmarked", tint = Color(0xFF880000), modifier = Modifier.size(64.dp))
                }
            }
        }

        if (!isUiVisible) {
            val progress = if (chapters.size > 1) pagerState.currentPage.toFloat() / (chapters.size - 1) else 0f
            Box(modifier = Modifier.align(Alignment.BottomStart).fillMaxWidth().height(3.dp).background(Color.Transparent)) {
                Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(progress).background(Color(0xFF880000).copy(alpha = 0.7f)))
            }
        }

        // TOP BAR
        AnimatedVisibility(visible = isUiVisible, enter = slideInVertically(initialOffsetY = { -it }) + fadeIn(), exit = slideOutVertically(targetOffsetY = { -it }) + fadeOut(), modifier = Modifier.align(Alignment.TopCenter)) {
            Row(modifier = Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface.copy(alpha = 0.98f)).statusBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { audioManager.performHapticFeedback(); AppRouter.navigateTo(Screen.HOME_MENU) }) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = MaterialTheme.colorScheme.onSurface)
                }
                Text(chapters[pagerState.currentPage].title.replace("\n", " - "), color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f).padding(horizontal = 16.dp))

                // TOGGLE GLOBAL BOOKMARK
                val isMarked = globalBookmarks.contains(pagerState.currentPage)
                IconButton(onClick = {
                    audioManager.performHapticFeedback()
                    val newBookmarks = globalBookmarks.toMutableSet()
                    if (isMarked) newBookmarks.remove(pagerState.currentPage) else newBookmarks.add(pagerState.currentPage)
                    globalBookmarks = newBookmarks
                    settingsManager.saveBookmarks(newBookmarks) // Save to disk
                    isUiVisible = false
                }) {
                    Icon(if (isMarked) Icons.Default.Bookmark else Icons.Default.BookmarkBorder, contentDescription = "Bookmark", tint = if (isMarked) Color(0xFF880000) else MaterialTheme.colorScheme.onSurface)
                }
            }
        }

        // BOTTOM BAR
        AnimatedVisibility(visible = isUiVisible, enter = slideInVertically(initialOffsetY = { it }) + fadeIn(), exit = slideOutVertically(targetOffsetY = { it }) + fadeOut(), modifier = Modifier.align(Alignment.BottomCenter)) {
            Column(modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)).background(MaterialTheme.colorScheme.surface.copy(alpha = 0.98f)).navigationBarsPadding().padding(vertical = 16.dp, horizontal = 8.dp)) {
                Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    val currentChap = chapters[pagerState.currentPage]
                    val storyStartIndex = chapters.indexOfFirst { it.type == PageType.STORY }
                    val displayPageNum = if (currentChap.type == PageType.FRONT_MATTER) toRomanNumeral(pagerState.currentPage + 1) else (pagerState.currentPage - storyStartIndex + 1).toString()
                    Text(displayPageNum, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    Slider(value = pagerState.currentPage.toFloat(), onValueChange = { newValue -> coroutineScope.launch { pagerState.animateScrollToPage(newValue.toInt()) } }, valueRange = 0f..maxOf(0f, (chapters.size - 1).toFloat()), modifier = Modifier.weight(1f).padding(horizontal = 12.dp), colors = SliderDefaults.colors(thumbColor = Color(0xFF880000), activeTrackColor = Color(0xFF880000)))
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    ControlIcon(icon = Icons.AutoMirrored.Filled.List, label = "Chapters") { audioManager.performHapticFeedback(); showTocSheet = true }
                    ControlIcon(icon = Icons.Default.Tune, label = "Format") { audioManager.performHapticFeedback(); AppRouter.navigateTo(Screen.SETTINGS) }
                    val musicIcon = if (musicEnabled) Icons.Default.MusicNote else Icons.Default.MusicOff
                    ControlIcon(icon = musicIcon, label = "Score") { audioManager.performHapticFeedback(); coroutineScope.launch { val newState = !musicEnabled; settingsManager.setMusicEnabled(newState); if (newState) audioManager.startMusic(force = true) else audioManager.stopMusic() } }
                }
            }
        }

        // TOC SHEET (Shows Global Bookmarks & Jumps)
        if (showTocSheet) {
            ModalBottomSheet(onDismissRequest = { showTocSheet = false }, containerColor = MaterialTheme.colorScheme.surface) {
                Text("THE DEEP NAVIGATOR", fontSize = 12.sp, fontWeight = FontWeight.Bold, letterSpacing = 2.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f), modifier = Modifier.padding(16.dp))
                LazyColumn(modifier = Modifier.fillMaxWidth().height(500.dp)) {
                    itemsIndexed(chapters) { index, chapter ->
                        val isCurrent = index == pagerState.currentPage
                        val textColor = if (isCurrent) Color(0xFF880000) else MaterialTheme.colorScheme.onSurface
                        Row(modifier = Modifier.fillMaxWidth().clickable { audioManager.performHapticFeedback(); coroutineScope.launch { pagerState.animateScrollToPage(index) }; showTocSheet = false; isUiVisible = false }.padding(horizontal = 24.dp, vertical = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(chapter.title.replace("\n", " "), color = textColor, fontSize = 16.sp, fontWeight = if (isCurrent) FontWeight.Black else FontWeight.Normal, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                            // SHOW BOOKMARK IN TOC
                            if (globalBookmarks.contains(index)) {
                                Icon(Icons.Default.Bookmark, contentDescription = null, tint = Color(0xFF880000), modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }
            }
        }

        // PARAGRAPH ACTIONS
        if (showActionSheet) {
            ModalBottomSheet(onDismissRequest = { showActionSheet = false }, containerColor = MaterialTheme.colorScheme.surface) {
                Column(modifier = Modifier.padding(24.dp)) {
                    Text("Paragraph Actions", fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    Spacer(modifier = Modifier.height(24.dp))
                    Row(modifier = Modifier.fillMaxWidth().clickable {
                        val existing = highlights.find { it.chapterIndex == pagerState.currentPage && it.paragraphIndex == selectedParagraphIndex }
                        if (existing != null) highlights.remove(existing)
                        else highlights.add(Highlight(chapterIndex = pagerState.currentPage, paragraphIndex = selectedParagraphIndex, textSnippet = chapters[pagerState.currentPage].paragraphs[selectedParagraphIndex].text.take(80) + "..."))
                        onAnnotationsChanged() // SAVE
                        showActionSheet = false
                    }.padding(vertical = 16.dp)) {
                        Icon(Icons.Default.Edit, contentDescription = null, tint = Color(0xFF880000))
                        Spacer(modifier = Modifier.width(16.dp))
                        Text("Toggle Red Highlight", fontSize = 16.sp, color = MaterialTheme.colorScheme.onSurface)
                    }
                    Row(modifier = Modifier.fillMaxWidth().clickable { showActionSheet = false; showCommentDialog = true }.padding(vertical = 16.dp)) {
                        Icon(Icons.Default.ChatBubbleOutline, contentDescription = null, tint = Color(0xFF880000))
                        Spacer(modifier = Modifier.width(16.dp))
                        Text("Add / View Comment", fontSize = 16.sp, color = MaterialTheme.colorScheme.onSurface)
                    }
                    Spacer(modifier = Modifier.height(40.dp))
                }
            }
        }

        // COMMENT DIALOG
        if (showCommentDialog) {
            val existingComment = comments.find { it.chapterIndex == pagerState.currentPage && it.paragraphIndex == selectedParagraphIndex }
            var noteText by remember { mutableStateOf(existingComment?.note ?: "") }

            AlertDialog(
                onDismissRequest = { showCommentDialog = false },
                containerColor = MaterialTheme.colorScheme.surface,
                title = { Text("Your Thoughts", color = MaterialTheme.colorScheme.onSurface) },
                text = { OutlinedTextField(value = noteText, onValueChange = { noteText = it }, modifier = Modifier.fillMaxWidth().height(150.dp), colors = TextFieldDefaults.colors(focusedTextColor = MaterialTheme.colorScheme.onSurface, unfocusedTextColor = MaterialTheme.colorScheme.onSurface, focusedContainerColor = Color.Transparent, unfocusedContainerColor = Color.Transparent)) },
                confirmButton = {
                    TextButton(onClick = {
                        if (existingComment != null) {
                            if (noteText.isBlank()) comments.remove(existingComment) else existingComment.note = noteText
                        } else if (noteText.isNotBlank()) {
                            comments.add(Comment(chapterIndex = pagerState.currentPage, paragraphIndex = selectedParagraphIndex, textSnippet = chapters[pagerState.currentPage].paragraphs[selectedParagraphIndex].text.take(80) + "...", note = noteText))
                        }
                        onAnnotationsChanged() // SAVE
                        showCommentDialog = false
                    }) { Text("SAVE", color = Color(0xFF880000), fontWeight = FontWeight.Bold) }
                },
                dismissButton = { TextButton(onClick = { showCommentDialog = false }) { Text("CANCEL", color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)) } }
            )
        }
    }
}

fun toRomanNumeral(num: Int): String {
    val map = mapOf(10 to "X", 9 to "IX", 5 to "V", 4 to "IV", 1 to "I")
    var number = num
    var result = ""
    for ((value, roman) in map) {
        while (number >= value) { result += roman; number -= value }
    }
    return result.lowercase()
}

@Composable
fun ControlIcon(icon: ImageVector, label: String, onClick: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable(onClick = onClick).padding(8.dp)) {
        Icon(icon, contentDescription = label, tint = MaterialTheme.colorScheme.onSurface, modifier = Modifier.size(28.dp))
        Spacer(modifier = Modifier.height(4.dp))
        Text(label, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
    }
}