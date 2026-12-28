package com.cybersaathi.app.features.privacy

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.data.ocr.OcrModelManager
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.vault.VaultLockManager
import com.cybersaathi.app.features.voice.OfflineVoiceManager

data class OfflineCapabilityItem(
    val title: String,
    val status: String,
    val isReady: Boolean
)

@Composable
fun OfflineCapabilitiesScreen(
    language: LanguageCode,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val isMl = language == LanguageCode.ML
    val refresh = remember { mutableIntStateOf(0) }
    DisposableEffect(context) {
        val lifecycle = (context as? androidx.lifecycle.LifecycleOwner)?.lifecycle
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) refresh.intValue++
        }
        lifecycle?.addObserver(observer)
        onDispose { lifecycle?.removeObserver(observer) }
    }
    val revision = refresh.intValue
    val malInstalled = remember(revision) { OcrModelManager(context.applicationContext).getMalayalamModelStatus().isInstalled }
    val biometricReady = remember(revision) { VaultLockManager.canAuthenticate(context) }
    val mgr = remember(revision) { OfflineVoiceManager(context) }
    DisposableEffect(mgr) { onDispose { mgr.shutdown() } }
    val initialized = mgr.initialization.collectAsState().value
    val voiceStatus = initialized == true && mgr.checkAvailability(language).offlineVoiceAvailable

    val items = listOf(
        OfflineCapabilityItem("Message Scam Checker (EN / ML / Manglish)", "Available offline", true),
        OfflineCapabilityItem("Website Structural & UPI QR Analyser", "Available offline", true),
        OfflineCapabilityItem("English / Manglish Screenshot OCR (ML Kit)", "Available offline", true),
        OfflineCapabilityItem(
            "Malayalam Screenshot OCR (Tesseract tessdata_fast)",
            if (malInstalled) "Available offline (verified)" else "Requires optional ~5.0 MB download",
            malInstalled
        ),
        OfflineCapabilityItem("Screenshot & Text Privacy Redaction", "Available offline", true),
        OfflineCapabilityItem("Emergency Helplines & Recovery Guides", "Available offline", true),
        OfflineCapabilityItem(
            "Biometric / Device Credential Vault Lock",
            if (biometricReady) "Available offline" else "Requires device screen lock",
            biometricReady
        ),
        OfflineCapabilityItem(
            "Offline Text-to-Speech Guidance",
            if (initialized == null) "…" else if (voiceStatus) "Available offline" else "Requires offline device TTS voice",
            voiceStatus
        )
    )

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(
            text = if (isMl) "ഓഫ്‌ലൈൻ ശേഷികൾ" else "Verified Offline Capabilities",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )

        items.forEach { item ->
            Card(
                colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(text = item.title, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    Text(
                        text = item.status,
                        color = if (item.isReady) AquaMint else KingfisherOrange,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        OutlinedButton(onClick = onBack, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "തിരികെ പോകുക" else "Back")
        }
    }
}
