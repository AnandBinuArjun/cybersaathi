package com.cybersaathi.app.features.privacycheck

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode

object LocalPiiRedactor {
    private val phoneRegex = Regex("(\\+?\\d[\\d\\s-]{7,13}\\d)")
    private val emailRegex = Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}")
    private val upiRegex = Regex("\\b[a-zA-Z0-9.\\-_]{2,}@[a-zA-Z]{2,}\\b")
    private val aadhaarRegex = Regex("\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\b")
    private val panRegex = Regex("\\b[A-Z]{5}\\d{4}[A-Z]\\b")
    private val otpRegex = Regex("(?i)\\b(otp|code|pin)\\s*[:\\-]?\\s*\\d{4,8}\\b")

    fun redact(input: String): Pair<String, Int> {
        var count = 0
        var out = input
        listOf(
            otpRegex to "[REDACTED_OTP]",
            aadhaarRegex to "[REDACTED_AADHAAR]",
            panRegex to "[REDACTED_PAN]",
            emailRegex to "[REDACTED_EMAIL]",
            upiRegex to "[REDACTED_UPI]",
            phoneRegex to "[REDACTED_PHONE]"
        ).forEach { (regex, token) ->
            val matches = regex.findAll(out).count()
            if (matches > 0) {
                count += matches
                out = regex.replace(out, token)
            }
        }
        return out to count
    }
}

@Composable
fun PrivacyCheckScreen(language: LanguageCode) {
    val isMl = language == LanguageCode.ML
    val clipboard = LocalClipboardManager.current
    var rawText by remember { mutableStateOf("") }
    var redactedText by remember { mutableStateOf<String?>(null) }
    var detectedCount by remember { mutableStateOf(0) }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "സാഥി പ്രൈവസി ചെക്ക്" else "Saathi Privacy Check",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )
        Text(
            text = if (isMl)
                "മറ്റുള്ളവരുമായി പങ്കിടുന്നതിന് മുമ്പ് സന്ദേശങ്ങളിലെ ഫോൺ നമ്പർ, OTP, UPI ID, ആധാർ എന്നിവ ഉപകരണത്തിൽ തന്നെ മറയ്ക്കുക."
            else
                "Automatically redact phone numbers, OTPs, emails, UPI IDs, PAN, and Aadhaar numbers on-device before sharing.",
            fontSize = 14.sp
        )

        OutlinedTextField(
            value = rawText,
            onValueChange = { rawText = it },
            label = {
                Text(if (isMl) "പരിശോധിക്കേണ്ട സന്ദേശം പേസ്റ്റ് ചെയ്യുക" else "Paste text to sanitise")
            },
            minLines = 4,
            modifier = Modifier.fillMaxWidth()
        )

        Button(
            onClick = {
                val (sanitised, count) = LocalPiiRedactor.redact(rawText)
                redactedText = sanitised
                detectedCount = count
            },
            colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (isMl) "സ്വകാര്യ വിവരങ്ങൾ മറയ്ക്കുക" else "Detect & Redact Locally", fontWeight = FontWeight.Bold)
        }

        redactedText?.let { clean ->
            Card(
                colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = if (isMl) "കണ്ടെത്തിയ സ്വകാര്യ വിവരങ്ങൾ: $detectedCount" else "Sensitive items redacted: $detectedCount",
                        color = AquaMint,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                    Text(text = clean, fontSize = 14.sp)
                    Button(
                        onClick = { clipboard.setText(AnnotatedString(clean)) },
                        colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy)
                    ) {
                        Text(if (isMl) "സുരക്ഷിത ടെക്സ്റ്റ് കോപ്പി ചെയ്യുക" else "Copy Sanitised Text", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
