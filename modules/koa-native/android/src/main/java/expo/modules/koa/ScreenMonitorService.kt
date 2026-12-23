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
 * Lightweight foreground service that counts ONLY unlocked screen-on time,
 * resets after a real screen-off break, pauses during voice/VoIP calls via
 * AudioManager.mode (zero call-log permission), and triggers randomized
 * auto-escalating blink cues + 20-20-20 eye breaks.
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
  )

  data class Snapshot(
    val running: Boolean,
    val screenInteractive: Boolean,
    val inCall: Boolean,
    val quietHours: Boolean,
    val paused: Boolean,
    val screenSecondsToday: Long,
    val continuousSessionSeconds: Long,
    val nextEyeBreakSeconds: Long,
    val escalationTier: String,
  )

  companion object {
    const val CHANNEL_STATUS = "koa_monitor_status"
    const val CHANNEL_ALERTS = "koa_eye_alerts"
    const val NOTIF_STATUS_ID = 4101
    const val NOTIF_BLINK_ID = 4102
    const val NOTIF_BREAK_ID = 4103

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
    var onEvent: ((name: String, payload: Map<String, Any>) -> Unit)? = null

    fun currentSnapshot(context: Context): Snapshot {
      val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val interactive = pm.isInteractive
      val inCall = isCallActive(am)
      val quiet = isQuietHoursNow()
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
        screenSecondsToday = screenSecondsToday,
        continuousSessionSeconds = continuousSessionSeconds,
        nextEyeBreakSeconds = remainingBreak,
        escalationTier = BlinkPolicy.escalationTier(
          continuousSessionSeconds / 60.0,
          config.autoEscalateBlink,
        ),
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

    private fun isQuietHoursNow(): Boolean {
      val cal = Calendar.getInstance()
      val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
      val s = parseMinutes(config.quietStart)
      val e = parseMinutes(config.quietEnd)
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

    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    isScreenInteractive = pm.isInteractive

    screenReceiver = ScreenEventReceiver(
      onScreenOn = {
        isScreenInteractive = true
        checkRealBreakReset()
      },
      onScreenOff = {
        isScreenInteractive = false
        screenOffAtMs = System.currentTimeMillis()
      },
      onUserPresent = {
        isScreenInteractive = true
        checkRealBreakReset()
      },
    )

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(screenReceiver, ScreenEventReceiver.createFilter(), Context.RECEIVER_NOT_EXPORTED)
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

  private fun checkRealBreakReset() {
    if (screenOffAtMs <= 0L) return
    val offMs = System.currentTimeMillis() - screenOffAtMs
    val thresholdMs = config.breakResetMinutes * 60_000L
    screenOffAtMs = 0L
    if (offMs >= thresholdMs) {
      resetSessionTimers()
      onEvent?.invoke("onBreakReset", mapOf("offSeconds" to offMs / 1000L))
    }
  }

  private fun handleTick() {
    if (!isScreenInteractive) return

    val now = System.currentTimeMillis()
    val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val inCall = config.pauseDuringCalls && isCallActive(am)
    val paused = config.pausedUntilMs > now
    val quiet = isQuietHoursNow()

    if (inCall || paused) return

    screenSecondsToday += 1L
    continuousSessionSeconds += 1L
    tickCount += 1

    // Emit lightweight status sync to JS every 15s (saves battery & bridge chatter)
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

    // Randomized auto-escalating blink cue check (skip if break is due within 60s)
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
          postAlertNotification(
            id = NOTIF_BLINK_ID,
            title = "Blink gently",
            body = "Give your eyes a slow blink.",
          )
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
      "Koa eye cues",
      NotificationManager.IMPORTANCE_DEFAULT,
    ).apply {
      description = "Blink and 20-20-20 eye break nudges."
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
