package com.cybersaathi.app.features.checkup

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.vault.VaultLockManager

data class CheckupQuestion(
    val id: String,
    val titleEn: String,
    val titleMl: String
)

private val checkupQuestions = listOf(
    CheckupQuestion("mfa", "Two-factor authentication (2FA) enabled on email & bank", "ഇമെയിലിലും ബാങ്കിലും 2FA ഓൺ ചെയ്തിട്ടുണ്ട്"),
    CheckupQuestion("pwd", "Unique passwords used for banking and social media", "ബാങ്കിനും സോഷ്യൽ മീഡിയയ്ക്കും വ്യത്യസ്ത പാസ്‌വേഡുകൾ"),
    CheckupQuestion("upi", "Never enter UPI PIN to receive money or refunds", "പണം ലഭിക്കാൻ ഒരിക്കലും UPI PIN നൽകില്ല"),
    CheckupQuestion("sim", "SIM lock / carrier protection reviewed", "സിം ലോക്ക് സുരക്ഷ പരിശോധിച്ചു"),
    CheckupQuestion("backup", "Important contacts and recovery codes backed up", "പ്രധാന കോൺടാക്റ്റുകളും റിക്കവറി കോഡുകളും ബാക്കപ്പ് ചെയ്തു"),
    CheckupQuestion("updates", "Android security updates kept up to date", "ആൻഡ്രോയിഡ് സുരക്ഷാ അപ്ഡേറ്റുകൾ കൃത്യമായി ചെയ്യുന്നു")
)

@Composable
fun SecurityCheckupScreen(language: LanguageCode) {
    val isMl = language == LanguageCode.ML
    val context = LocalContext.current
    val strings = remember(isMl) {
        context.assets.open(if (isMl) "ml.json" else "en.json").bufferedReader().use { org.json.JSONObject(it.readText()) }
    }
    val deviceLockReady = context.getSystemService(android.app.KeyguardManager::class.java)?.isDeviceSecure == true
    val questions = checkupQuestions + listOf("family", "social", "permissions").map {
        CheckupQuestion(it, strings.getString(it), strings.getString(it))
    }
    var checked by remember { mutableStateOf(setOf<String>()) }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(
            text = if (isMl) "വ്യക്തിഗത സുരക്ഷാ പരിശോധന" else "Personal Digital Safety Checkup",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )

        Surface(color = ElevatedSurface, shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = if (isMl) "ഉപകരണത്തിൽ നേരിട്ട് കണ്ടത്:" else "Observed Device Signal:",
                    color = AquaMint,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
                Text(
                    text = if (deviceLockReady) {
                        if (isMl) "സ്ക്രീൻ ലോക്ക് / ബയോമെട്രിക് സജ്ജീകരിച്ചിട്ടുണ്ട്." else "Device screen lock / biometrics configured."
                    } else {
                        if (isMl) "സ്ക്രീൻ ലോക്ക് സജ്ജീകരിച്ചിട്ടില്ല — ദയവായി PIN/ബയോമെട്രിക് ഓൺ ചെയ്യുക." else "No screen lock detected — enable PIN or biometrics in Android Settings."
                    },
                    fontSize = 13.sp
                )
            }
        }

        Text(
            text = if (isMl)
                "നിങ്ങളുടെ സ്വയം വിലയിരുത്തൽ (${checked.size}/${questions.size} പൂർത്തിയായി):"
            else
                "Self-reported safety habits (${checked.size}/${questions.size} completed):",
            color = KingfisherOrange,
            fontWeight = FontWeight.Bold,
            fontSize = 13.sp
        )

        questions.forEach { q ->
            Card(
                colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(10.dp)
                ) {
                    Checkbox(
                        checked = q.id in checked,
                        onCheckedChange = { ok ->
                            checked = if (ok) checked + q.id else checked - q.id
                        }
                    )
                    Text(text = if (isMl) q.titleMl else q.titleEn, fontSize = 13.sp)
                }
            }
        }
    }
}
