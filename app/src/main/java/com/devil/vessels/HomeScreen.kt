package com.devil.vessels

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun HomeScreen(
    userName: String,
    audioManager: VesselsAudioManager,
    settingsManager: SettingsManager
) {
    // Watch the reading progress
    val lastReadChapter by settingsManager.lastReadChapterFlow.collectAsState(initial = 0)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .statusBarsPadding()
            .padding(32.dp)
    ) {
        Text(
            text = "Realm Access,\n$userName.",
            fontSize = 32.sp,
            fontWeight = FontWeight.Black,
            color = MaterialTheme.colorScheme.onBackground,
            lineHeight = 38.sp
        )

        Spacer(modifier = Modifier.height(48.dp))

        // DYNAMIC CONTINUE READING
        val readText = if (lastReadChapter <= 0) "BEGIN READING" else "CONTINUE READING"
        MenuOption(icon = Icons.AutoMirrored.Filled.MenuBook, title = readText) {
            audioManager.performHapticFeedback()
            AppRouter.navigateTo(Screen.READER, chapterIndex = lastReadChapter)
        }

        MenuOption(icon = Icons.Default.EditNote, title = "YOUR THOUGHTS") {
            audioManager.performHapticFeedback()
            AppRouter.navigateTo(Screen.ANNOTATIONS)
        }

        Spacer(modifier = Modifier.weight(1f))

        MenuOption(icon = Icons.Default.Settings, title = "PREFERENCES") {
            audioManager.performHapticFeedback()
            AppRouter.navigateTo(Screen.SETTINGS)
        }
    }
}

@Composable
fun MenuOption(icon: ImageVector, title: String, onClick: () -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 20.dp)
    ) {
        Icon(icon, contentDescription = null, tint = Color(0xFF880000), modifier = Modifier.size(28.dp))
        Spacer(modifier = Modifier.width(24.dp))
        Text(
            text = title,
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 1.sp,
            color = MaterialTheme.colorScheme.onBackground
        )
    }
}