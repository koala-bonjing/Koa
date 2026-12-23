package expo.modules.koa

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter

/**
 * Dynamically registered receiver (Android 8+ requires dynamic registration
 * for SCREEN_ON / SCREEN_OFF / USER_PRESENT).
 */
class ScreenEventReceiver(
  private val onScreenOn: () -> Unit,
  private val onScreenOff: () -> Unit,
  private val onUserPresent: () -> Unit,
) : BroadcastReceiver() {

  override fun onReceive(context: Context?, intent: Intent?) {
    when (intent?.action) {
      Intent.ACTION_SCREEN_ON -> onScreenOn()
      Intent.ACTION_SCREEN_OFF -> onScreenOff()
      Intent.ACTION_USER_PRESENT -> onUserPresent()
    }
  }

  companion object {
    fun createFilter(): IntentFilter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_USER_PRESENT)
    }
  }
}
