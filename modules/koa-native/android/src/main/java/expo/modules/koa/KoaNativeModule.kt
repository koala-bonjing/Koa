package expo.modules.koa

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KoaNativeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KoaNative")

    Events(
      "onTick",
      "onBlinkDue",
      "onEyeBreakDue",
      "onBreakReset",
      "onMorningRoutineDue",
      "onLateNightRestComplete",
      "onLateNightRestBypassed",
    )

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
        "canShowOverlay" to true,
      )
    }

    Function("canDrawOverlays") {
      val context = appContext.reactContext ?: return@Function false
      OverlayController.canDrawOverlays(context)
    }

    Function("requestOverlayPermission") {
      val context = appContext.reactContext ?: return@Function false
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
        val intent = Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.parse("package:${context.packageName}"),
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return@Function true
      }
      OverlayController.canDrawOverlays(context)
    }

    Function("previewOverlay") { kind: String ->
      val context = appContext.reactContext ?: return@Function false
      if (!OverlayController.canDrawOverlays(context)) return@Function false
      val isDark = ScreenMonitorService.config.darkMode
      when (kind) {
        "blink" -> OverlayController.showBlinkPill(context, isDark)
        "water" -> OverlayController.showWaterPill(context, isDark)
        "morning" -> OverlayController.showMorningPill(
          context,
          isDark,
          "Good morning · wash face & brush teeth",
        )
        "rest5s" -> OverlayController.showLateNightRestOverlay(
          context = context,
          durationSeconds = 5,
          onCompleted = {
            sendEvent("onLateNightRestComplete", mapOf("durationSeconds" to 5))
          },
          onBypassed = {
            sendEvent("onLateNightRestBypassed", mapOf("snoozeMinutes" to 20))
          },
        )
        else -> return@Function false
      }
      true
    }

    Function("dismissOverlays") {
      val context = appContext.reactContext
      if (context != null) {
        OverlayController.dismissAll(context)
      }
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
        darkMode = (options["darkMode"] as? Boolean) ?: current.darkMode,
        lateNightRestEnabled = (options["lateNightRestEnabled"] as? Boolean)
          ?: current.lateNightRestEnabled,
        lateNightStart = (options["lateNightStart"] as? String) ?: current.lateNightStart,
        lateNightEnd = (options["lateNightEnd"] as? String) ?: current.lateNightEnd,
        lateNightTriggerMin = (options["lateNightTriggerMin"] as? Number)?.toInt()
          ?: current.lateNightTriggerMin,
        morningEnabled = (options["morningEnabled"] as? Boolean) ?: current.morningEnabled,
        morningStart = (options["morningStart"] as? String) ?: current.morningStart,
        morningEnd = (options["morningEnd"] as? String) ?: current.morningEnd,
        morningWashFace = (options["morningWashFace"] as? Boolean) ?: current.morningWashFace,
        morningBrushTeeth = (options["morningBrushTeeth"] as? Boolean) ?: current.morningBrushTeeth,
      )
    }

    Function("markMorningDone") { dateKey: String ->
      val context = appContext.reactContext
      if (context != null) {
        ScreenMonitorService.markMorningDone(context, dateKey)
      }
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
        "canDrawOverlays" to snap.canDrawOverlays,
        "screenSecondsToday" to snap.screenSecondsToday,
        "continuousSessionSeconds" to snap.continuousSessionSeconds,
        "nextEyeBreakSeconds" to snap.nextEyeBreakSeconds,
        "escalationTier" to snap.escalationTier,
        "lastMorningTriggerDateKey" to snap.lastMorningTriggerDateKey,
      )
    }
  }
}
