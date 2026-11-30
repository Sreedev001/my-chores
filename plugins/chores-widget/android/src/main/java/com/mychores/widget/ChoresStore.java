package com.mychores.widget;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** The copy of the app's data used by the widget, and the date each widget is showing. */
final class ChoresStore {
    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("chores_widget", Context.MODE_PRIVATE);
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    /** A widget returns to today when the day changes. */
    static String selected(Context context, int widgetId) {
        SharedPreferences p = prefs(context);
        String today = today();
        if (!today.equals(p.getString("chosenOn_" + widgetId, ""))) return today;
        return p.getString("date_" + widgetId, today);
    }

    static void select(Context context, int widgetId, String date) {
        prefs(context).edit()
            .putString("date_" + widgetId, date)
            .putString("chosenOn_" + widgetId, today())
            .apply();
    }

    static List<ChoreDates.Row> rows(Context context, int widgetId) {
        List<ChoreDates.Task> tasks = new ArrayList<>();
        List<ChoreDates.Done> history = new ArrayList<>();
        try {
            JSONObject data = new JSONObject(prefs(context).getString("data", "{}"));
            JSONArray list = data.optJSONArray("tasks");
            for (int i = 0; list != null && i < list.length(); i++) {
                JSONObject o = list.getJSONObject(i);
                ChoreDates.Task t = new ChoreDates.Task();
                t.id = o.getString("id");
                t.name = o.getString("name");
                t.unit = o.getString("unit");
                t.every = o.getInt("every");
                t.due = o.getString("due");
                t.lastDone = o.optString("lastDone", "");
                tasks.add(t);
            }
            list = data.optJSONArray("history");
            for (int i = 0; list != null && i < list.length(); i++) {
                JSONObject o = list.getJSONObject(i);
                ChoreDates.Done d = new ChoreDates.Done();
                d.taskId = o.getString("taskId");
                d.name = o.getString("name");
                d.date = o.getString("done");
                history.add(d);
            }
            return ChoreDates.rows(tasks, history, selected(context, widgetId), today());
        } catch (JSONException | RuntimeException e) {
            return new ArrayList<>(); // unreadable data: show an empty list rather than crash
        }
    }
}
