package com.mychores.widget;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.os.Build;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ChoresWidget")
public class ChoresWidgetPlugin extends Plugin {
    /** Receives the latest tasks from the app and redraws the widgets. */
    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("Missing data");
            return;
        }
        ChoresStore.prefs(getContext()).edit().putString("data", data).apply();
        ChoresWidgetProvider.refreshAll(getContext());
        call.resolve();
    }

    /** Asks the home screen to add the widget. Not every home screen supports this. */
    @PluginMethod
    public void pin(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
            if (manager.isRequestPinAppWidgetSupported() && manager.requestPinAppWidget(
                    new ComponentName(getContext(), ChoresWidgetProvider.class), null, null)) {
                call.resolve();
                return;
            }
        }
        call.reject("Not supported");
    }
}
