package com.mychores.widget;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import java.util.ArrayList;
import java.util.List;

/** Supplies the scrollable list of chores to the widget. */
public class ChoresListService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        Context context = getApplicationContext();
        int id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        return new RemoteViewsFactory() {
            private List<ChoreDates.Row> rows = new ArrayList<>();

            @Override public void onCreate() {}
            @Override public void onDataSetChanged() { rows = ChoresStore.rows(context, id); }
            @Override public void onDestroy() { rows.clear(); }
            @Override public int getCount() { return rows.size(); }

            @Override
            public RemoteViews getViewAt(int position) {
                if (position < 0 || position >= rows.size()) return null;
                RemoteViews item = new RemoteViews(context.getPackageName(), R.layout.chores_widget_item);
                item.setTextViewText(R.id.chores_item_name, rows.get(position).name);
                item.setTextViewText(R.id.chores_item_info, rows.get(position).info);
                item.setOnClickFillInIntent(R.id.chores_item, new Intent());
                return item;
            }

            @Override public RemoteViews getLoadingView() { return null; }
            @Override public int getViewTypeCount() { return 1; }
            @Override public long getItemId(int position) { return position; }
            @Override public boolean hasStableIds() { return false; }
        };
    }
}
