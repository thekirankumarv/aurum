package expo.modules.aurum

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONObject

object Alerts {
    private const val CHANNEL = "price-alerts"
    private val KARAT = mapOf("999" to "24K", "916" to "22K", "750" to "18K", "585" to "14K")
    private val NAME = mapOf("gold" to "Gold", "silver" to "Silver", "platinum" to "Platinum")
    private val UNIT = mapOf("gold" to "per gram", "silver" to "per kg", "platinum" to "per gram")

    // Mirrors due() and fire() in src/lib/alerts.ts.
    fun check(ctx: Context, snap: JSONObject) {
        val list = Store.alerts(ctx)
        var changed = false
        for (i in 0 until list.length()) {
            val a = list.getJSONObject(i)
            if (!a.optBoolean("on") || a.has("firedAt")) continue
            val metal = a.getString("metal")
            val gst = a.optBoolean("gst")
            val price = runCatching { Pricing.price(snap, metal, a.optString("purity", "999"), gst) }.getOrNull() ?: continue
            val target = a.getDouble("target")
            val hit = if (a.getString("cond") == "below") price <= target else price >= target
            if (!hit) continue
            a.put("on", false).put("firedAt", System.currentTimeMillis())
            changed = true
            notify(ctx, title(a), "Now ${Format.inr(price)} ${UNIT[metal]}${if (gst) " incl. GST" else ""}", a.getString("id").hashCode())
        }
        if (changed) Store.saveAlerts(ctx, list.toString())
    }

    private fun title(a: JSONObject): String {
        val metal = a.getString("metal")
        val what = if (metal == "gold") "Gold ${KARAT[a.optString("purity")] ?: "24K"}" else NAME[metal]
        val dir = if (a.getString("cond") == "below") "below" else "above"
        return "$what $dir ${Format.inr(a.getDouble("target"))}"
    }

    fun notify(ctx: Context, title: String, body: String, id: Int = title.hashCode()) {
        if (Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "Price alerts", NotificationManager.IMPORTANCE_HIGH))
        val open = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
        val tap = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        nm.notify(
            id,
            NotificationCompat.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.aurum_stat)
                .setColor(0xFFE5C07B.toInt())
                .setContentTitle(title)
                .setContentText(body)
                .setContentIntent(tap)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .build(),
        )
    }
}

object Format {
    fun inr(n: Double): String {
        val s = Math.round(Math.abs(n)).toString()
        if (s.length <= 3) return "₹$s"
        val last3 = s.takeLast(3)
        val rest = s.dropLast(3).reversed().chunked(2).joinToString(",").reversed()
        return "₹$rest,$last3"
    }

    fun pct(n: Double) = (if (n >= 0) "▲ " else "▼ ") + String.format(java.util.Locale.US, "%.2f%%", Math.abs(n))
}
