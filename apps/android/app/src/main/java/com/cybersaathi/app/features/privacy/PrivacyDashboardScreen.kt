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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.data.ocr.OcrModelManager
import com.cybersaathi.app.data.preferences.UserPreferences
import com.cybersaathi.app.data.repositories.AndroidVaultRepository
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.vault.VaultLockManager
import java.io.File

@Composable
fun PrivacyDashboardScreen(
    preferences: UserPreferences,
    vaultUnlocked: Boolean,
    onOpenVault: () -> Unit,
    onOpenOfflineCapabilities: () -> Unit = {}
) {
    val context = LocalContext.current
    val isMl = preferences.languageCode == LanguageCode.ML.code
    val vaultRepo = remember { AndroidVaultRepository(context.applicationContext) }
    val modelManager = remember { OcrModelManager(context.applicationContext) }
    val strings = remember(isMl) {
        context.assets.open(if (isMl) "ml.json" else "en.json").bufferedReader().use { org.json.JSONObject(it.readText()) }
    }
    var confirming by remember { mutableStateOf(false) }
    var malModel by remember { mutableStateOf(modelManager.getMalayalamModelStatus()) }
    val biometricReady = remember { VaultLockManager.canAuthenticate(context) }
    var tempStatus by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "പ്രൈവസി ഡാഷ്ബോർഡ്" else "Transparent Privacy Dashboard",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )

        DashboardCard(
            title = if (isMl) "പ്രോസസ്സിംഗ് (Processing)" else "Processing",
            lines = listOf(
                if (preferences.privateMode) "Private Mode: ON (All checks execute on-device)"
                else "Mode: Balanced (On-device default; no silent cloud fallback)",
                "Local Risk Engine & URL/QR Analyser: Available offline",
                "Saathi Assistant: Rule-based offline knowledge (no cloud LLM)",
                "Bundled Offline OCR: ML Kit Latin (English/Manglish)",
                "Malayalam OCR Model: ${if (malModel.isInstalled) "Installed (${malModel.version})" else "Not installed (manual review active)"}"
            )
        )

        if (malModel.isInstalled) {
            OutlinedButton(onClick = {
                if (confirming) {
                    val success = modelManager.deleteMalayalamModel()
                    malModel = modelManager.getMalayalamModelStatus()
                    tempStatus = strings.getString(if (success) "removed" else "fail")
                    confirming = false
                } else confirming = true
            }) { Text(strings.getString(if (confirming) "confirm" else "remove")) }
            if (confirming) OutlinedButton(onClick = { confirming = false }) {
                Text(strings.getString("cancel"))
            }
        }
        DashboardCard(
            title = if (isMl) "സ്റ്റോറേജ് & സുരക്ഷ (Storage & Security)" else "Storage & Security",
            lines = listOf(
                "Encrypted Vault Records: ${vaultRepo.encryptedCount()}",
                "Vault Lock State: ${if (vaultUnlocked) "Unlocked" else "Locked"}",
                "Biometric / Device Credential: ${if (biometricReady) "Available" else "Not configured"}",
                "Auto-Lock Timeout: ${if (preferences.autoLockSeconds == 0) "Immediate on background" else "${preferences.autoLockSeconds / 60} min"}"
            )
        )

        DashboardCard(
            title = if (isMl) "സുതാര്യത (Transparency)" else "Transparency",
            lines = listOf(
                "Stays on device: Messages, screenshots, OCR text, PII redactions, encrypted vault records.",
                "Permissions: CAMERA (QR scan only), USE_BIOMETRIC (Vault unlock only). Zero SMS/Call-log/Accessibility permissions.",
                "Cloud sync: Not enabled in this offline-first beta."
            )
        )

        OutlinedButton(
            onClick = {
                val dir = File(context.cacheDir, "sanitised")
                val deleted = dir.listFiles()?.count { it.delete() } ?: 0
                tempStatus = if (isMl) "$deleted താൽക്കാലിക ഫയലുകൾ നീക്കം ചെയ്തു." else "Cleaned $deleted temporary export file(s)."
            },
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (isMl) "താൽക്കാലിക ഫയലുകൾ മായ്ക്കുക" else "Clean Temporary Export Files")
        }

        tempStatus?.let {
            Text(text = it, color = AquaMint, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        }

        OutlinedButton(onClick = onOpenVault, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "എൻക്രിപ്റ്റഡ് വോൾട്ട് തുറക്കുക" else "Manage Encrypted Vault")
        }
        OutlinedButton(onClick = onOpenOfflineCapabilities, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "ഓഫ്‌ലൈൻ ശേഷികൾ പരിശോധിക്കുക" else "Inspect Verified Offline Capabilities")
        }
    }
}

@Composable
private fun DashboardCard(title: String, lines: List<String>) {
    Card(
        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(text = title, color = AquaMint, fontWeight = FontWeight.Bold, fontSize = 14.sp)
            lines.forEach { line ->
                Text(text = "• $line", fontSize = 12.sp)
            }
        }
    }
}
