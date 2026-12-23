package expo.modules.koa

import kotlin.random.Random

/**
 * Pure Kotlin mirror of Koa's randomized, auto-escalating blink cue policy.
 * - Warm-up grace period prevents nagging on quick phone checks.
 * - Window tightens smoothly after 20 min (0.75x) and 45+ min (0.55x) continuous screen-on time.
 * - Hard 90s cooldown prevents back-to-back cue clusters.
 */
object BlinkPolicy {
  private const val HARD_MIN_COOLDOWN_MS = 90_000L

  data class Preset(
    val warmupMin: Double,
    val minMs: Double,
    val maxMs: Double,
  )

  private val presets = mapOf(
    "light" to Preset(warmupMin = 5.0, minMs = 8 * 60_000.0, maxMs = 12 * 60_000.0),
    "balanced" to Preset(warmupMin = 3.0, minMs = 4 * 60_000.0, maxMs = 8 * 60_000.0),
    "frequent" to Preset(warmupMin = 2.0, minMs = 2.5 * 60_000.0, maxMs = 4.5 * 60_000.0),
  )

  fun warmupSeconds(frequency: String): Long {
    val preset = presets[frequency] ?: return Long.MAX_VALUE
    return (preset.warmupMin * 60.0).toLong()
  }

  fun escalationTier(continuousMinutes: Double, autoEscalate: Boolean): String {
    if (!autoEscalate) return "normal"
    return when {
      continuousMinutes >= 45.0 -> "high"
      continuousMinutes >= 20.0 -> "elevated"
      else -> "normal"
    }
  }

  fun nextDelayMs(frequency: String, continuousMinutes: Double, autoEscalate: Boolean): Long? {
    val preset = presets[frequency] ?: return null
    val multiplier = when (escalationTier(continuousMinutes, autoEscalate)) {
      "high" -> 0.55
      "elevated" -> 0.75
      else -> 1.0
    }

    val minMs = maxOf(HARD_MIN_COOLDOWN_MS, (preset.minMs * multiplier).toLong())
    val maxMs = maxOf(minMs + 10_000L, (preset.maxMs * multiplier).toLong())
    return Random.nextLong(minMs, maxMs + 1L)
  }
}
