package com.devil.vessels

import android.bluetooth.BluetoothDevice
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class HeadphoneReceiver(private val onHeadphonesChanged: (Boolean) -> Unit) : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
        when (intent?.action) {
            Intent.ACTION_HEADSET_PLUG -> {
                val state = intent.getIntExtra("state", -1)
                when (state) {
                    1 -> onHeadphonesChanged(true)
                    0 -> onHeadphonesChanged(false)
                }
            }
            BluetoothDevice.ACTION_ACL_CONNECTED -> onHeadphonesChanged(true)
            BluetoothDevice.ACTION_ACL_DISCONNECTED -> onHeadphonesChanged(false)
        }
    }
}