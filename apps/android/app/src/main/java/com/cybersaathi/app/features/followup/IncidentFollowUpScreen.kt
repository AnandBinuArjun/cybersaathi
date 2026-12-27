package com.cybersaathi.app.features.followup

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
import androidx.compose.material3.Checkbox
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode

enum class InteractionOption(val labelEn: String, val labelMl: String) {
    NONE("No, I have not responded", "ഇല്ല, ഞാൻ പ്രതികരിച്ചിട്ടില്ല"),
    CLICKED_LINK("I clicked the link", "ഞാൻ ലിങ്കിൽ ക്ലിക്ക് ചെയ്തു"),
    ENTERED_INFO("I entered personal information", "ഞാൻ വ്യക്തിഗത വിവരങ്ങൾ നൽകി"),
    SHARED_PASSWORD("I shared a password", "ഞാൻ പാസ്‌വേഡ് പങ്കിട്ടു"),
    SHARED_OTP("I shared an OTP", "ഞാൻ OTP പങ്കിട്ടു"),
    SENT_MONEY("I sent money", "ഞാൻ പണം അയച്ചു"),
    INSTALLED_APP("I installed an application", "ഞാൻ ഒരു ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്തു")
}

@Composable
fun IncidentFollowUpScreen(
    language: LanguageCode,
    onOpenEmergency: () -> Unit,
    onBack: () -> Unit
) {
    val isMl = language == LanguageCode.ML
    var selected by remember { mutableStateOf<InteractionOption?>(null) }
    var checkedSteps by remember { mutableStateOf(setOf<Int>()) }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "നിങ്ങൾ ഇതിനോട് പ്രതികരിച്ചിട്ടുണ്ടോ?" else "Have you already interacted with this?",
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp
        )

        InteractionOption.entries.forEach { option ->
            val active = selected == option
            OutlinedButton(
                onClick = {
                    selected = option
                    checkedSteps = emptySet()
                },
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = if (active) ElectricBlue else ElevatedSurface
                ),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (isMl) option.labelMl else option.labelEn, fontSize = 13.sp)
            }
        }

        selected?.let { opt ->
            val steps = recoveryStepsFor(opt, isMl)
            Card(
                colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = if (isMl) "ശുപാർശ ചെയ്യുന്ന നടപടികൾ:" else "Recommended Recovery Checklist:",
                        color = AquaMint,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )
                    steps.forEachIndexed { idx, step ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(
                                checked = idx in checkedSteps,
                                onCheckedChange = { ok ->
                                    checkedSteps = if (ok) checkedSteps + idx else checkedSteps - idx
                                }
                            )
                            Text(text = step, fontSize = 13.sp)
                        }
                    }
                }
            }

            if (opt == InteractionOption.SHARED_OTP || opt == InteractionOption.SENT_MONEY || opt == InteractionOption.INSTALLED_APP) {
                Button(
                    onClick = onOpenEmergency,
                    colors = ButtonDefaults.buttonColors(containerColor = KingfisherOrange, contentColor = MidnightNavy),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isMl) "അടിയന്തര ഹെൽപ്പ്‌ലൈൻ തുറക്കുക (1930)" else "Open Emergency Helplines (1930)", fontWeight = FontWeight.Bold)
                }
            }
        }

        OutlinedButton(onClick = onBack, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "തിരികെ പോകുക" else "Back")
        }
    }
}

private fun recoveryStepsFor(opt: InteractionOption, isMl: Boolean): List<String> = when (opt) {
    InteractionOption.NONE -> if (isMl) listOf(
        "സന്ദേശം ഡിലീറ്റ് ചെയ്ത് അയച്ചയാളെ ബ്ലോക്ക് ചെയ്യുക.",
        "ലിങ്കിൽ ക്ലിക്ക് ചെയ്യുകയോ മറുപടി നൽകുകയോ ചെയ്യരുത്."
    ) else listOf(
        "Delete the message and block the sender.",
        "Do not reply or tap any links."
    )
    InteractionOption.SENT_MONEY, InteractionOption.SHARED_OTP -> if (isMl) listOf(
        "ഉടൻ ബാങ്കിന്റെ ഔദ്യോഗിക ഹെൽപ്പ്‌ലൈനിൽ വിളിച്ച് അക്കൗണ്ടും കാർഡുകളും ബ്ലോക്ക് ചെയ്യുക.",
        "ഇന്ത്യയിൽ 1930-ൽ വിളിക്കുകയോ cybercrime.gov.in വഴി പരാതി നൽകുകയോ ചെയ്യുക.",
        "ഇടപാട് നമ്പർ (UTR), സ്ക്രീൻഷോട്ടുകൾ എന്നിവ സൂക്ഷിക്കുക."
    ) else listOf(
        "Call your bank's official fraud helpline immediately to freeze cards and UPI.",
        "Report immediately on 1930 / cybercrime.gov.in (UK: 0300 123 2040, UAE: 901).",
        "Preserve transaction reference (UTR) and screenshots."
    )
    InteractionOption.INSTALLED_APP -> if (isMl) listOf(
        "സംശയാസ്പദമായ ആപ്പ് ഉടൻ അൺഇൻസ്റ്റാൾ ചെയ്യുക.",
        "വൈ-ഫൈ / മൊബൈൽ ഡാറ്റ താൽക്കാലികമായി ഓഫ് ചെയ്യുക.",
        "ബാങ്കിംഗ് പാസ്‌വേഡുകൾ മറ്റൊരു സുരക്ഷിത ഉപകരണത്തിൽ നിന്ന് മാറ്റുക."
    ) else listOf(
        "Uninstall the suspicious or remote-access app immediately.",
        "Temporarily turn off mobile data / Wi-Fi while securing accounts.",
        "Change banking and email passwords from a clean device."
    )
    else -> if (isMl) listOf(
        "പ്രധാന അക്കൗണ്ടുകളുടെ പാസ്‌വേഡുകൾ ഉടൻ മാറ്റുക.",
        "Two-Factor Authentication (2FA) ഓൺ ആക്കുക.",
        "അക്കൗണ്ടിൽ അസാധാരണ ഇടപാടുകൾ ഉണ്ടോ എന്ന് പരിശോധിക്കുക."
    ) else listOf(
        "Change passwords for affected accounts immediately.",
        "Enable Two-Factor Authentication (2FA).",
        "Monitor bank and email activity for unusual logins."
    )
}
