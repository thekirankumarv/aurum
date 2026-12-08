package expo.modules.aurum

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

// Same model as src/lib/price.ts: world spot × USD/INR, scaled by a factor re-snapshotted whenever IBJA publishes a new rate.
object Pricing {
    private const val SWISSQUOTE = "https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument"
    private const val FX_URL = "https://query1.finance.yahoo.com/v8/finance/chart/USDINR=X"
    private const val IBJA_URL = "https://ibjarates.com/"
    private const val GRAMS_PER_OZ = 31.1034768
    private const val IBJA_EVERY = 10 * 60 * 1000L
    const val GST = 1.03

    val METALS = listOf("gold", "silver", "platinum")
    private val CODE = mapOf("gold" to "XAU", "silver" to "XAG", "platinum" to "XPT")
    private val UNIT_GRAMS = mapOf("gold" to 1.0, "silver" to 1000.0, "platinum" to 1.0)
    private val PURITIES = listOf("999", "916", "750", "585")

    private fun get(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = 15_000
        c.setRequestProperty("User-Agent", "Mozilla/5.0")
        try {
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    private fun spot(metal: String): Double {
        val q = JSONArray(get("$SWISSQUOTE/${CODE[metal]}/USD")).getJSONObject(0)
            .getJSONArray("spreadProfilePrices").getJSONObject(0)
        return (q.getDouble("bid") + q.getDouble("ask")) / 2
    }

    private fun usdinr() = JSONObject(get(FX_URL)).getJSONObject("chart").getJSONArray("result")
        .getJSONObject(0).getJSONObject("meta").getDouble("regularMarketPrice")

    private fun dayChange(symbol: String): Double? = runCatching {
        val meta = JSONObject(get("https://query1.finance.yahoo.com/v8/finance/chart/$symbol")).getJSONObject("chart")
            .getJSONArray("result").getJSONObject(0).getJSONObject("meta")
        (meta.getDouble("regularMarketPrice") / meta.getDouble("chartPreviousClose") - 1) * 100
    }.getOrNull()

    private fun label(html: String, id: String) =
        Regex("""id="$id">([0-9.]+)""").find(html)?.groupValues?.get(1)?.toDoubleOrNull() ?: 0.0

    private fun ibja(): JSONObject? = runCatching {
        val html = get(IBJA_URL)
        fun pick(id: String) = label(html, "${id}_PM").takeIf { it > 0 } ?: label(html, "${id}_AM")
        val gold = JSONObject()
        PURITIES.forEach { gold.put(it, pick("lblGold$it") / 10) }
        val silver = pick("lblSilver999")
        val platinum = pick("lblPlatinum999") / 10
        if (gold.getDouble("999") <= 0 || silver <= 0 || platinum <= 0) return null
        JSONObject()
            .put("session", if (label(html, "lblGold999_PM") > 0) "PM" else "AM")
            .put("gold", gold).put("silver", silver).put("platinum", platinum)
    }.getOrNull()

    fun ibjaRate(ibja: JSONObject, metal: String) =
        if (metal == "gold") ibja.getJSONObject("gold").getDouble("999") else ibja.getDouble(metal)

    fun international(spot: JSONObject, metal: String) =
        spot.getDouble(metal) * spot.getDouble("usdinr") * UNIT_GRAMS.getValue(metal) / GRAMS_PER_OZ

    fun live(snap: JSONObject, metal: String): Double =
        international(snap.getJSONObject("spot"), metal) * snap.getJSONObject("cal").getJSONObject(metal).getDouble("factor")

    fun ratio(snap: JSONObject, purity: String): Double {
        val gold = snap.getJSONObject("ibja").getJSONObject("gold")
        return gold.optDouble(purity, 0.0) / gold.getDouble("999")
    }

    fun price(snap: JSONObject, metal: String, purity: String = "999", gst: Boolean = false): Double {
        val r = if (metal == "gold") ratio(snap, purity) else 1.0
        return live(snap, metal) * r * (if (gst) GST else 1.0)
    }

    fun ibjaPrice(snap: JSONObject, metal: String, purity: String = "999"): Double {
        val r = if (metal == "gold") ratio(snap, purity) else 1.0
        return ibjaRate(snap.getJSONObject("ibja"), metal) * r
    }

    fun refresh(ctx: Context) {
        val prev = Store.snapshot(ctx)
        val s = JSONObject().put("usdinr", usdinr())
        METALS.forEach { s.put(it, spot(it)) }
        val fresh = if (prev == null || System.currentTimeMillis() - prev.optLong("ibjaAt") > IBJA_EVERY) ibja() else null
        val ib = fresh ?: prev?.optJSONObject("ibja") ?: error("IBJA unavailable")
        val prevCal = prev?.optJSONObject("cal")
        val cal = JSONObject()
        METALS.forEach { m ->
            val rate = ibjaRate(ib, m)
            val old = prevCal?.optJSONObject(m)
            cal.put(
                m,
                if (old != null && old.optDouble("ibja") == rate && old.optDouble("factor") > 0) old
                else JSONObject().put("ibja", rate).put("factor", rate / international(s, m)),
            )
        }
        val now = System.currentTimeMillis()
        Store.saveSnapshot(
            ctx,
            JSONObject().put("at", now).put("ibjaAt", if (fresh != null) now else prev?.optLong("ibjaAt") ?: 0L)
                .put("spot", s).put("ibja", ib).put("cal", cal)
                .put("dayChange", JSONObject().put("gold", dayChange("GC=F") ?: prev?.optJSONObject("dayChange")?.opt("gold"))),
        )
    }
}
