package expo.modules.aurum

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object Store {
    private const val SPARK_GAP = 5 * 60 * 1000L
    private const val SPARK_MAX = 72

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("aurum", Context.MODE_PRIVATE)

    fun snapshot(ctx: Context): JSONObject? =
        prefs(ctx).getString("snapshot", null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    fun saveSnapshot(ctx: Context, snap: JSONObject) {
        prefs(ctx).edit().putString("snapshot", snap.toString()).putBoolean("offline", false).apply()
        recordSpark(ctx, snap)
    }

    fun setOffline(ctx: Context) = prefs(ctx).edit().putBoolean("offline", true).apply()
    fun offline(ctx: Context) = prefs(ctx).getBoolean("offline", false)

    fun alerts(ctx: Context): JSONArray =
        prefs(ctx).getString("alerts", null)?.let { runCatching { JSONArray(it) }.getOrNull() } ?: JSONArray()

    fun alertsRaw(ctx: Context): String? = prefs(ctx).getString("alerts", null)
    fun saveAlerts(ctx: Context, json: String) = prefs(ctx).edit().putString("alerts", json).apply()

    // Today's 24K gold prices for the widget sparkline, at most one point every 5 minutes.
    fun spark(ctx: Context): List<Double> {
        val arr = prefs(ctx).getString("spark", null)?.let { runCatching { JSONArray(it) }.getOrNull() } ?: return emptyList()
        val today = dayOf(System.currentTimeMillis())
        return (0 until arr.length()).map { arr.getJSONArray(it) }
            .filter { dayOf(it.getLong(0)) == today }
            .map { it.getDouble(1) }
    }

    private fun recordSpark(ctx: Context, snap: JSONObject) {
        val at = snap.getLong("at")
        val price = runCatching { Pricing.live(snap, "gold") }.getOrNull() ?: return
        val old = prefs(ctx).getString("spark", null)?.let { runCatching { JSONArray(it) }.getOrNull() } ?: JSONArray()
        val points = (0 until old.length()).map { old.getJSONArray(it) }.filter { dayOf(it.getLong(0)) == dayOf(at) }.toMutableList()
        if (points.isNotEmpty() && at - points.last().getLong(0) < SPARK_GAP) points[points.size - 1] = JSONArray().put(points.last().getLong(0)).put(price)
        else points.add(JSONArray().put(at).put(price))
        val out = JSONArray()
        points.takeLast(SPARK_MAX).forEach { out.put(it) }
        prefs(ctx).edit().putString("spark", out.toString()).apply()
    }

    private fun dayOf(ms: Long) = java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.US).format(java.util.Date(ms))
}
