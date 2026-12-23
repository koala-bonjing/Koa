package expo.modules.koa

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView

/**
 * Draws Koa's optional floating reminders on top of other apps using Android WindowManager:
 * - Blink pill: exact Stitch almond eye + slow blink + drifting iris (non-blocking, auto-dismiss)
 * - Water pill: exact Stitch bouncy teardrop + wave fill + ripple (non-blocking, auto-dismiss)
 * - Morning pill: compact "Good morning · Wash face & brush teeth" banner (non-blocking)
 * - Late-night rest overlay: zero visible buttons, hidden 3s hold-to-exit bypass,
 *   auto-cancelled on calls/screen-off, hard failsafe removal timer.
 */
object OverlayController {
  private val handler = Handler(Looper.getMainLooper())
  private var activePillView: View? = null
  private var pillDismissRunnable: Runnable? = null
  private var activeRestView: View? = null
  private var restTickRunnable: Runnable? = null
  private var restFailsafeRunnable: Runnable? = null
  private var restHoldRunnable: Runnable? = null

  fun canDrawOverlays(context: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      Settings.canDrawOverlays(context)
    } else {
      true
    }
  }

  private fun dp(context: Context, value: Float): Int =
    TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value,
      context.resources.displayMetrics,
    ).toInt()

  private fun windowManager(context: Context): WindowManager =
    context.applicationContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager

  private fun overlayType(): Int =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }

  fun dismissPill(context: Context) {
    handler.post {
      pillDismissRunnable?.let { handler.removeCallbacks(it) }
      pillDismissRunnable = null
      activePillView?.let { v ->
        try {
          windowManager(context).removeView(v)
        } catch (_: Exception) {
        }
      }
      activePillView = null
    }
  }

  fun dismissRestOverlay(context: Context) {
    handler.post {
      restTickRunnable?.let { handler.removeCallbacks(it) }
      restFailsafeRunnable?.let { handler.removeCallbacks(it) }
      restHoldRunnable?.let { handler.removeCallbacks(it) }
      restTickRunnable = null
      restFailsafeRunnable = null
      restHoldRunnable = null
      activeRestView?.let { v ->
        try {
          windowManager(context).removeView(v)
        } catch (_: Exception) {
        }
      }
      activeRestView = null
    }
  }

  fun dismissAll(context: Context) {
    dismissPill(context)
    dismissRestOverlay(context)
  }

  private fun showGlassPill(
    context: Context,
    content: View,
    isDark: Boolean,
    durationMs: Long = 4200L,
  ) {
    if (!canDrawOverlays(context)) return

    handler.post {
      dismissPill(context)
      val appCtx = context.applicationContext

      val container = FrameLayout(appCtx).apply {
        val bg = GradientDrawable().apply {
          shape = GradientDrawable.RECTANGLE
          cornerRadius = dp(appCtx, 999f).toFloat()
          setColor(if (isDark) Color.argb(215, 16, 32, 56) else Color.argb(220, 248, 251, 255))
          setStroke(
            dp(appCtx, 1f),
            if (isDark) Color.argb(72, 211, 228, 254) else Color.argb(200, 255, 255, 255),
          )
        }
        background = bg
        setPadding(dp(appCtx, 18f), dp(appCtx, 10f), dp(appCtx, 18f), dp(appCtx, 10f))
        alpha = 0f
        translationY = -dp(appCtx, 20f).toFloat()
        addView(content)
      }

      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        overlayType(),
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
          WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT,
      ).apply {
        gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        y = dp(appCtx, 42f)
      }

      try {
        windowManager(appCtx).addView(container, params)
        activePillView = container
        container.animate()
          .alpha(1f)
          .translationY(0f)
          .setDuration(260)
          .setInterpolator(DecelerateInterpolator())
          .start()

        val dismissTask = Runnable {
          container.animate()
            .alpha(0f)
            .translationY(-dp(appCtx, 16f).toFloat())
            .setDuration(220)
            .withEndAction { dismissPill(appCtx) }
            .start()
        }
        pillDismissRunnable = dismissTask
        handler.postDelayed(dismissTask, durationMs)
      } catch (_: Exception) {
        activePillView = null
      }
    }
  }

  fun showBlinkPill(context: Context, isDark: Boolean) {
    val eye = BlinkEyeCanvasView(context.applicationContext, isDark)
    val lp = FrameLayout.LayoutParams(dp(context, 48f), dp(context, 28f))
    eye.layoutParams = lp
    showGlassPill(context, eye, isDark, 4200L)
  }

  fun showWaterPill(context: Context, isDark: Boolean) {
    val drop = WaterDropCanvasView(context.applicationContext, isDark)
    val lp = FrameLayout.LayoutParams(dp(context, 48f), dp(context, 28f))
    drop.layoutParams = lp
    showGlassPill(context, drop, isDark, 4400L)
  }

  fun showMorningPill(context: Context, isDark: Boolean, subtitle: String) {
    val appCtx = context.applicationContext
    val row = LinearLayout(appCtx).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    val text = TextView(appCtx).apply {
      text = subtitle
      setTextColor(if (isDark) Color.rgb(234, 242, 255) else Color.rgb(11, 28, 48))
      textSize = 14f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    row.addView(text)
    showGlassPill(appCtx, row, isDark, 5200L)
  }

  /**
   * Late-night calm rest overlay:
   * - Zero visible buttons (minimalist dark glass canvas + sleeping dot + countdown)
   * - Hidden emergency exit: press & hold anywhere for 3s (subtle progress hint appears while holding)
   * - Independent hard failsafe removal timer at (durationSeconds + 5s) so it can NEVER get stuck.
   */
  @SuppressLint("ClickableViewAccessibility")
  fun showLateNightRestOverlay(
    context: Context,
    durationSeconds: Int = 30,
    onCompleted: () -> Unit,
    onBypassed: () -> Unit,
  ) {
    if (!canDrawOverlays(context)) return

    handler.post {
      dismissRestOverlay(context)
      val appCtx = context.applicationContext
      var remaining = durationSeconds.coerceIn(3, 60)

      val root = FrameLayout(appCtx).apply {
        setBackgroundColor(Color.argb(232, 4, 14, 30))
        alpha = 0f
      }

      val center = LinearLayout(appCtx).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setPadding(dp(appCtx, 32f), dp(appCtx, 32f), dp(appCtx, 32f), dp(appCtx, 32f))
      }

      val eye = BlinkEyeCanvasView(appCtx, true).apply {
        layoutParams = LinearLayout.LayoutParams(dp(appCtx, 88f), dp(appCtx, 52f)).apply {
          bottomMargin = dp(appCtx, 20f)
        }
      }

      val titleView = TextView(appCtx).apply {
        text = "Late-night eye rest"
        setTextColor(Color.rgb(234, 242, 255))
        textSize = 22f
        gravity = Gravity.CENTER
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      }

      val countView = TextView(appCtx).apply {
        text = "${remaining}s"
        setTextColor(Color.rgb(69, 223, 164))
        textSize = 54f
        gravity = Gravity.CENTER
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        setPadding(0, dp(appCtx, 12f), 0, dp(appCtx, 8f))
      }

      val subView = TextView(appCtx).apply {
        text = "Close your eyes or look away until the timer fades."
        setTextColor(Color.rgb(174, 192, 218))
        textSize = 15f
        gravity = Gravity.CENTER
      }

      val holdHint = TextView(appCtx).apply {
        text = "Keep holding to exit..."
        setTextColor(Color.argb(170, 174, 192, 218))
        textSize = 12f
        gravity = Gravity.CENTER
        alpha = 0f
        setPadding(0, dp(appCtx, 28f), 0, dp(appCtx, 6f))
      }

      val holdProgress = ProgressBar(appCtx, null, android.R.attr.progressBarStyleHorizontal).apply {
        max = 100
        progress = 0
        alpha = 0f
        layoutParams = LinearLayout.LayoutParams(dp(appCtx, 160f), dp(appCtx, 6f))
      }

      center.addView(eye)
      center.addView(titleView)
      center.addView(countView)
      center.addView(subView)
      center.addView(holdHint)
      center.addView(holdProgress)

      root.addView(
        center,
        FrameLayout.LayoutParams(
          FrameLayout.LayoutParams.MATCH_PARENT,
          FrameLayout.LayoutParams.WRAP_CONTENT,
          Gravity.CENTER,
        ),
      )

      var holdAnimator: ValueAnimator? = null
      root.setOnTouchListener { _, event ->
        when (event.action) {
          MotionEvent.ACTION_DOWN -> {
            holdHint.animate().alpha(1f).setDuration(180).start()
            holdProgress.animate().alpha(1f).setDuration(180).start()
            holdAnimator?.cancel()
            holdAnimator = ValueAnimator.ofInt(0, 100).apply {
              duration = 3000L
              addUpdateListener { holdProgress.progress = it.animatedValue as Int }
              start()
            }
            val bypass = Runnable {
              dismissRestOverlay(appCtx)
              onBypassed()
            }
            restHoldRunnable = bypass
            handler.postDelayed(bypass, 3000L)
          }
          MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
            restHoldRunnable?.let { handler.removeCallbacks(it) }
            restHoldRunnable = null
            holdAnimator?.cancel()
            holdProgress.progress = 0
            holdHint.animate().alpha(0f).setDuration(150).start()
            holdProgress.animate().alpha(0f).setDuration(150).start()
          }
        }
        true
      }

      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.MATCH_PARENT,
        overlayType(),
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
          WindowManager.LayoutParams.FLAG_FULLSCREEN,
        PixelFormat.TRANSLUCENT,
      )

      try {
        windowManager(appCtx).addView(root, params)
        activeRestView = root
        root.animate().alpha(1f).setDuration(260).start()

        val ticker = object : Runnable {
          override fun run() {
            remaining -= 1
            if (remaining <= 0) {
              root.animate().alpha(0f).setDuration(260).withEndAction {
                dismissRestOverlay(appCtx)
                onCompleted()
              }.start()
              return
            }
            countView.text = "${remaining}s"
            handler.postDelayed(this, 1000L)
          }
        }
        restTickRunnable = ticker
        handler.postDelayed(ticker, 1000L)

        // Independent hard failsafe guarantees cleanup even if animations stall.
        val failsafe = Runnable {
          dismissRestOverlay(appCtx)
        }
        restFailsafeRunnable = failsafe
        handler.postDelayed(failsafe, (durationSeconds + 5) * 1000L)
      } catch (_: Exception) {
        activeRestView = null
      }
    }
  }

  /** Native Canvas port of the Stitch Floating Blink Reminder Pill eye. */
  private class BlinkEyeCanvasView(context: Context, isDark: Boolean) : View(context) {
    private val strokeColor = if (isDark) Color.rgb(234, 242, 255) else Color.rgb(17, 17, 17)
    private val accentColor = if (isDark) Color.rgb(69, 223, 164) else Color.rgb(0, 105, 73)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private var lidScale = 1f
    private var irisShift = 0f

    private val blinkAnim = ValueAnimator.ofFloat(0f, 1f).apply {
      duration = 3200L
      repeatCount = ValueAnimator.INFINITE
      interpolator = AccelerateDecelerateInterpolator()
      addUpdateListener {
        val t = it.animatedValue as Float
        lidScale = when {
          t in 0.42f..0.48f -> 1f - ((t - 0.42f) / 0.06f) * 0.92f
          t in 0.48f..0.55f -> 0.08f + ((t - 0.48f) / 0.07f) * 0.92f
          else -> 1f
        }
        irisShift = Math.sin(t * Math.PI * 2).toFloat() * 0.1f
        invalidate()
      }
    }

    override fun onAttachedToWindow() {
      super.onAttachedToWindow()
      blinkAnim.start()
    }

    override fun onDetachedFromWindow() {
      blinkAnim.cancel()
      super.onDetachedFromWindow()
    }

    override fun onDraw(canvas: Canvas) {
      val w = width.toFloat()
      val h = height.toFloat()
      val cx = w / 2f
      val cy = h / 2f

      canvas.save()
      canvas.scale(1f, lidScale, cx, cy)

      val eyePath = Path().apply {
        moveTo(w * 0.08f, cy)
        cubicTo(w * 0.25f, h * 0.08f, w * 0.75f, h * 0.08f, w * 0.92f, cy)
        cubicTo(w * 0.75f, h * 0.92f, w * 0.25f, h * 0.92f, w * 0.08f, cy)
        close()
      }

      paint.style = Paint.Style.STROKE
      paint.color = strokeColor
      paint.strokeWidth = h * 0.085f
      canvas.drawPath(eyePath, paint)

      canvas.save()
      canvas.clipPath(eyePath)
      val ix = cx + w * irisShift
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = h * 0.08f
      canvas.drawCircle(ix, cy, h * 0.29f, paint)
      paint.style = Paint.Style.FILL
      paint.color = accentColor
      canvas.drawCircle(ix, cy, h * 0.16f, paint)
      paint.color = Color.WHITE
      canvas.drawCircle(ix - h * 0.06f, cy - h * 0.06f, h * 0.055f, paint)
      canvas.restore()

      canvas.restore()
    }
  }

  /** Native Canvas port of the Stitch Floating Water Reminder Pill bouncy droplet. */
  private class WaterDropCanvasView(context: Context, isDark: Boolean) : View(context) {
    private val strokeColor = if (isDark) Color.rgb(122, 176, 255) else Color.rgb(0, 88, 190)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private var phase = 0f

    private val dropAnim = ValueAnimator.ofFloat(0f, 1f).apply {
      duration = 2600L
      repeatCount = ValueAnimator.INFINITE
      interpolator = AccelerateDecelerateInterpolator()
      addUpdateListener {
        phase = it.animatedValue as Float
        invalidate()
      }
    }

    override fun onAttachedToWindow() {
      super.onAttachedToWindow()
      dropAnim.start()
    }

    override fun onDetachedFromWindow() {
      dropAnim.cancel()
      super.onDetachedFromWindow()
    }

    override fun onDraw(canvas: Canvas) {
      val w = width.toFloat()
      val h = height.toFloat()
      val cx = w / 2f

      val bounce = -Math.abs(Math.sin(phase * Math.PI * 2)).toFloat() * h * 0.14f
      val rippleProgress = ((phase - 0.2f).coerceIn(0f, 0.45f)) / 0.45f

      if (rippleProgress > 0f && rippleProgress < 1f) {
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = h * 0.05f
        paint.color = Color.argb(
          ((1f - rippleProgress) * 165).toInt(),
          Color.red(strokeColor),
          Color.green(strokeColor),
          Color.blue(strokeColor),
        )
        val rx = w * (0.14f + rippleProgress * 0.18f)
        val ry = h * (0.06f + rippleProgress * 0.05f)
        canvas.drawOval(RectF(cx - rx, h * 0.85f - ry, cx + rx, h * 0.85f + ry), paint)
      }

      canvas.save()
      canvas.translate(0f, bounce)

      val drop = Path().apply {
        moveTo(cx, h * 0.14f)
        cubicTo(cx + w * 0.18f, h * 0.45f, cx + w * 0.18f, h * 0.82f, cx, h * 0.82f)
        cubicTo(cx - w * 0.18f, h * 0.82f, cx - w * 0.18f, h * 0.45f, cx, h * 0.14f)
        close()
      }

      canvas.save()
      canvas.clipPath(drop)
      val waveY = h * (0.58f - Math.sin(phase * Math.PI * 2).toFloat() * 0.08f)
      paint.style = Paint.Style.FILL
      paint.color = strokeColor
      canvas.drawRect(0f, waveY, w, h, paint)
      canvas.restore()

      paint.style = Paint.Style.STROKE
      paint.color = strokeColor
      paint.strokeWidth = h * 0.085f
      canvas.drawPath(drop, paint)

      canvas.restore()
    }
  }
}
