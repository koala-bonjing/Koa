package expo.modules.koa

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import java.util.Calendar

/**
 * Foreground service counting ONLY unlocked screen-on time:
 * - Resets after a real screen-off break
 * - Pauses during voice/VoIP calls via AudioManager.mode (zero call-log permission)
 * - Triggers randomized auto-escalating blink cues (overlay pill if granted, notification fallback)
 * - Triggers optional 1-4 AM 30s late-night rest overlay (hold 3s to exit, auto-cancels on calls/screen-off)
 * - Triggers morning routine reminder ("Wash face & brush teeth") on first morning unlock after sleep
 */
class ScreenMonitorService : Service() {

  data class Config(
    val blinkFrequency: String = "balanced",
    val autoEscalateBlink: Boolean = true,
    val eyeBreakIntervalMin: Int = 20,
    val breakResetMinutes: Int = 2,
    val pauseDuringCalls: Boolean = true,
    val quietStart: String = "22:00",
    val quietEnd: String = "07:00",
    val pausedUntilMs: Long = 0L,
    val darkMode: Boolean = false,
    val lateNightRestEnabled: Boolean = false,
    val lateNightStart: String = "01:00",
    val lateNightEnd: String = "04:00",
    val lateNightTriggerMin: Int = 30,
    val morningEnabled: Boolean = true,
    val morningStart: String = "05:00",
    val morningEnd: String = "11:00",
    val morningWashFace: Boolean = true,
    val morningBrushTeeth: Boolean = true,
  )

  data class Snapshot(
    val running: Boolean,
    val screenInteractive: Boolean,
    val inCall: Boolean,
    val quietHours: Boolean,
    val paused: Boolean,
    val canDrawOverlays: Boolean,
    val screenSecondsToday: Long,
    val continuousSessionSeconds: Long,
    val nextEyeBreakSeconds: Long,
    val escalationTier: String,
    val lastMorningTriggerDateKey: String,
  )

  companion object {
    const val CHANNEL_STATUS = "koa_monitor_status"
    const val CHANNEL_ALERTS = "koa_eye_alerts"
    const val NOTIF_STATUS_ID = 4101
    const val NOTIF_BLINK_ID = 4102
    const val NOTIF_BREAK_ID = 4103
    const val NOTIF_MORNING_ID = 4104
    const val NOTIF_LATE_NIGHT_ID = 4105

    private const val PREFS_NAME = "koa_native_prefs"
    private const val KEY_MORNING_DATE = "last_morning_date_key"
    private const val MORNING_MIN_OFF_MS = 30 * 60_000L

    @Volatile
    var isRunning: Boolean = false
      private set

    @Volatile
    var config: Config = Config()

    @Volatile
    var screenSecondsToday: Long = 0L
      private set

    @Volatile
    var continuousSessionSeconds: Long = 0L
      private set

    @Volatile
    var nextEyeBreakAtMs: Long = 0L
      private set

    @Volatile
    var nextBlinkAtMs: Long = 0L
      private set

    @Volatile
    var lateNightSnoozedUntilMs: Long = 0L
      private set

    @Volatile
    var lastMorningTriggerDateKey: String = ""
      private set

    @Volatile
    var onEvent: ((name: String, payload: Map<String, Any>) -> Unit)? = null

    fun markMorningDone(context: Context, dateKey: String) {
      lastMorningTriggerDateKey = dateKey
      context.applicationContext
        .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_MORNING_DATE, dateKey)
        .apply()
    }

    fun currentSnapshot(context: Context): Snapshot {
      val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val interactive = pm.isInteractive
      val inCall = isCallActive(am)
      val quiet = isInWindowNow(config.quietStart, config.quietEnd)
      val paused = config.pausedUntilMs > System.currentTimeMillis()
      val remainingBreak = if (nextEyeBreakAtMs > 0L) {
        maxOf(0L, (nextEyeBreakAtMs - System.currentTimeMillis()) / 1000L)
      } else {
        config.eyeBreakIntervalMin * 60L
      }
      return Snapshot(
        running = isRunning,
        screenInteractive = interactive,
        inCall = inCall,
        quietHours = quiet,
        paused = paused,
        canDrawOverlays = OverlayController.canDrawOverlays(context),
        screenSecondsToday = screenSecondsToday,
        continuousSessionSeconds = continuousSessionSeconds,
        nextEyeBreakSeconds = remainingBreak,
        escalationTier = BlinkPolicy.escalationTier(
          continuousSessionSeconds / 60.0,
          config.autoEscalateBlink,
        ),
        lastMorningTriggerDateKey = lastMorningTriggerDateKey,
      )
    }

    fun simulateAddMinutes(minutes: Int) {
      val deltaSec = minutes * 60L
      screenSecondsToday += deltaSec
      continuousSessionSeconds += deltaSec
      nextBlinkAtMs = System.currentTimeMillis() + 500L
    }

    fun resetSessionTimers() {
      continuousSessionSeconds = 0L
      nextEyeBreakAtMs = System.currentTimeMillis() + config.eyeBreakIntervalMin * 60_000L
      val delay = BlinkPolicy.nextDelayMs(config.blinkFrequency, 0.0, config.autoEscalateBlink)
      nextBlinkAtMs = if (delay != null) System.currentTimeMillis() + delay else 0L
    }

    private fun isCallActive(am: AudioManager): Boolean {
      val mode = am.mode
      return mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION
    }

    private fun todayKey(): String {
      val cal = Calendar.getInstance()
      val y = cal.get(Calendar.YEAR)
      val m = (cal.get(Calendar.MONTH) + 1).toString().padStart(2, '0')
      val d = cal.get(Calendar.DAY_OF_MONTH).toString().padStart(2, '0')
      return "$y-$m-$d"
    }

    private fun isInWindowNow(start: String, end: String): Boolean {
      val cal = Calendar.getInstance()
      val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
      val s = parseMinutes(start)
      val e = parseMinutes(end)
      if (s == e) return false
      return if (s > e) nowMin >= s || nowMin < e else nowMin in s until e
    }

    private fun parseMinutes(hhmm: String): Int {
      val parts = hhmm.split(":")
      val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
      val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
      return h * 60 + m
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private var screenReceiver: ScreenEventReceiver? = null
  private var isScreenInteractive = true
  private var screenOffAtMs = 0L
  private var tickCount = 0

  private val tickRunnable = object : Runnable {
    override fun run() {
      if (!isRunning) return
      handleTick()
      handler.postDelayed(this, 1000L)
    }
  }

  override fun onCreate() {
    super.onCreate()
    createChannels()

    lastMorningTriggerDateKey = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getString(KEY_MORNING_DATE, "") ?: ""

    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    isScreenInteractive = pm.isInteractive

    screenReceiver = ScreenEventReceiver(
      onScreenOn = {
        isScreenInteractive = true
      },
      onScreenOff = {
        isScreenInteractive = false
        screenOffAtMs = System.currentTimeMillis()
        OverlayController.dismissAll(this)
      },
      onUserPresent = {
        isScreenInteractive = true
        val offMs = if (screenOffAtMs > 0L) System.currentTimeMillis() - screenOffAtMs else 0L
        checkRealBreakReset(offMs)
        checkMorningRoutineUnlock(offMs)
      },
    )

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(
        screenReceiver,
        ScreenEventReceiver.createFilter(),
        Context.RECEIVER_NOT_EXPORTED,
      )
    } else {
      registerReceiver(screenReceiver, ScreenEventReceiver.createFilter())
    }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val notification = buildStatusNotification()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(
        NOTIF_STATUS_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
      )
    } else {
      startForeground(NOTIF_STATUS_ID, notification)
    }

    if (!isRunning) {
      isRunning = true
      if (nextEyeBreakAtMs <= 0L) {
        resetSessionTimers()
      }
      handler.postDelayed(tickRunnable, 1000L)
    }

    return START_STICKY
  }

  override fun onDestroy() {
    isRunning = false
    handler.removeCallbacks(tickRunnable)
    OverlayController.dismissAll(this)
    screenReceiver?.let {
      try {
        unregisterReceiver(it)
      } catch (_: IllegalArgumentException) {
      }
    }
    screenReceiver = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun checkRealBreakReset(offMs: Long) {
    if (screenOffAtMs <= 0L) return
    val thresholdMs = config.breakResetMinutes * 60_000L
    screenOffAtMs = 0L
    if (offMs >= thresholdMs) {
      resetSessionTimers()
      onEvent?.invoke("onBreakReset", mapOf("offSeconds" to offMs / 1000L))
    }
  }

  private fun checkMorningRoutineUnlock(offMs: Long) {
    if (!config.morningEnabled) return
    if (!config.morningWashFace && !config.morningBrushTeeth) return
    val today = todayKey()
    if (lastMorningTriggerDateKey == today) return
    if (!isInWindowNow(config.morningStart, config.morningEnd)) return
    // Only trigger after a real sleep/rest gap (or first unlock of the day)
    if (offMs in 1 until MORNING_MIN_OFF_MS) return

    markMorningDone(this, today)

    val items = buildList {
      if (config.morningWashFace) add("wash your face")
      if (config.morningBrushTeeth) add("brush your teeth")
    }.joinToString(" & ")

    val message = "Good morning — time to $items."
    postAlertNotification(NOTIF_MORNING_ID, "Good morning", message)
    if (OverlayController.canDrawOverlays(this)) {
      OverlayController.showMorningPill(this, config.darkMode, "Good morning · $items")
    }
    onEvent?.invoke("onMorningRoutineDue", mapOf("dateKey" to today))
  }

  private fun handleTick() {
    if (!isScreenInteractive) return

    val now = System.currentTimeMillis()
    val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val inCall = config.pauseDuringCalls && isCallActive(am)
    val paused = config.pausedUntilMs > now
    val quiet = isInWindowNow(config.quietStart, config.quietEnd)

    if (inCall) {
      OverlayController.dismissRestOverlay(this)
      return
    }
    if (paused) return

    screenSecondsToday += 1L
    continuousSessionSeconds += 1L
    tickCount += 1

    if (tickCount % 15 == 0) {
      onEvent?.invoke(
        "onTick",
        mapOf(
          "screenSecondsToday" to screenSecondsToday,
          "continuousSessionSeconds" to continuousSessionSeconds,
          "escalationTier" to BlinkPolicy.escalationTier(
            continuousSessionSeconds / 60.0,
            config.autoEscalateBlink,
          ),
        ),
      )
    }

    // Optional Late-Night 30s Rest Overlay (1-4 AM, independent of quiet hours)
    if (
      config.lateNightRestEnabled &&
      isInWindowNow(config.lateNightStart, config.lateNightEnd) &&
      now >= lateNightSnoozedUntilMs &&
      continuousSessionSeconds >= config.lateNightTriggerMin * 60L
    ) {
      lateNightSnoozedUntilMs = now + 20 * 60_000L
      if (OverlayController.canDrawOverlays(this)) {
        OverlayController.showLateNightRestOverlay(
          context = this,
          durationSeconds = 30,
          onCompleted = {
            resetSessionTimers()
            onEvent?.invoke("onLateNightRestComplete", mapOf("durationSeconds" to 30))
          },
          onBypassed = {
            lateNightSnoozedUntilMs = System.currentTimeMillis() + 20 * 60_000L
            onEvent?.invoke("onLateNightRestBypassed", mapOf("snoozeMinutes" to 20))
          },
        )
      } else {
        postAlertNotification(
          NOTIF_LATE_NIGHT_ID,
          "Late-night eye rest",
          "You've been scrolling for a while — rest your eyes for 30 seconds.",
        )
      }
      return
    }

    if (quiet) return

    // 20-20-20 eye break check
    if (nextEyeBreakAtMs > 0L && now >= nextEyeBreakAtMs) {
      postAlertNotification(
        id = NOTIF_BREAK_ID,
        title = "20-20-20 eye break",
        body = "Look 20 feet away and blink slowly for 20 seconds.",
      )
      onEvent?.invoke(
        "onEyeBreakDue",
        mapOf("continuousSessionSeconds" to continuousSessionSeconds),
      )
      nextEyeBreakAtMs = now + config.eyeBreakIntervalMin * 60_000L
      return
    }

    // Randomized auto-escalating blink cue (overlay pill if granted, else gentle notification)
    val warmupSec = BlinkPolicy.warmupSeconds(config.blinkFrequency)
    if (config.blinkFrequency != "off" && continuousSessionSeconds >= warmupSec) {
      if (nextBlinkAtMs <= 0L) {
        val delay = BlinkPolicy.nextDelayMs(
          config.blinkFrequency,
          continuousSessionSeconds / 60.0,
          config.autoEscalateBlink,
        )
        nextBlinkAtMs = if (delay != null) now + delay else 0L
      } else if (now >= nextBlinkAtMs) {
        val timeToBreakMs = nextEyeBreakAtMs - now
        if (timeToBreakMs > 60_000L) {
          if (OverlayController.canDrawOverlays(this)) {
            OverlayController.showBlinkPill(this, config.darkMode)
          } else {
            postAlertNotification(
              id = NOTIF_BLINK_ID,
              title = "Blink gently",
              body = "Give your eyes a slow blink.",
            )
          }
          onEvent?.invoke(
            "onBlinkDue",
            mapOf(
              "escalationTier" to BlinkPolicy.escalationTier(
                continuousSessionSeconds / 60.0,
                config.autoEscalateBlink,
              ),
              "continuousSessionSeconds" to continuousSessionSeconds,
            ),
          )
        }
        val nextDelay = BlinkPolicy.nextDelayMs(
          config.blinkFrequency,
          continuousSessionSeconds / 60.0,
          config.autoEscalateBlink,
        )
        nextBlinkAtMs = if (nextDelay != null) now + nextDelay else 0L
      }
    }
  }

  private fun createChannels() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java) ?: return

    val statusChannel = NotificationChannel(
      CHANNEL_STATUS,
      "Koa session monitor",
      NotificationManager.IMPORTANCE_LOW,
    ).apply {
      description = "Quiet indicator showing Koa is tracking screen-on eye rest time."
      setShowBadge(false)
    }

    val alertChannel = NotificationChannel(
      CHANNEL_ALERTS,
      "Koa reminders",
      NotificationManager.IMPORTANCE_DEFAULT,
    ).apply {
      description = "Blink, morning routine, and 20-20-20 eye break nudges."
    }

    manager.createNotificationChannel(statusChannel)
    manager.createNotificationChannel(alertChannel)
  }

  private fun buildStatusNotification(): Notification {
    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val pending = launchIntent?.let {
      PendingIntent.getActivity(
        this,
        0,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    return NotificationCompat.Builder(this, CHANNEL_STATUS)
      .setContentTitle("Koa is watching your eye rest")
      .setContentText("Counting screen-on time only · pauses during calls")
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .setOngoing(true)
      .setSilent(true)
      .setContentIntent(pending)
      .build()
  }

  private fun postAlertNotification(id: Int, title: String, body: String) {
    val manager = getSystemService(NotificationManager::class.java) ?: return
    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val pending = launchIntent?.let {
      PendingIntent.getActivity(
        this,
        id,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    val notif = NotificationCompat.Builder(this, CHANNEL_ALERTS)
      .setContentTitle(title)
      .setContentText(body)
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .setAutoCancel(true)
      .setContentIntent(pending)
      .build()

    manager.notify(id, notif)
  }
}
