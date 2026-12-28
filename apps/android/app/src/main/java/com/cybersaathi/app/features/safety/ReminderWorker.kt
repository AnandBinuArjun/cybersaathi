package com.cybersaathi.app.features.safety

import android.Manifest
import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.work.*
import androidx.work.ListenableWorker.Result
import com.cybersaathi.app.MainActivity
import java.time.LocalTime
import java.util.concurrent.TimeUnit
import org.json.JSONObject

private const val NAME = "safety-checkup"
private const val ID = 730
private fun Context.settings() = getSharedPreferences(NAME, Context.MODE_PRIVATE)
internal fun isQuiet(hour: Int) = hour < 8 || hour >= 20

class ReminderWorker(private val app: Context, params: WorkerParameters) : Worker(app, params) {
    override fun doWork(): Result {
        val prefs = app.settings()
        if (prefs.getInt("days", 0) == 0 || isStopped) return Result.success()
        if (isQuiet(LocalTime.now().hour)) return Result.retry()
        val notifications = app.getSystemService(NotificationManager::class.java) ?: return Result.failure()
        if (!notifications.areNotificationsEnabled()) return Result.success()
        if (Build.VERSION.SDK_INT >= 33 &&
            app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return Result.success()
        val language = if (prefs.getBoolean("ml", false)) "ml" else "en"
        val copy = app.assets.open("$language.json").bufferedReader().use { JSONObject(it.readText()) }
        notifications.createNotificationChannel(NotificationChannel(
            NAME, copy.getString("remind"), NotificationManager.IMPORTANCE_LOW
        ))
        val intent = Intent(app, MainActivity::class.java).putExtra("quick_action", "checkup")
        val open = PendingIntent.getActivity(app, ID, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = Notification.Builder(app, NAME)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(copy.getString("lock"))
            .setContentIntent(open)
            .setVisibility(Notification.VISIBILITY_SECRET)
            .setAutoCancel(true)
            .build()
        if (!isStopped && prefs.getInt("days", 0) > 0) notifications.notify(ID, notification)
        return Result.success()
    }
}

@Composable
internal fun ReminderControls(copy: JSONObject, ml: Boolean) {
    val context = LocalContext.current
    val prefs = remember { context.settings() }
    val manager = remember { WorkManager.getInstance(context) }
    val notifications = context.getSystemService(NotificationManager::class.java) ?: return
    var days by remember { mutableIntStateOf(prefs.getInt("days", 0)) }
    var request by remember { mutableIntStateOf(0) }
    var notice by remember { mutableStateOf("") }
    fun schedule(interval: Int, delay: Int = interval) {
        if (interval > 0 && (!notifications.areNotificationsEnabled() ||
                notifications.getNotificationChannel(NAME)?.importance == NotificationManager.IMPORTANCE_NONE)) {
            notice = copy.getString("permission")
            return
        }
        prefs.edit().putInt("days", interval).putBoolean("ml", ml).apply()
        notifications.cancel(ID)
        if (interval == 0) manager.cancelUniqueWork(NAME)
        else {
            val task = PeriodicWorkRequestBuilder<ReminderWorker>(interval.toLong(), TimeUnit.DAYS)
                .setInitialDelay(delay.toLong(), TimeUnit.DAYS)
                .setBackoffCriteria(BackoffPolicy.LINEAR, 1, TimeUnit.HOURS)
                .build()
            manager.enqueueUniquePeriodicWork(NAME, ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE, task)
        }
        days = interval
        notice = if (delay != interval) copy.getString("later") else ""
    }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        if (it && request > 0) schedule(request) else notice = copy.getString("permission")
    }
    Text(copy.getString("quiet"))
    for (interval in listOf(7, 30)) {
        OutlinedButton(onClick = {
            if (Build.VERSION.SDK_INT >= 33 &&
                context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                request = interval
                launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
            } else schedule(interval)
        }) { Text((if (days == interval) "✓ " else "") + copy.getString(if (interval == 7) "weekly" else "monthly")) }
    }
    if (days > 0) {
        OutlinedButton(onClick = { schedule(days, 1) }) { Text(copy.getString("later")) }
        OutlinedButton(onClick = { schedule(0) }) { Text(copy.getString("off")) }
    }
    if (notice.isNotEmpty()) Text(notice)
}
