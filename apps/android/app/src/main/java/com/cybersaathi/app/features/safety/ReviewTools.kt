package com.cybersaathi.app.features.safety

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.cybersaathi.app.data.ocr.OcrEngineFactory
import com.cybersaathi.app.domain.ocr.OcrLanguage
import kotlinx.coroutines.*
import org.json.JSONObject
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

internal object FamilyPacket {
    private const val DAY = 86_400_000L
    private val context = "cybersaathi:family:v1".toByteArray()
    private val encoder = Base64.getUrlEncoder().withoutPadding()
    private val decoder = Base64.getUrlDecoder()

    fun seal(text: String, now: Long = System.currentTimeMillis()): Pair<String, String> {
        require(text.isNotBlank() && text.length <= 3000)
        val raw = ByteArray(32).also { SecureRandom().nextBytes(it) }
        try {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(raw, "AES"))
            cipher.updateAAD(context)
            val body = JSONObject().put("expires", now + DAY).put("text", text)
            val payload = cipher.doFinal(body.toString().toByteArray())
            return encoder.encodeToString(cipher.iv) + "." + encoder.encodeToString(payload) to encoder.encodeToString(raw)
        } finally { raw.fill(0) }
    }

    fun open(packet: String, secret: String, now: Long = System.currentTimeMillis()): String {
        require(packet.length <= 32000 && secret.length == 43)
        val parts = packet.split('.', limit = 2)
        require(parts.size == 2 && parts[0].length == 16)
        val raw = decoder.decode(secret)
        try {
            require(raw.size == 32)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(raw, "AES"), GCMParameterSpec(128, decoder.decode(parts[0])))
            cipher.updateAAD(context)
            val body = JSONObject(String(cipher.doFinal(decoder.decode(parts[1])), Charsets.UTF_8))
            require(body.getLong("expires") in (now + 1)..(now + DAY))
            return body.getString("text").also { require(it.isNotBlank() && it.length <= 3000) }
        } finally { raw.fill(0) }
    }
}

@Composable
internal fun FamilyReview(copy: JSONObject, initialSummary: String = "") {
    fun t(k: String) = copy.getString(k)
    var read by remember { mutableStateOf(false) }
    var draft by remember(read) { mutableStateOf(if (read) "" else initialSummary.take(3000)) }
    var packet by remember(read) { mutableStateOf("") }
    var secret by remember(read) { mutableStateOf("") }
    var consent by remember(read) { mutableStateOf(false) }
    var reveal by remember(packet) { mutableStateOf(false) }
    var result by remember(read) { mutableStateOf("") }
    Text(t("guide"))
    Text(t("offlineNotice"))
    OutlinedButton(onClick = { read = !read }) { Text(t(if (read) "compose" else "receive")) }
    if (read) {
        OutlinedTextField(packet, { packet = it.take(32001); result = "" }, label = { Text(t("packet")) }, maxLines = 3)
        OutlinedTextField(secret, { secret = it.take(44); result = "" }, label = { Text(t("key")) },
            visualTransformation = PasswordVisualTransformation(), singleLine = true)
        Button(onClick = {
            result = runCatching { FamilyPacket.open(packet.trim(), secret.trim()) }.getOrElse { t("deny") }
            secret = ""
        }) { Text(t("open")) }
        Text(result)
    } else if (packet.isEmpty()) {
        OutlinedTextField(draft, { if (it.length <= 3000) { draft = it; consent = false } },
            label = { Text(t("draft")) }, maxLines = 6)
        Row { Checkbox(consent, { consent = it }); Text(t("consent")) }
        Button(enabled = consent && draft.isNotBlank(), onClick = {
            runCatching { FamilyPacket.seal(draft) }.onSuccess {
                packet = it.first
                secret = it.second
                draft = ""
            }.onFailure { result = t("fail") }
        }) { Text(t("seal")) }
        Text(result)
    } else {
        Text(t(if (reveal) "key" else "packet"))
        SelectionContainer { Text(if (reveal) secret else packet) }
        OutlinedButton(onClick = { reveal = !reveal }) { Text(t(if (reveal) "packet" else "reveal")) }
    }
    OutlinedButton(onClick = { packet = ""; secret = ""; draft = ""; consent = false; result = "" }) { Text(t("resetMsg")) }
}

@Composable
internal fun RegionalReview(copy: JSONObject) {
    val languages = copy.getJSONArray("languages")
    var index by remember { mutableIntStateOf(0) }
    var input by remember(index) { mutableStateOf("") }
    val language = languages.getJSONObject(index)
    repeat(languages.length()) { i ->
        OutlinedButton(onClick = { index = i }) { Text(languages.getJSONObject(i).getString("name")) }
    }
    OutlinedTextField(input, { if (it.length <= 10000) input = it },
        label = { Text(language.getString("hint")) }, maxLines = 5)
    if (input.isNotBlank()) {
        val words = language.getJSONArray("terms")
        val hits = (0 until words.length()).map { words.getString(it) }.filter { input.contains(it) }
        Text(language.getString(if (hits.isEmpty()) "none" else "match"))
        if (hits.isNotEmpty()) Text(hits.joinToString(" · "))
    }
    Text(language.getString("advice"))
}

@Composable
internal fun ScreenshotBatch(copy: JSONObject, onReady: (String) -> Unit) {
    val context = LocalContext.current.applicationContext
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { images ->
        if (images.isNotEmpty()) scope.launch {
            busy = true
            failed = false
            try {
                val text = withContext(Dispatchers.IO) {
                    require(images.size <= 5)
                    val engine = OcrEngineFactory.forLanguage(context, OcrLanguage.MIXED)
                    val lines = mutableListOf<String>()
                    for (uri in images) {
                        ensureActive()
                        require(uri.scheme == "content")
                        val result = engine.recognize(uri.toString(), 0, false, OcrLanguage.MIXED).getOrThrow()
                        require(result.fullText.isNotBlank())
                        lines.add(result.fullText)
                    }
                    lines.joinToString("\n").also { require(it.length <= 10000) }
                }
                ensureActive()
                onReady(text)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                failed = true
            } finally { busy = false }
        }
    }
    Text(copy.getString("ocrNote"))
    OutlinedButton(enabled = !busy, onClick = { picker.launch(arrayOf("image/jpeg", "image/png", "image/webp")) },
        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
        Text(copy.getString(if (busy) "checking" else "photos"))
    }
    if (failed) Text(copy.getString("fail"))
}
