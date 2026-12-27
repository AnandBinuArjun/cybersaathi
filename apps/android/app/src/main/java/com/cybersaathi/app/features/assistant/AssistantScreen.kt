package com.cybersaathi.app.features.assistant

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AssistChip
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.detection.RiskEngine
import com.cybersaathi.app.domain.models.LanguageCode

data class AssistantChatItem(
    val isUser: Boolean,
    val text: String
)

object LocalResponseEngine {
    fun respond(query: String, language: LanguageCode): String {
        val q = query.lowercase()
        val isMl = language == LanguageCode.ML
        return when {
            q.contains("otp") || q.contains("pin") || q.contains("ഒടിപി") -> if (isMl) {
                "ഒടിപി (OTP) അബദ്ധത്തിൽ പങ്കിട്ടെങ്കിൽ:\n1. ഉടൻ ബാങ്കിന്റെ ഔദ്യോഗിക ഹെൽപ്പ്‌ലൈനിൽ വിളിച്ച് കാർഡും നെറ്റ്ബാങ്കിംഗും ബ്ലോക്ക് ചെയ്യുക.\n2. ഇന്ത്യയിൽ 1930 എന്ന നമ്പറിൽ വിളിക്കുകയോ cybercrime.gov.in വഴി പരാതി നൽകുകയോ ചെയ്യുക.\n3. ബാങ്ക്/ഇമെയിൽ പാസ്‌വേഡുകൾ ഉടൻ മാറ്റുക."
            } else {
                "If you shared an OTP or PIN:\n1. Call your bank's official helpline immediately to freeze your account and cards.\n2. India: Call 1930 or report at cybercrime.gov.in (UK: 0300 123 2040, UAE: 901).\n3. Change your banking and email passwords from a safe device."
            }
            q.contains("transfer") || q.contains("money") || q.contains("upi") || q.contains("പണം") -> if (isMl) {
                "പണം നഷ്ടപ്പെട്ടാൽ ആദ്യ 15 മിനിറ്റ് നിർണായകമാണ്:\n1. ബാങ്കിൽ വിളിച്ച് തട്ടിപ്പ് റിപ്പോർട്ട് ചെയ്യുക (UTR നമ്പർ സൂക്ഷിക്കുക).\n2. 1930-ൽ വിളിച്ച് ഇടപാട് തുക മരവിപ്പിക്കാൻ ആവശ്യപ്പെടുക.\n3. AnyDesk/TeamViewer പോലുള്ള ആപ്പുകൾ ഉണ്ടെങ്കിൽ ഉടൻ അൺഇൻസ്റ്റാൾ ചെയ്യുക."
            } else {
                "If you transferred money to a suspected scammer:\n1. Call your bank immediately with the UTR / transaction reference to request a fraud freeze.\n2. Call 1930 (India) immediately — early reporting improves recovery chances.\n3. Preserve screenshots and uninstall any remote-access app."
            }
            q.contains("report") || q.contains("1930") || q.contains("പരാതി") -> if (isMl) {
                "ഔദ്യോഗിക റിപ്പോർട്ടിംഗ്:\n• ഇന്ത്യ: 1930 അല്ലെങ്കിൽ cybercrime.gov.in\n• യുകെ: Action Fraud (0300 123 2040) / 7726\n• യുഎഇ: Dubai Police eCrime (901) / Aman (800 2626)"
            } else {
                "Official reporting channels:\n• India: Dial 1930 or visit cybercrime.gov.in\n• UK: Action Fraud 0300 123 2040 or forward scam SMS to 7726\n• UAE: Dubai Police eCrime (901) or Aman (800 2626)"
            }
            else -> {
                val assessment = RiskEngine.evaluateMessage(query, language)
                if (assessment.indicators.isNotEmpty()) {
                    val indText = assessment.indicators.joinToString("\n• ") {
                        if (isMl) it.descriptionMl else it.descriptionEn
                    }
                    "${assessment.localizedSummary(language)}\n\n• $indText"
                } else if (isMl) {
                    "ഇതൊരു ഓഫ്‌ലൈൻ റൂൾ-അധിഷ്ഠിത സഹായിയാണ്. സംശയാസ്പദമായ സന്ദേശം ഇവിടെ പേസ്റ്റ് ചെയ്യുകയോ മുകളിലുള്ള ചോദ്യങ്ങൾ തിരഞ്ഞെടുക്കുകയോ ചെയ്യുക."
                } else {
                    "I am CyberSaathi's offline rule-based safety assistant (no cloud AI). Paste a suspicious message or tap a suggested question above for step-by-step guidance."
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun InteractiveAssistantScreen(language: LanguageCode) {
    val isMl = language == LanguageCode.ML
    var input by remember { mutableStateOf("") }
    var messages by remember { mutableStateOf<List<AssistantChatItem>>(emptyList()) }

    val suggestions = if (isMl) listOf(
        "OTP പങ്കിട്ടാൽ എന്ത് ചെയ്യണം?",
        "പണം നഷ്ടപ്പെട്ടാൽ എന്ത് ചെയ്യണം?",
        "സൈബർ തട്ടിപ്പ് എങ്ങനെ റിപ്പോർട്ട് ചെയ്യാം?"
    ) else listOf(
        "What should I do after sharing an OTP?",
        "What should I do after transferring money?",
        "How do I report suspicious activity?"
    )

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "സാഥി സഹായി (ഓഫ്‌ലൈൻ)" else "Saathi Assistant (Offline Knowledge)",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )
        Surface(color = ElevatedSurface, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
            Text(
                text = if (isMl)
                    "കുറിപ്പ്: ഇത് ഉപകരണത്തിലെ പരിശോധിച്ച സുരക്ഷാ വിവരങ്ങൾ ഉപയോഗിക്കുന്നു (ക്ലൗഡ് AI അല്ല)."
                else
                    "Rule-based offline guidance only. Conversations stay on your device.",
                color = AquaMint,
                fontSize = 12.sp,
                modifier = Modifier.padding(10.dp)
            )
        }

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            suggestions.forEach { q ->
                AssistChip(
                    onClick = {
                        val reply = LocalResponseEngine.respond(q, language)
                        messages = messages + AssistantChatItem(true, q) + AssistantChatItem(false, reply)
                    },
                    label = { Text(q, fontSize = 12.sp) }
                )
            }
        }

        messages.forEach { item ->
            Card(
                colors = CardDefaults.cardColors(
                    containerColor = if (item.isUser) ElectricBlue else ElevatedSurface
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = item.text,
                    fontSize = 13.sp,
                    modifier = Modifier.padding(12.dp)
                )
            }
        }

        OutlinedTextField(
            value = input,
            onValueChange = { input = it },
            label = { Text(if (isMl) "ചോദ്യം അല്ലെങ്കിൽ സന്ദേശം ടൈപ്പ് ചെയ്യുക" else "Ask a safety question or paste text") },
            modifier = Modifier.fillMaxWidth()
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = {
                    val q = input.trim()
                    if (q.isNotBlank()) {
                        val reply = LocalResponseEngine.respond(q, language)
                        messages = messages + AssistantChatItem(true, q) + AssistantChatItem(false, reply)
                        input = ""
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                modifier = Modifier.weight(1f)
            ) {
                Text(if (isMl) "ചോദിക്കുക" else "Ask Saathi", fontWeight = FontWeight.Bold)
            }
            if (messages.isNotEmpty()) {
                OutlinedButton(onClick = { messages = emptyList() }) {
                    Text(if (isMl) "മായ്ക്കുക" else "Clear")
                }
            }
        }
    }
}
