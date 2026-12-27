package com.cybersaathi.app.features.quickaccess

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.cybersaathi.app.MainActivity
import com.cybersaathi.app.R

/**
 * Home screen widget providing quick non-sensitive shortcuts to Message, QR, Screenshot, and Emergency Help.
 */
class CyberSaathiWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (appWidgetId in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.cybersaathi_widget)
            views.setOnClickPendingIntent(R.id.widget_btn_message, launchIntent(context, "scan", 1))
            views.setOnClickPendingIntent(R.id.widget_btn_qr, launchIntent(context, "qr", 2))
            views.setOnClickPendingIntent(R.id.widget_btn_screenshot, launchIntent(context, "screenshot", 3))
            views.setOnClickPendingIntent(R.id.widget_btn_emergency, launchIntent(context, "emergency", 4))
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    private fun launchIntent(context: Context, action: String, reqCode: Int): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra("quick_action", action)
        }
        return PendingIntent.getActivity(
            context,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
