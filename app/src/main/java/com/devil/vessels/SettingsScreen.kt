package com.devil.vessels

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(
    settingsManager: SettingsManager,
    audioManager: VesselsAudioManager
) {
    val coroutineScope = rememberCoroutineScope()

    // Collect all states
    val textSizeMultiplier by settingsManager.textSizeFlow.collectAsState(initial = 1.0f)
    val currentTheme by settingsManager.themeFlow.collectAsState(initial = AppTheme.DARK)
    val currentFont by settingsManager.fontFlow.collectAsState(initial = AppFont.SERIF)
    val currentSpacing by settingsManager.lineSpacingFlow.collectAsState(initial = LineSpacing.NORMAL)
    val currentAlign by settingsManager.textAlignFlow.collectAsState(initial = TextAlignment.LEFT)
    val musicEnabled by settingsManager.musicEnabledFlow.collectAsState(initial = true)
    val hapticsEnabled by settingsManager.hapticsEnabledFlow.collectAsState(initial = true)

    Column(modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding()) {

        // HEADER
        Row(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = { audioManager.performHapticFeedback(); AppRouter.navigateTo(Screen.HOME_MENU) }) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = MaterialTheme.colorScheme.onSurface)
            }
            Text("PREFERENCES", fontSize = 20.sp, fontWeight = FontWeight.Black, letterSpacing = 2.sp, color = MaterialTheme.colorScheme.onSurface)
        }

        Column(modifier = Modifier.fillMaxSize().padding(horizontal = 24.dp).verticalScroll(rememberScrollState())) {

            // --- TYPOGRAPHY SUITE ---
            Text("TYPOGRAPHY & LAYOUT", fontSize = 12.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp, color = Color(0xFF880000), modifier = Modifier.padding(top = 16.dp, bottom = 8.dp))
            Box(modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).padding(16.dp)) {
                Column {
                    // Text Size
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("A", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                        Slider(
                            value = textSizeMultiplier,
                            onValueChange = { coroutineScope.launch { settingsManager.setTextSize(it) } },
                            valueRange = 0.8f..1.6f,
                            steps = 8,
                            modifier = Modifier.weight(1f).padding(horizontal = 16.dp),
                            colors = SliderDefaults.colors(thumbColor = Color(0xFF880000), activeTrackColor = Color(0xFF880000))
                        )
                        Text("A", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                    }

                    Spacer(modifier = Modifier.height(16.dp))

                    // Font Selection
                    Text("Typeface", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f))
                    Row(modifier = Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                        SelectablePill("Classic", currentFont == AppFont.SERIF) { coroutineScope.launch { settingsManager.setFont(AppFont.SERIF) } }
                        SelectablePill("Modern", currentFont == AppFont.SANS_SERIF) { coroutineScope.launch { settingsManager.setFont(AppFont.SANS_SERIF) } }
                        SelectablePill("Typewriter", currentFont == AppFont.TYPEWRITER) { coroutineScope.launch { settingsManager.setFont(AppFont.TYPEWRITER) } }
                    }

                    Spacer(modifier = Modifier.height(16.dp))

                    // Alignment & Spacing
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Alignment", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f))
                            Row(modifier = Modifier.padding(top = 8.dp)) {
                                SelectablePill("Left", currentAlign == TextAlignment.LEFT) { coroutineScope.launch { settingsManager.setTextAlign(TextAlignment.LEFT) } }
                                Spacer(modifier = Modifier.width(8.dp))
                                SelectablePill("Justify", currentAlign == TextAlignment.JUSTIFY) { coroutineScope.launch { settingsManager.setTextAlign(TextAlignment.JUSTIFY) } }
                            }
                        }
                        Column(modifier = Modifier.weight(1f), horizontalAlignment = Alignment.End) {
                            Text("Spacing", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f))
                            Row(modifier = Modifier.padding(top = 8.dp)) {
                                SelectablePill("Tight", currentSpacing == LineSpacing.TIGHT) { coroutineScope.launch { settingsManager.setLineSpacing(LineSpacing.TIGHT) } }
                                Spacer(modifier = Modifier.width(8.dp))
                                SelectablePill("Relaxed", currentSpacing == LineSpacing.RELAXED) { coroutineScope.launch { settingsManager.setLineSpacing(LineSpacing.RELAXED) } }
                            }
                        }
                    }
                }
            }

            // --- ENVIRONMENT ---
            Text("ENVIRONMENT", fontSize = 12.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp, color = Color(0xFF880000), modifier = Modifier.padding(top = 32.dp, bottom = 8.dp))
            Box(modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).padding(16.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    SelectablePill("Dark", currentTheme == AppTheme.DARK) { coroutineScope.launch { settingsManager.setTheme(AppTheme.DARK) } }
                    SelectablePill("Light", currentTheme == AppTheme.LIGHT) { coroutineScope.launch { settingsManager.setTheme(AppTheme.LIGHT) } }
                    SelectablePill("Sepia", currentTheme == AppTheme.EYE_PROTECTION) { coroutineScope.launch { settingsManager.setTheme(AppTheme.EYE_PROTECTION) } }
                }
            }

            // --- SENSORY ---
            Text("SENSORY", fontSize = 12.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp, color = Color(0xFF880000), modifier = Modifier.padding(top = 32.dp, bottom = 8.dp))
            Box(modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).padding(16.dp)) {
                Column {
                    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text("Atmospheric Score", fontSize = 16.sp, color = MaterialTheme.colorScheme.onSurface, modifier = Modifier.weight(1f))
                        Switch(
                            checked = musicEnabled,
                            onCheckedChange = {
                                audioManager.performHapticFeedback()
                                coroutineScope.launch { settingsManager.setMusicEnabled(it) }
                                if (it) audioManager.startMusic(force = true) else audioManager.stopMusic()
                            },
                            colors = SwitchDefaults.colors(checkedThumbColor = Color.White, checkedTrackColor = Color(0xFF880000))
                        )
                    }
                    HorizontalDivider(color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.1f), modifier = Modifier.padding(vertical = 8.dp))
                    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text("Haptic Feedback", fontSize = 16.sp, color = MaterialTheme.colorScheme.onSurface, modifier = Modifier.weight(1f))
                        Switch(
                            checked = hapticsEnabled,
                            onCheckedChange = {
                                coroutineScope.launch { settingsManager.setHapticsEnabled(it) }
                                if (it) audioManager.performHapticFeedback()
                            },
                            colors = SwitchDefaults.colors(checkedThumbColor = Color.White, checkedTrackColor = Color(0xFF880000))
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(48.dp))

            // DEVELOPER TOOL
            Button(
                onClick = {
                    audioManager.performHapticFeedback()
                    coroutineScope.launch {
                        settingsManager.setUserName("")
                        AppRouter.navigateTo(Screen.NAME_INPUT)
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                modifier = Modifier.align(Alignment.CenterHorizontally).padding(bottom = 32.dp)
            ) {
                Text("Wipe Identity & Restart App", color = Color.Red.copy(alpha = 0.6f), fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun SelectablePill(label: String, selected: Boolean, onClick: () -> Unit) {
    val backgroundColor = if (selected) Color(0xFF880000) else Color.Transparent
    val textColor = if (selected) Color.White else MaterialTheme.colorScheme.onSurface
    Box(modifier = Modifier.clip(RoundedCornerShape(50)).background(backgroundColor).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 8.dp), contentAlignment = Alignment.Center) {
        Text(text = label, color = textColor, fontWeight = FontWeight.Bold, fontSize = 14.sp)
    }
}