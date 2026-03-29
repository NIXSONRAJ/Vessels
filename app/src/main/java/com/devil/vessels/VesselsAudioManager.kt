package com.devil.vessels

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.net.toUri
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer

class VesselsAudioManager(private val context: Context) {

    private var exoPlayer: ExoPlayer? = null
    private var sfxPlayer: ExoPlayer? = null
    private val androidAudioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val vibrator = context.getSystemService(Vibrator::class.java)

    init {
        initializePlayer()
    }

    private fun initializePlayer() {
        // BACKGROUND ATMOSPHERE
        exoPlayer = ExoPlayer.Builder(context).build().apply {
            val uri = "android.resource://${context.packageName}/${R.raw.bg_music}".toUri()
            setMediaItem(MediaItem.fromUri(uri))
            repeatMode = Player.REPEAT_MODE_ALL
            volume = 1.0f
            prepare()
        }

        // PAGE TURN SFX (Clean, low volume, no distortion)
        sfxPlayer = ExoPlayer.Builder(context).build().apply {
            val uri = "android.resource://${context.packageName}/${R.raw.page_turn}".toUri()
            setMediaItem(MediaItem.fromUri(uri))
            volume = 0.3f
            prepare()
        }
    }

    fun startMusic(force: Boolean = false) {
        if (force || isHeadphonesConnected()) {
            exoPlayer?.play()
        }
    }

    fun stopMusic() {
        exoPlayer?.pause()
    }

    fun playPageTurnSfx() {
        sfxPlayer?.seekTo(0)
        sfxPlayer?.play()
    }

    @SuppressLint("MissingPermission")
    fun performHapticFeedback() {
        try {
            if (vibrator?.hasVibrator() == true) {
                vibrator.vibrate(VibrationEffect.createOneShot(12, VibrationEffect.DEFAULT_AMPLITUDE))
            }
        } catch (e: Exception) {
            e.printStackTrace() // Fails gracefully on emulators
        }
    }

    fun isHeadphonesConnected(): Boolean {
        val audioDevices = androidAudioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        for (device in audioDevices) {
            if (device.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
                device.type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
                device.type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP ||
                device.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO
            ) {
                return true
            }
        }
        return false
    }

    fun release() {
        exoPlayer?.release()
        sfxPlayer?.release()
        exoPlayer = null
        sfxPlayer = null
    }
}