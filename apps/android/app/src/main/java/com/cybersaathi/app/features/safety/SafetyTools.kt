package com.cybersaathi.app.features.safety

import android.content.Intent
import android.provider.CalendarContract
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONObject

internal fun findSignals(input: String, terms: List<List<String>>): List<Pair<Int, Int>> =
    input.take(10_000).lineSequence().mapIndexed { index, line ->
        val normalized = line.lowercase().trim().replace(Regex("\\s+"), " ")
        terms.indices.filter { rule -> terms[rule].any { normalized.contains(it) } }
            .map { index to it }
    }.flatten().take(20).toList()

@Composable
fun SafetyTools(isMl: Boolean) {
    val context = LocalContext.current
    val copy = remember(isMl) {
        val file = if (isMl) "ml.json" else "en.json"
        context.assets.open(file).bufferedReader().use { JSONObject(it.readText()) }
    }
    fun t(key: String) = copy.getString(key)
    var open by remember { mutableStateOf(false) }
    var section by remember(isMl, open) { mutableStateOf("") }
    OutlinedButton(onClick = { open = !open }, modifier = Modifier.fillMaxWidth()) {
        Text(t(if (open) "clear" else "title"), fontSize = 18.sp)
    }
    if (!open) return
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        for (key in listOf("pay", "chat", "learn", "radar")) {
            if (section.isEmpty() || section == key) {
                Button(onClick = { section = if (section == key) "" else key }, modifier = Modifier.fillMaxWidth()) {
                    Text(t(key), fontSize = 18.sp)
                }
            }
        }
        when (section) {
            "chat" -> {
                var input by remember { mutableStateOf("") }
                var results by remember { mutableStateOf<List<Pair<Int, Int>>?>(null) }
                val rules = copy.getJSONArray("rules")
                Text(t("hint"))
                OutlinedTextField(value = input, onValueChange = {
                    if (it.length <= 10_000) { input = it; results = null }
                }, modifier = Modifier.fillMaxWidth(), minLines = 3, maxLines = 6)
                Button(enabled = input.isNotBlank(), onClick = {
                    results = findSignals(input, List(rules.length()) { i ->
                        val words = rules.getJSONObject(i).getJSONArray("terms")
                        List(words.length()) { words.getString(it) }
                    })
                }) { Text(t("check")) }
                results?.let { matches ->
                    Text(t(if (matches.isEmpty()) "none" else "caution"))
                    val lines = input.lines()
                    matches.forEach { (i, r) ->
                        Text("${i + 1} · ${rules.getJSONObject(r).getString("label")}")
                        Text(lines[i].take(160))
                    }
                }
            }
            "pay" -> {
                Text(t("verify"))
                val payments = copy.getJSONArray("payments")
                repeat(payments.length()) { i ->
                    val item = payments.getJSONObject(i)
                    var selected by remember { mutableStateOf(false) }
                    Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth().toggleable(selected,
                            role = androidx.compose.ui.semantics.Role.Checkbox,
                            onValueChange = { selected = it }).padding(vertical = 12.dp)) {
                        Checkbox(checked = selected, onCheckedChange = null)
                        Spacer(Modifier.width(12.dp))
                        Text(item.getString("question"))
                    }
                    if (selected) Text(item.getString("advice"), color = MaterialTheme.colorScheme.primary)
                }
            }
            "learn" -> {
                val lessons = copy.getJSONArray("lessons")
                val prefs = remember { context.getSharedPreferences("safety_lessons", 0) }
                var index by remember { mutableIntStateOf(prefs.getInt("next", 0) % lessons.length()) }
                var choice by remember(index) { mutableIntStateOf(-1) }
                val lesson = lessons.getJSONObject(index)
                val options = lesson.getJSONArray("options")
                Text("${index + 1}/${lessons.length()} · ${lesson.getString("question")}")
                repeat(options.length()) { i ->
                    OutlinedButton(onClick = { choice = i }) { Text(options.getString(i)) }
                }
                if (choice >= 0) {
                    val answer = lesson.getInt("answer")
                    Text((if (choice == answer) "✓ " else "✗ ") + options.getString(choice))
                    Text("✓ " + options.getString(answer) + " — " + lesson.getString("why"))
                    Button(onClick = {
                        index = (index + 1) % lessons.length()
                        prefs.edit().putInt("next", index).apply()
                    }) { Text(t("next")) }
                }
            }
            "radar" -> {
                Text(t("review"))
                val sources = copy.getJSONArray("sources")
                repeat(sources.length()) { i ->
                    val item = sources.getJSONObject(i)
                    Text(item.getString("name") + " — " + item.getString("body"))
                    SelectionContainer { Text(item.getString("url")) }
                }
            }
            else -> {
                var missing by remember { mutableStateOf(false) }
                OutlinedButton(onClick = {
                    val event = Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
                        .putExtra(CalendarContract.Events.TITLE, t("lock"))
                        .putExtra(CalendarContract.Events.ACCESS_LEVEL, CalendarContract.Events.ACCESS_PRIVATE)
                        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, System.currentTimeMillis() + 604800000L)
                    try { context.startActivity(event) }
                    catch (_: android.content.ActivityNotFoundException) { missing = true }
                }) { Text(t("remind")) }
                if (missing) Text(t("calendarMissing"))
            }
        }
    }
}
