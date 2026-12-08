package expo.modules.aurum

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

class AurumModule : Module() {
    private val ctx get() = requireNotNull(appContext.reactContext).applicationContext

    override fun definition() = ModuleDefinition {
        Name("AurumNative")

        OnCreate { Refresh.schedule(ctx) }

        Function("setAlerts") { json: String -> Store.saveAlerts(ctx, json) }

        Function("getAlerts") { Store.alertsRaw(ctx) }

        // The app's own fresh prices; the widget redraws without fetching again.
        Function("setSnapshot") { json: String ->
            Store.saveSnapshot(ctx, JSONObject(json))
            AurumWidget.renderAll(ctx)
        }

        Function("notify") { title: String, body: String -> Alerts.notify(ctx, title, body) }
    }
}
