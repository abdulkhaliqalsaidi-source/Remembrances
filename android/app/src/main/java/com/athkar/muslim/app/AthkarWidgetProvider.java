package com.athkar.muslim.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class AthkarWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_NEXT_THIKR = "com.athkar.muslim.app.ACTION_WIDGET_NEXT";
    private static final String PREFS_NAME = "athkar_widget_prefs";
    private static final String KEY_INDEX = "thikr_index";

    private static final String[][] CURATED_ATHKAR = {
        {"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ", "متفق عليه"},
        {"لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", "متفق عليه"},
        {"لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", "متفق عليه"},
        {"أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ", "رواه أبو داود والترمذي"},
        {"اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ", "رواه مسلم"},
        {"يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ", "رواه النسائي والحاكم"},
        {"رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", "سورة البقرة: 201"},
        {"حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", "رواه أبو داود"}
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_NEXT_THIKR.equals(intent.getAction())) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            int cur = prefs.getInt(KEY_INDEX, 0);
            int next = (cur + 1) % CURATED_ATHKAR.length;
            prefs.edit().putInt(KEY_INDEX, next).apply();

            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, AthkarWidgetProvider.class));
            onUpdate(context, manager, ids);
        }
    }

    private static void updateAppWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int idx = Math.abs(prefs.getInt(KEY_INDEX, 0)) % CURATED_ATHKAR.length;
        String[] entry = CURATED_ATHKAR[idx];

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.athkar_widget_layout);
        views.setTextViewText(R.id.widget_thikr_text, entry[0]);
        views.setTextViewText(R.id.widget_source_text, entry[1]);

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
            context,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_thikr_text, openPending);
        views.setOnClickPendingIntent(R.id.widget_title, openPending);

        Intent nextIntent = new Intent(context, AthkarWidgetProvider.class);
        nextIntent.setAction(ACTION_NEXT_THIKR);
        PendingIntent nextPending = PendingIntent.getBroadcast(
            context,
            1,
            nextIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_next_btn, nextPending);

        manager.updateAppWidget(widgetId, views);
    }
}
