package com.cybersaathi.app.features.vault

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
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
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.scanner.localizedRiskLabel

@Composable
fun VaultScreen(
    language: LanguageCode,
    isUnlocked: Boolean,
    onUnlockSuccess: () -> Unit,
    onLockNow: () -> Unit,
    vaultViewModel: VaultViewModel = viewModel()
) {
    val isMl = language == LanguageCode.ML
    val context = LocalContext.current
    val state by vaultViewModel.uiState.collectAsState()
    val copy = remember(isMl) {
        context.assets.open(if (isMl) "ml.json" else "en.json").bufferedReader().use { org.json.JSONObject(it.readText()) }
    }
    var sharing by remember(isUnlocked) { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }
    var authError by remember { mutableStateOf<String?>(null) }
    var pendingDeleteId by remember { mutableStateOf<String?>(null) }
    var confirmDeleteAll by remember { mutableStateOf(false) }

    LaunchedEffect(isUnlocked) {
        if (isUnlocked) {
            vaultViewModel.loadDecryptedVault()
        } else {
            vaultViewModel.lockNow()
            vaultViewModel.refreshCount()
        }
    }

    pendingDeleteId?.let { idToDelete ->
        AlertDialog(
            onDismissRequest = { pendingDeleteId = null },
            title = { Text(if (isMl) "രേഖ നീക്കം ചെയ്യണോ?" else "Delete Saved Assessment?") },
            text = {
                Text(
                    if (isMl) "ഈ എൻക്രിപ്റ്റഡ് രേഖ സ്ഥിരമായി നീക്കം ചെയ്യപ്പെടും."
                    else "This encrypted record will be permanently deleted from this device."
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    vaultViewModel.deleteEntry(idToDelete)
                    pendingDeleteId = null
                }) {
                    Text(if (isMl) "നീക്കം ചെയ്യുക" else "Delete")
                }
            },
            dismissButton = {
                TextButton(onClick = { pendingDeleteId = null }) {
                    Text(if (isMl) "റദ്ദാക്കുക" else "Cancel")
                }
            }
        )
    }

    if (confirmDeleteAll) {
        AlertDialog(
            onDismissRequest = { confirmDeleteAll = false },
            title = { Text(if (isMl) "എല്ലാ രേഖകളും മായ്ക്കണോ?" else "Delete All Vault Records?") },
            text = {
                Text(
                    if (isMl) "സംരക്ഷിച്ച എല്ലാ പരിശോധനകളും സ്ഥിരമായി നഷ്ടപ്പെടും."
                    else "All encrypted assessments stored in your local vault will be permanently deleted."
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    vaultViewModel.deleteAll()
                    confirmDeleteAll = false
                }) {
                    Text(if (isMl) "എല്ലാം മായ്ക്കുക" else "Delete All")
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmDeleteAll = false }) {
                    Text(if (isMl) "റദ്ദാക്കുക" else "Cancel")
                }
            }
        )
    }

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
                "സംരക്ഷിച്ച പരിശോധനാ വിവരങ്ങൾ Android Keystore AES-256-GCM ഉപയോഗിച്ച് ഫോണിൽ മാത്രം സൂക്ഷിക്കുന്നു. രേഖകൾ: ${state.encryptedCount}."
            else
                "Saved assessments are encrypted on-device with Android Keystore (AES-256-GCM). Stored records: ${state.encryptedCount}.",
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

        if (state.status == VaultStatus.LOADING) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            return
        }

        if (state.status in setOf(VaultStatus.STORAGE_ERROR, VaultStatus.KEY_UNAVAILABLE, VaultStatus.RECORD_ERROR)) {
            Surface(color = CriticalWarning, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = state.errorMessage ?: "Unable to decrypt vault records.",
                        color = MidnightNavy,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                    OutlinedButton(onClick = { vaultViewModel.loadDecryptedVault() }) {
                        Text(if (isMl) "വീണ്ടും ശ്രമിക്കുക" else "Retry Loading")
                    }
                }
            }
            return
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = {
                    vaultViewModel.lockNow()
                    onLockNow()
                },
                modifier = Modifier.weight(1f)
            ) {
                Text(if (isMl) "ലോക്ക് ചെയ്യുക" else "Lock Vault")
            }
            if (state.entries.isNotEmpty()) {
                OutlinedButton(
                    onClick = { confirmDeleteAll = true },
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

        val filtered = state.entries.filter { entry ->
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
                        Text(
                            text = entry.payload.assessment.localizedSummary(language),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        OutlinedButton(onClick = { sharing = if (sharing == entry.id) null else entry.id }) {
                            Text(copy.getString(if (sharing == entry.id) "clear" else "shareSummary"))
                        }
                        if (sharing == entry.id) androidx.compose.runtime.key(entry.id) {
                            com.cybersaathi.app.features.safety.FamilyReview(copy, entry.payload.assessment.localizedSummary(language))
                        }
                        if (entry.payload.note.isNotBlank()) {
                            Text(text = entry.payload.note, fontSize = 12.sp)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = {
                                vaultViewModel.toggleResolved(entry.id, !entry.resolved)
                            }) {
                                Text(
                                    if (entry.resolved) (if (isMl) "പരിഹരിച്ചത്" else "Resolved")
                                    else (if (isMl) "പരിഹരിച്ചതായി അടയാളപ്പെടുത്തുക" else "Mark Resolved"),
                                    fontSize = 11.sp
                                )
                            }
                            OutlinedButton(onClick = { pendingDeleteId = entry.id }) {
                                Text(if (isMl) "നീക്കം ചെയ്യുക" else "Delete", fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}
