package com.cybersaathi.app.features.vault

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.fragment.app.FragmentActivity
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.data.repositories.AndroidVaultRepository
import com.cybersaathi.app.data.repositories.DecryptedVaultEntry
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.scanner.localizedRiskLabel

@Composable
fun VaultScreen(
    language: LanguageCode,
    isUnlocked: Boolean,
    onUnlockSuccess: () -> Unit,
    onLockNow: () -> Unit
) {
    val isMl = language == LanguageCode.ML
    val context = LocalContext.current
    val repository = remember { AndroidVaultRepository(context.applicationContext) }
    var entries by remember(isUnlocked) {
        mutableStateOf(
            if (isUnlocked) repository.loadDecryptedEntries().getOrDefault(emptyList()) else emptyList()
        )
    }
    var searchQuery by remember { mutableStateOf("") }
    var authError by remember { mutableStateOf<String?>(null) }
    val totalCount = remember(entries, isUnlocked) { repository.encryptedCount() }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "എൻക്രിപ്റ്റഡ് പ്രാദേശിക വോൾട്ട്" else "Encrypted Local Vault",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )
        Text(
            text = if (isMl)
                "സംരക്ഷിച്ച പരിശോധനാ വിവരങ്ങൾ Android Keystore AES-256-GCM ഉപയോഗിച്ച് ഫോണിൽ മാത്രം സൂക്ഷിക്കുന്നു."
            else
                "Saved assessments are encrypted on-device with Android Keystore (AES-256-GCM). Stored records: $totalCount.",
            fontSize = 13.sp
        )

        if (!isUnlocked) {
            Button(
                onClick = {
                    val activity = context as? FragmentActivity
                    if (activity != null && VaultLockManager.canAuthenticate(activity)) {
                        VaultLockManager.promptUnlock(
                            activity = activity,
                            title = if (isMl) "വോൾട്ട് തുറക്കുക" else "Unlock CyberSaathi Vault",
                            subtitle = if (isMl) "വിവരങ്ങൾ ഡീക്രിപ്റ്റ് ചെയ്യാൻ സ്ഥിരീകരിക്കുക" else "Authenticate to decrypt saved assessments",
                            onAuthenticated = {
                                authError = null
                                onUnlockSuccess()
                            },
                            onError = { msg -> authError = msg }
                        )
                    } else {
                        authError = if (isMl)
                            "ഉപകരണത്തിൽ ബയോമെട്രിക് അല്ലെങ്കിൽ സ്ക്രീൻ ലോക്ക് സജ്ജീകരിച്ചിട്ടില്ല."
                        else
                            "Device lock or biometrics unavailable on this device/emulator."
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (isMl) "ബയോമെട്രിക് / പിൻ ഉപയോഗിച്ച് തുറക്കുക" else "Unlock Vault", fontWeight = FontWeight.Bold)
            }

            authError?.let { err ->
                Surface(color = CriticalWarning, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                    Text(text = err, color = MidnightNavy, fontSize = 12.sp, modifier = Modifier.padding(12.dp))
                }
            }
            return
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = {
                    entries = emptyList()
                    onLockNow()
                },
                modifier = Modifier.weight(1f)
            ) {
                Text(if (isMl) "ലോക്ക് ചെയ്യുക" else "Lock Vault")
            }
            if (entries.isNotEmpty()) {
                OutlinedButton(
                    onClick = {
                        repository.deleteAll()
                        entries = emptyList()
                    },
                    modifier = Modifier.weight(1f)
                ) {
                    Text(if (isMl) "എല്ലാം മായ്ക്കുക" else "Delete All")
                }
            }
        }

        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            label = { Text(if (isMl) "തിരയുക" else "Search saved assessments") },
            modifier = Modifier.fillMaxWidth()
        )

        val filtered = entries.filter { entry ->
            searchQuery.isBlank() ||
                entry.payload.assessment.localizedSummary(language).contains(searchQuery, ignoreCase = true) ||
                entry.payload.assessment.category.contains(searchQuery, ignoreCase = true)
        }

        if (filtered.isEmpty()) {
            Text(
                text = if (isMl) "സംരക്ഷിച്ച വിവരങ്ങളൊന്നുമില്ല." else "No saved assessments in your encrypted vault yet.",
                fontSize = 14.sp
            )
        } else {
            filtered.forEach { entry ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = localizedRiskLabel(entry.payload.assessment.riskLevel, language),
                            color = AquaMint,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp
                        )
                        Text(text = entry.payload.assessment.localizedSummary(language), fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        if (entry.payload.note.isNotBlank()) {
                            Text(text = entry.payload.note, fontSize = 12.sp)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = {
                                repository.markResolved(entry.id, !entry.resolved)
                                entries = repository.loadDecryptedEntries().getOrDefault(emptyList())
                            }) {
                                Text(
                                    if (entry.resolved) (if (isMl) "പരിഹരിച്ചത്" else "Resolved")
                                    else (if (isMl) "പരിഹരിച്ചതായി അടയാളപ്പെടുത്തുക" else "Mark Resolved"),
                                    fontSize = 11.sp
                                )
                            }
                            OutlinedButton(onClick = {
                                repository.deleteEntry(entry.id)
                                entries = repository.loadDecryptedEntries().getOrDefault(emptyList())
                            }) {
                                Text(if (isMl) "നീക്കം ചെയ്യുക" else "Delete", fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}
