package expo.modules.aurum

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.os.Build
import android.util.SizeF
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.DateFormat
import java.util.Date

class AurumWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
        renderAll(ctx)
        Refresh.schedule(ctx)
        Refresh.now(ctx)
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        super.onReceive(ctx, intent)
        if (intent.action == REFRESH) {
            renderAll(ctx, "Updating…")
            Refresh.now(ctx)
        }
    }

    companion object {
        private const val REFRESH = "expo.modules.aurum.REFRESH"
        private const val STALE = 30 * 60 * 1000L

        fun renderAll(ctx: Context, override: String? = null) {
            val manager = AppWidgetManager.getInstance(ctx)
            val ids = manager.getAppWidgetIds(ComponentName(ctx, AurumWidget::class.java))
            if (ids.isEmpty()) return
            val snap = Store.snapshot(ctx)
            val views = if (Build.VERSION.SDK_INT >= 31) {
                RemoteViews(
                    mapOf(
                        SizeF(110f, 40f) to small(ctx, snap),
                        SizeF(250f, 40f) to wide(ctx, snap, override),
                        SizeF(250f, 150f) to medium(ctx, snap, override),
                    ),
                )
            } else {
                medium(ctx, snap, override)
            }
            ids.forEach { manager.updateAppWidget(it, views) }
        }

        private fun openApp(ctx: Context): PendingIntent =
            PendingIntent.getActivity(ctx, 1, ctx.packageManager.getLaunchIntentForPackage(ctx.packageName), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

        private fun refreshIntent(ctx: Context): PendingIntent =
            PendingIntent.getBroadcast(ctx, 0, Intent(ctx, AurumWidget::class.java).setAction(REFRESH), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

        private fun change(snap: JSONObject): Double {
            snap.optJSONObject("dayChange")?.optDouble("gold")?.takeIf { !it.isNaN() }?.let { return it }
            val ref = Pricing.ibjaPrice(snap, "gold")
            return if (ref > 0) (Pricing.price(snap, "gold") - ref) / ref * 100 else 0.0
        }

        // Resolved by the launcher at inflate time on Android 12+, so the colour follows day/night switches.
        private fun RemoteViews.textColor(ctx: Context, id: Int, color: Int) {
            if (Build.VERSION.SDK_INT >= 31) setColorStateList(id, "setTextColor", color) else setTextColor(id, ctx.getColor(color))
        }

        private fun status(ctx: Context, snap: JSONObject?, override: String?): Pair<String, Int> {
            if (override != null) return override to R.color.aurum_accent
            if (snap == null) return "Tap ⟳ to load" to R.color.aurum_muted
            val at = snap.optLong("at")
            val time = DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(at))
            return when {
                Store.offline(ctx) -> "Offline · $time" to R.color.aurum_warn
                System.currentTimeMillis() - at > STALE -> "Updated $time" to R.color.aurum_muted
                else -> "● Live · $time" to R.color.aurum_up
            }
        }

        private fun medium(ctx: Context, snap: JSONObject?, override: String?) = RemoteViews(ctx.packageName, R.layout.aurum_widget_medium).apply {
            setOnClickPendingIntent(R.id.root, openApp(ctx))
            setOnClickPendingIntent(R.id.refresh, refreshIntent(ctx))
            val (text, color) = status(ctx, snap, override)
            setTextViewText(R.id.status, text)
            textColor(ctx, R.id.status, color)
            if (snap == null) return@apply
            val ch = change(snap)
            val up = ch >= 0
            val p24 = Pricing.price(snap, "gold")
            setTextViewText(R.id.gst24, "24K · incl. GST ${Format.inr(p24 * Pricing.GST)}")
            setTextViewText(R.id.price24, Format.inr(p24))
            setViewVisibility(R.id.change, android.view.View.VISIBLE)
            setTextViewText(R.id.change, "${Format.pct(ch)} today")
            textColor(ctx, R.id.change, if (up) R.color.aurum_up else R.color.aurum_down)
            setInt(R.id.change, "setBackgroundResource", if (up) R.drawable.aurum_pill_up else R.drawable.aurum_pill_down)
            setTextViewText(R.id.k22, "22K  ${Format.inr(Pricing.price(snap, "gold", "916"))}")
            setTextViewText(R.id.k18, "18K  ${Format.inr(Pricing.price(snap, "gold", "750"))}")
            setTextViewText(R.id.ag, "Ag  ${Format.inr(Pricing.price(snap, "silver"))}/kg")
            spark(ctx, Store.spark(ctx), ctx.getColor(if (up) R.color.aurum_up else R.color.aurum_down))?.let { setImageViewBitmap(R.id.spark, it) }
        }

        private fun small(ctx: Context, snap: JSONObject?) = RemoteViews(ctx.packageName, R.layout.aurum_widget_small).apply {
            setOnClickPendingIntent(R.id.root, openApp(ctx))
            if (snap == null) return@apply
            val ch = change(snap)
            setTextViewText(R.id.price22, Format.inr(Pricing.price(snap, "gold", "916")))
            setTextViewText(R.id.change, Format.pct(ch))
            textColor(ctx, R.id.change, if (ch >= 0) R.color.aurum_up else R.color.aurum_down)
        }

        private fun wide(ctx: Context, snap: JSONObject?, override: String?) = RemoteViews(ctx.packageName, R.layout.aurum_widget_wide).apply {
            setOnClickPendingIntent(R.id.root, openApp(ctx))
            val (text, color) = status(ctx, snap, override)
            setTextViewText(R.id.status, text)
            textColor(ctx, R.id.status, color)
            if (snap == null) return@apply
            val ch = change(snap)
            val p22 = Pricing.price(snap, "gold", "916")
            setTextViewText(R.id.price24, Format.inr(Pricing.price(snap, "gold")))
            setTextViewText(R.id.change, Format.pct(ch))
            textColor(ctx, R.id.change, if (ch >= 0) R.color.aurum_up else R.color.aurum_down)
            setTextViewText(R.id.price22, Format.inr(p22))
            setTextViewText(R.id.gst22, "${Format.inr(p22 * Pricing.GST)} w/ GST")
            setTextViewText(R.id.priceAg, Format.inr(Pricing.price(snap, "silver")))
        }

        private fun spark(ctx: Context, points: List<Double>, color: Int): Bitmap? {
            if (points.size < 2) return null
            val d = ctx.resources.displayMetrics.density
            val w = (140 * d).toInt()
            val h = (56 * d).toInt()
            val pad = 4 * d
            val min = points.min()
            val span = (points.max() - min).takeIf { it > 0 } ?: 1.0
            val line = Path()
            points.forEachIndexed { i, v ->
                val x = i * w.toFloat() / (points.size - 1)
                val y = (pad + (1 - (v - min) / span) * (h - 2 * pad)).toFloat()
                if (i == 0) line.moveTo(x, y) else line.lineTo(x, y)
            }
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val area = Path(line).apply {
                lineTo(w.toFloat(), h.toFloat())
                lineTo(0f, h.toFloat())
                close()
            }
            val fade = color and 0x00FFFFFF
            c.drawPath(area, Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = LinearGradient(0f, 0f, 0f, h.toFloat(), fade or 0x47000000, fade, Shader.TileMode.CLAMP) })
            c.drawPath(
                line,
                Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    style = Paint.Style.STROKE
                    strokeWidth = 2 * d
                    strokeCap = Paint.Cap.ROUND
                    strokeJoin = Paint.Join.ROUND
                    this.color = color
                },
            )
            return bmp
        }
    }
}
