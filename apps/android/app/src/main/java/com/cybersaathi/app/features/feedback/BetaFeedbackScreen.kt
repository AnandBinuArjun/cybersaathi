package com.cybersaathi.app.features.feedback

import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.privacycheck.LocalPiiRedactor
import org.json.JSONObject
import java.io.File

enum class FeedbackChoice(val labelEn: String, val labelMl: String) {
    YES("Yes", "അതെ"),
    NO("No", "അല്ല"),
    INCORRECT_WARNING("Incorrect warning", "തെറ്റായ മുന്നറിയിപ്പ്"),
    MISSED_SCAM("Missed suspicious content", "തട്ടിപ്പ് കണ്ടെത്തിയില്ല"),
    HARD_TO_UNDERSTAND("Difficult to understand", "മനസ്സിലാക്കാൻ പ്രയാസം"),
    TRANSLATION_ISSUE("Translation issue", "പരിഭാഷാ പ്രശ്നം")
}

object OfflineFeedbackStore {
    fun saveOfflineFeedback(
        context: Context,
        choice: FeedbackChoice,
        riskCategory: String,
        voluntaryRedactedNote: String
    ): File {
        val dir = File(context.filesDir, "beta_feedback").apply { mkdirs() }
        val sanitisedNote = LocalPiiRedactor.redact(voluntaryRedactedNote).first.take(500)
        val payload = JSONObject().apply {
            put("choice", choice.name)
            put("riskCategory", riskCategory)
            put("voluntaryRedactedNote", sanitisedNote)
            put("timestampMs", System.currentTimeMillis())
        }
        val out = File(dir, "feedback_${System.currentTimeMillis()}.json")
        out.writeText(payload.toString(2))
        return out
    }

    fun deleteAllFeedback(context: Context): Int {
        val dir = File(context.filesDir, "beta_feedback")
        return dir.listFiles()?.count { it.delete() } ?: 0
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BetaFeedbackCard(
    riskCategory: String,
    language: LanguageCode
) {
    val isMl = language == LanguageCode.ML
    val context = LocalContext.current
    var selected by remember { mutableStateOf<FeedbackChoice?>(null) }
    var voluntaryNote by remember { mutableStateOf("") }
    var savedMessage by remember { mutableStateOf<String?>(null) }

    Card(
        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = if (isMl) "ഈ പരിശോധന സഹായകരമായിരുന്നോ?" else "Was this assessment helpful?",
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                FeedbackChoice.entries.forEach { choice ->
                    FilterChip(
                        selected = selected == choice,
                        onClick = {
                            selected = choice
                            savedMessage = null
                        },
                        label = { Text(if (isMl) choice.labelMl else choice.labelEn, fontSize = 11.sp) }
                    )
                }
            }
            if (selected != null) {
                OutlinedTextField(
                    value = voluntaryNote,
                    onValueChange = { voluntaryNote = it },
                    label = {
                        Text(
                            if (isMl) "ഐച്ഛിക കുറിപ്പ് (സ്വകാര്യ വിവരങ്ങൾ സ്വയമേവ മറയ്ക്കും)"
                            else "Optional note (auto-masked; original message is NOT included)",
                            fontSize = 11.sp
                        )
                    },
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        val choice = selected ?: return@Button
                        OfflineFeedbackStore.saveOfflineFeedback(context, choice, riskCategory, voluntaryNote)
                        savedMessage = if (isMl) "ഫീഡ്‌ബാക്ക് ഓഫ്‌ലൈനായി സംരക്ഷിച്ചു." else "Feedback saved locally (no data uploaded)."
                        voluntaryNote = ""
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy)
                ) {
                    Text(if (isMl) "ഫീഡ്‌ബാക്ക് സംരക്ഷിക്കുക" else "Save Feedback Locally", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
            savedMessage?.let {
                Text(text = it, color = AquaMint, fontSize = 12.sp)
            }
        }
    }
}
