package com.cybersaathi.app.features.safety

import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.ui.platform.LocalContext
import java.net.URLDecoder
import org.json.JSONObject

internal fun paymentDetails(input: String): Map<String, String>? {
    val source = input.trim()
    if (source.length > 2048 || !source.startsWith("upi://pay?", true) || '#' in source) return null
    val fields = mutableMapOf<String, String>()
    try {
        for (pair in source.drop(10).split('&')) {
            if (pair.indexOf('=') <= 0) return null
            val key = URLDecoder.decode(pair.substringBefore('='), "UTF-8").lowercase()
            if (key !in listOf("pn", "pa", "am", "cu", "tn")) continue
            val value = URLDecoder.decode(pair.substringAfter('='), "UTF-8").trim()
            if (key in fields || value.length !in 1..160 ||
                Regex("""[\p{Cc}\p{Cf}\uFFFD]""").containsMatchIn(value)) return null
            fields[key] = value
        }
    } catch (_: IllegalArgumentException) { return null }
    if (!Regex("""[^@\s]+@[^@\s]+""").matches(fields["pa"].orEmpty())) return null
    if (fields["am"]?.matches(Regex("""\d{1,12}(?:\.\d{1,2})?""")) == false) return null
    if (fields["cu"]?.matches(Regex("[A-Z]{3}")) == false) return null
    return fields
}

@Composable
internal fun PaymentReview(ml: Boolean) {
    val context = LocalContext.current
    val copy = remember(ml) {
        context.assets.open(if (ml) "ml.json" else "en.json").bufferedReader().use { JSONObject(it.readText()) }
    }
    var raw by remember { mutableStateOf("") }
    OutlinedTextField(value = raw, onValueChange = { raw = it.take(2049) },
        modifier = Modifier.fillMaxWidth(), maxLines = 3, label = { Text(copy.getString("upi")) })
    if (raw.isNotBlank()) {
        val details = remember(raw) { paymentDetails(raw) }
        Text(copy.getString(if (details == null) "malformed" else "unverified"))
        details?.forEach { (field, value) ->
            Text(copy.getJSONObject("fields").getString(field) + " · " + value)
        }
    }
}
