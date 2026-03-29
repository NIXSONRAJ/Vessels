package com.devil.vessels

import android.bluetooth.BluetoothDevice
import android.content.Intent
import android.content.IntentFilter
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.lifecycleScope
import com.devil.vessels.ui.theme.VesselsTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private lateinit var settingsManager: SettingsManager
    private lateinit var audioManager: VesselsAudioManager
    private lateinit var headphoneReceiver: HeadphoneReceiver
    private var userName by mutableStateOf("")

    // In-memory lists that get populated from the hard drive on boot
    private val highlightsList = mutableStateListOf<Highlight>()
    private val commentsList = mutableStateListOf<Comment>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).let { controller ->
            controller.hide(WindowInsetsCompat.Type.systemBars())
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        settingsManager = SettingsManager(this)
        audioManager = VesselsAudioManager(this)

        // LOAD SAVED DATA FROM HARD DRIVE
        highlightsList.addAll(settingsManager.getHighlights())
        commentsList.addAll(settingsManager.getComments())

        headphoneReceiver = HeadphoneReceiver { isConnected ->
            lifecycleScope.launch {
                settingsManager.musicEnabledFlow.collect { enabled ->
                    if (enabled && isConnected) audioManager.startMusic()
                    else audioManager.stopMusic()
                }
            }
        }
        val filter = IntentFilter(Intent.ACTION_HEADSET_PLUG)
        filter.addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
        filter.addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
        registerReceiver(headphoneReceiver, filter)

        lifecycleScope.launch {
            settingsManager.userNameFlow.collect { savedName ->
                if (AppRouter.currentScreen == Screen.LOADING) {
                    if (!savedName.isNullOrBlank()) {
                        userName = savedName
                        AppRouter.navigateTo(Screen.HOME_MENU)
                    } else {
                        AppRouter.navigateTo(Screen.NAME_INPUT)
                    }
                }
            }
        }

        setContent {
            val currentTheme by settingsManager.themeFlow.collectAsState(initial = AppTheme.DARK)

            VesselsTheme(appTheme = currentTheme) {
                Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    Crossfade(targetState = AppRouter.currentScreen, animationSpec = tween(800), label = "ScreenTransition") { screen ->
                        when (screen) {
                            Screen.LOADING -> Box(modifier = Modifier.fillMaxSize().background(Color.Black))
                            Screen.NAME_INPUT -> NameInputScreen(
                                onNameEntered = { name ->
                                    lifecycleScope.launch { settingsManager.setUserName(name) }
                                    userName = name
                                    AppRouter.navigateTo(Screen.COVER_INTRO)
                                }, audioManager = audioManager
                            )
                            Screen.COVER_INTRO -> CoverPageScreen(onContinue = { AppRouter.navigateTo(Screen.WARNING) })
                            Screen.WARNING -> WarningScreen(userName = userName, onFinished = { AppRouter.navigateTo(Screen.HOME_MENU) })

                            Screen.HOME_MENU -> HomeScreen(userName = userName, audioManager = audioManager, settingsManager = settingsManager)

                            Screen.READER -> ReaderScreen(settingsManager, audioManager, storyChapters, highlightsList, commentsList) {
                                // Save callback when annotations change
                                settingsManager.saveHighlights(highlightsList)
                                settingsManager.saveComments(commentsList)
                            }

                            Screen.ANNOTATIONS -> AnnotationsScreen(audioManager, storyChapters, highlightsList, commentsList) {
                                // Save callback when annotations are deleted/edited from the hub
                                settingsManager.saveHighlights(highlightsList)
                                settingsManager.saveComments(commentsList)
                            }
                            Screen.SETTINGS -> SettingsScreen(settingsManager, audioManager)
                        }
                    }
                }
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        unregisterReceiver(headphoneReceiver)
        audioManager.release()
    }
}