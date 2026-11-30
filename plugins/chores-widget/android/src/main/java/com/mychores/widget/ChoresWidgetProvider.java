package com.mychores.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class ChoresWidgetProvider extends AppWidgetProvider {
    private static final String PREVIOUS = "com.mychores.widget.PREVIOUS";
    private static final String NEXT = "com.mychores.widget.NEXT";
    private static final String TODAY = "com.mychores.widget.TODAY";
    private static final String REFRESH = "com.mychores.widget.REFRESH";

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        int id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (PREVIOUS.equals(action) || NEXT.equals(action) || TODAY.equals(action)) {
            if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return;
            String date = TODAY.equals(action) ? ChoresStore.today()
                : ChoreDates.addDays(ChoresStore.selected(context, id), NEXT.equals(action) ? 1 : -1);
            ChoresStore.select(context, id, date);
            update(context, AppWidgetManager.getInstance(context), id);
        } else if (REFRESH.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            refreshAll(context);
        } else {
            super.onReceive(context, intent);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
        scheduleMidnight(context);
    }

    @Override
    public void onDeleted(Context context, int[] ids) {
        SharedPreferences.Editor editor = ChoresStore.prefs(context).edit();
        for (int id : ids) editor.remove("date_" + id).remove("chosenOn_" + id);
        editor.apply();
    }

    @Override
    public void onDisabled(Context context) {
        context.getSystemService(AlarmManager.class).cancel(midnightIntent(context));
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ChoresWidgetProvider.class));
        for (int id : ids) update(context, manager, id);
        if (ids.length > 0) scheduleMidnight(context);
    }

    @SuppressWarnings("deprecation") // the list service also works on older Android versions
    private static void update(Context context, AppWidgetManager manager, int id) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.chores_widget);
        String date = ChoresStore.selected(context, id);
        views.setTextViewText(R.id.chores_date, title(date));
        views.setTextViewText(R.id.chores_empty, date.compareTo(ChoresStore.today()) < 0
            ? "Nothing recorded" : "Nothing due");

        Intent list = new Intent(context, ChoresListService.class)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
            .setData(Uri.parse("chores://list/" + id));
        views.setRemoteAdapter(R.id.chores_list, list);
        views.setEmptyView(R.id.chores_list, R.id.chores_empty);

        views.setOnClickPendingIntent(R.id.chores_prev, button(context, PREVIOUS, id));
        views.setOnClickPendingIntent(R.id.chores_next, button(context, NEXT, id));
        views.setOnClickPendingIntent(R.id.chores_date, button(context, TODAY, id));

        // Tapping a chore or the empty message opens the app.
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open != null) {
            views.setOnClickPendingIntent(R.id.chores_empty, PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            // List rows need a mutable template so each row can add to it.
            views.setPendingIntentTemplate(R.id.chores_list, PendingIntent.getActivity(context, 1, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE));
        }
        manager.updateAppWidget(id, views);
        manager.notifyAppWidgetViewDataChanged(id, R.id.chores_list);
    }

    private static String title(String date) {
        String today = ChoresStore.today();
        try {
            Date d = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(date);
            String text = new SimpleDateFormat("EEE, d MMM", Locale.ENGLISH).format(d);
            if (date.equals(today)) return "Today · " + text;
            if (!date.substring(0, 4).equals(today.substring(0, 4))) {
                return new SimpleDateFormat("d MMM yyyy", Locale.ENGLISH).format(d);
            }
            return text;
        } catch (ParseException e) {
            return date;
        }
    }

    private static PendingIntent button(Context context, String action, int id) {
        Intent intent = new Intent(context, ChoresWidgetProvider.class)
            .setAction(action)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
            .setData(Uri.parse("chores://widget/" + id));
        return PendingIntent.getBroadcast(context, id, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent midnightIntent(Context context) {
        Intent intent = new Intent(context, ChoresWidgetProvider.class).setAction(REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** An inexact alarm just after midnight. It needs no permission and does not wake the phone. */
    private static void scheduleMidnight(Context context) {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_MONTH, 1);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 5);
        context.getSystemService(AlarmManager.class)
            .set(AlarmManager.RTC, c.getTimeInMillis(), midnightIntent(context));
    }
}
