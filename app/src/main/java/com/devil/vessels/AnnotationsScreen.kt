package com.devil.vessels

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun AnnotationsScreen(
    audioManager: VesselsAudioManager,
    chapters: List<Chapter>,
    highlights: MutableList<Highlight>,
    comments: MutableList<Comment>,
    onAnnotationsChanged: () -> Unit // <-- ADDED: The slot to receive the Save command!
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var editingComment by remember { mutableStateOf<Comment?>(null) }
    var editNoteText by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding()) {

        Row(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = { audioManager.performHapticFeedback(); AppRouter.navigateTo(Screen.HOME_MENU) }) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = MaterialTheme.colorScheme.onSurface)
            }
            Text("YOUR THOUGHTS", fontSize = 20.sp, fontWeight = FontWeight.Black, letterSpacing = 2.sp, color = MaterialTheme.colorScheme.onSurface)
        }

        Row(modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp)) {
            TabButton(title = "COMMENTS", isSelected = selectedTab == 0, onClick = { audioManager.performHapticFeedback(); selectedTab = 0 }, modifier = Modifier.weight(1f))
            Spacer(modifier = Modifier.width(16.dp))
            TabButton(title = "HIGHLIGHTS", isSelected = selectedTab == 1, onClick = { audioManager.performHapticFeedback(); selectedTab = 1 }, modifier = Modifier.weight(1f))
        }

        Spacer(modifier = Modifier.height(16.dp))

        LazyColumn(modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 24.dp, end = 24.dp, bottom = 40.dp)) {
            if (selectedTab == 0) {
                if (comments.isEmpty()) item { EmptyState("The margins are silent. Add a comment while reading.") }
                items(comments, key = { it.id }) { comment ->
                    AnnotationCard(
                        chapterTitle = chapters.getOrNull(comment.chapterIndex)?.title ?: "Unknown Chapter",
                        snippet = comment.textSnippet,
                        note = comment.note,
                        onDelete = {
                            audioManager.performHapticFeedback()
                            comments.remove(comment)
                            onAnnotationsChanged() // <-- Triggers hard drive save
                        },
                        onEdit = {
                            audioManager.performHapticFeedback()
                            editingComment = comment
                            editNoteText = comment.note
                        },
                        onJump = {
                            audioManager.performHapticFeedback()
                            AppRouter.navigateTo(Screen.READER, comment.chapterIndex, comment.paragraphIndex)
                        }
                    )
                }
            } else {
                if (highlights.isEmpty()) item { EmptyState("No text has been illuminated yet.") }
                items(highlights, key = { it.id }) { highlight ->
                    AnnotationCard(
                        chapterTitle = chapters.getOrNull(highlight.chapterIndex)?.title ?: "Unknown Chapter",
                        snippet = highlight.textSnippet,
                        note = null,
                        onDelete = {
                            audioManager.performHapticFeedback()
                            highlights.remove(highlight)
                            onAnnotationsChanged() // <-- Triggers hard drive save
                        },
                        onEdit = null,
                        onJump = {
                            audioManager.performHapticFeedback()
                            AppRouter.navigateTo(Screen.READER, highlight.chapterIndex, highlight.paragraphIndex)
                        }
                    )
                }
            }
        }
    }

    if (editingComment != null) {
        AlertDialog(
            onDismissRequest = { editingComment = null },
            containerColor = MaterialTheme.colorScheme.surface,
            title = { Text("Edit Thought", color = MaterialTheme.colorScheme.onSurface) },
            text = {
                OutlinedTextField(
                    value = editNoteText,
                    onValueChange = { editNoteText = it },
                    modifier = Modifier.fillMaxWidth().height(150.dp),
                    colors = TextFieldDefaults.colors(
                        focusedTextColor = MaterialTheme.colorScheme.onSurface,
                        unfocusedTextColor = MaterialTheme.colorScheme.onSurface,
                        focusedContainerColor = Color.Transparent,
                        unfocusedContainerColor = Color.Transparent,
                        focusedIndicatorColor = Color(0xFF880000)
                    )
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    editingComment?.note = editNoteText
                    editingComment = null
                    onAnnotationsChanged() // <-- Triggers hard drive save on edit
                }) { Text("SAVE", color = Color(0xFF880000), fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { editingComment = null }) { Text("CANCEL", color = MaterialTheme.colorScheme.onSurface) }
            }
        )
    }
}

@Composable
fun AnnotationCard(chapterTitle: String, snippet: String, note: String?, onDelete: () -> Unit, onEdit: (() -> Unit)?, onJump: () -> Unit) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp).clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surface).padding(16.dp)) {
        Text(chapterTitle.replace("\n", " - "), fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color(0xFF880000), maxLines = 1, overflow = TextOverflow.Ellipsis)
        Spacer(modifier = Modifier.height(8.dp))
        Text("\"$snippet\"", fontSize = 14.sp, fontStyle = FontStyle.Italic, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f))

        if (note != null) {
            Spacer(modifier = Modifier.height(12.dp))
            Text(note, fontSize = 16.sp, color = MaterialTheme.colorScheme.onSurface)
        }

        Spacer(modifier = Modifier.height(16.dp))
        HorizontalDivider(color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.1f))

        Row(modifier = Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.End) {
            if (onEdit != null) {
                IconButton(onClick = onEdit, modifier = Modifier.size(36.dp)) { Icon(Icons.Default.Edit, contentDescription = "Edit", tint = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f), modifier = Modifier.size(20.dp)) }
            }
            IconButton(onClick = onDelete, modifier = Modifier.size(36.dp)) { Icon(Icons.Default.Delete, contentDescription = "Delete", tint = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f), modifier = Modifier.size(20.dp)) }
            IconButton(onClick = onJump, modifier = Modifier.size(36.dp)) { Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = "Jump", tint = Color(0xFF880000), modifier = Modifier.size(20.dp)) }
        }
    }
}

@Composable
fun TabButton(title: String, isSelected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val bgColor = if (isSelected) Color(0xFF880000) else MaterialTheme.colorScheme.surface
    val txtColor = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurface
    Box(modifier = modifier.clip(RoundedCornerShape(50)).background(bgColor).clickable(onClick = onClick).padding(vertical = 12.dp), contentAlignment = Alignment.Center) {
        Text(title, color = txtColor, fontWeight = FontWeight.Bold, fontSize = 12.sp, letterSpacing = 1.sp)
    }
}

@Composable
fun EmptyState(message: String) {
    Box(modifier = Modifier.fillMaxWidth().padding(top = 100.dp), contentAlignment = Alignment.Center) {
        Text(message, fontSize = 14.sp, fontStyle = FontStyle.Italic, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.5f), textAlign = TextAlign.Center)
    }
}