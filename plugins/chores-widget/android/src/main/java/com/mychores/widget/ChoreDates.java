package com.mychores.widget;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.GregorianCalendar;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/** The same date rules as the app (www/logic.js and www/app.js). Dates are "YYYY-MM-DD". */
final class ChoreDates {
    static final class Task {
        String id, name, unit, due, lastDone;
        int every;
    }

    static final class Done {
        String taskId, name, date;
    }

    static final class Row {
        final String name, info, sortKey;
        Row(String name, String info, String sortKey) {
            this.name = name;
            this.info = info;
            this.sortKey = sortKey;
        }
    }

    private static GregorianCalendar toDate(String text) {
        GregorianCalendar c = new GregorianCalendar(TimeZone.getTimeZone("UTC"), Locale.US);
        c.setGregorianChange(new Date(Long.MIN_VALUE));
        c.clear();
        String[] p = text.split("-");
        c.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]));
        return c;
    }

    private static String toText(Calendar c) {
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR),
            c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static String addDays(String date, int days) {
        GregorianCalendar c = toDate(date);
        c.add(Calendar.DAY_OF_MONTH, days);
        return toText(c);
    }

    static int daysBetween(String from, String to) {
        return (int) Math.round((toDate(to).getTimeInMillis() - toDate(from).getTimeInMillis()) / 86400000.0);
    }

    static boolean occursOn(String first, int every, String unit, String date) {
        int gap = daysBetween(first, date);
        if (gap < 0) return false;
        if (!unit.equals("month")) return gap % (every * (unit.equals("week") ? 7 : 1)) == 0;
        GregorianCalendar a = toDate(first), b = toDate(date);
        int months = (b.get(Calendar.YEAR) - a.get(Calendar.YEAR)) * 12
            + b.get(Calendar.MONTH) - a.get(Calendar.MONTH);
        // Calendar stops at the month end, e.g. 31 Jan + 1 month = end of Feb.
        a.add(Calendar.MONTH, months);
        return months % every == 0 && toText(a).equals(date);
    }

    /** The chores to list for a date: done (past), due (today) or scheduled (future). */
    static List<Row> rows(List<Task> tasks, List<Done> history, String date, String today) {
        List<Row> rows = new ArrayList<>();
        if (date.compareTo(today) < 0) {
            List<String> recorded = new ArrayList<>();
            for (Done d : history) {
                if (!d.date.equals(date)) continue;
                recorded.add(d.taskId);
                rows.add(new Row(d.name, "Done", d.name));
            }
            for (Task t : tasks) {
                if (date.equals(t.lastDone) && !recorded.contains(t.id)) rows.add(new Row(t.name, "Done", t.name));
            }
        } else {
            for (Task t : tasks) {
                String info;
                if (date.equals(today)) {
                    if (t.due.compareTo(today) > 0) continue;
                    int late = daysBetween(t.due, today);
                    info = late > 0 ? "Overdue by " + late + (late == 1 ? " day" : " days") : "Due today";
                } else {
                    // Overdue tasks are assumed to be done today.
                    String first = t.due.compareTo(today) > 0 ? t.due : today;
                    if (!occursOn(first, t.every, t.unit, date)) continue;
                    info = "Scheduled";
                }
                rows.add(new Row(t.name, info, t.due));
            }
        }
        Collections.sort(rows, (x, y) -> x.sortKey.compareTo(y.sortKey));
        return rows;
    }
}
