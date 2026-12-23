package expo.modules.koa

import android.content.Intent
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KoaNativeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KoaNative")

    Events("onTick", "onBlinkDue", "onEyeBreakDue", "onBreakReset")

    OnCreate {
      ScreenMonitorService.onEvent = { name, payload ->
        sendEvent(name, payload)
      }
    }

    OnDestroy {
      ScreenMonitorService.onEvent = null
    }

    Function("getCapabilities") {
      mapOf(
        "canTrackScreenOn" to true,
        // Phase 4 activates SYSTEM_ALERT_WINDOW floating overlays.
        "canShowOverlay" to false,
      )
    }

    Function("startMonitoring") {
      val context = appContext.reactContext ?: return@Function false
      val intent = Intent(context, ScreenMonitorService::class.java)
      ContextCompat.startForegroundService(context, intent)
      true
    }

    Function("stopMonitoring") {
      val context = appContext.reactContext ?: return@Function false
      val intent = Intent(context, ScreenMonitorService::class.java)
      context.stopService(intent)
      true
    }

    Function("updateConfig") { options: Map<String, Any?> ->
      val current = ScreenMonitorService.config
      ScreenMonitorService.config = ScreenMonitorService.Config(
        blinkFrequency = (options["blinkFrequency"] as? String) ?: current.blinkFrequency,
        autoEscalateBlink = (options["autoEscalateBlink"] as? Boolean) ?: current.autoEscalateBlink,
        eyeBreakIntervalMin = (options["eyeBreakIntervalMin"] as? Number)?.toInt()
          ?: current.eyeBreakIntervalMin,
        breakResetMinutes = (options["breakResetMinutes"] as? Number)?.toInt()
          ?: current.breakResetMinutes,
        pauseDuringCalls = (options["pauseDuringCalls"] as? Boolean) ?: current.pauseDuringCalls,
        quietStart = (options["quietStart"] as? String) ?: current.quietStart,
        quietEnd = (options["quietEnd"] as? String) ?: current.quietEnd,
        pausedUntilMs = (options["pausedUntilMs"] as? Number)?.toLong() ?: 0L,
      )
    }

    Function("resetSessionTimers") {
      ScreenMonitorService.resetSessionTimers()
    }

    Function("simulateAddMinutes") { minutes: Int ->
      ScreenMonitorService.simulateAddMinutes(minutes)
    }

    Function("getSnapshot") {
      val context = appContext.reactContext ?: return@Function null
      val snap = ScreenMonitorService.currentSnapshot(context)
      mapOf(
        "running" to snap.running,
        "screenInteractive" to snap.screenInteractive,
        "inCall" to snap.inCall,
        "quietHours" to snap.quietHours,
        "paused" to snap.paused,
        "screenSecondsToday" to snap.screenSecondsToday,
        "continuousSessionSeconds" to snap.continuousSessionSeconds,
        "nextEyeBreakSeconds" to snap.nextEyeBreakSeconds,
        "escalationTier" to snap.escalationTier,
      )
    }
  }
}
