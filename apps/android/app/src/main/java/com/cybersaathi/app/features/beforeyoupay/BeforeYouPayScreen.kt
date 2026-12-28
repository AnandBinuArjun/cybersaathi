package com.cybersaathi.app.features.beforeyoupay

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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode

@Composable
fun BeforeYouPayScreen(language: LanguageCode) {
    var askedPinToReceive by remember { mutableStateOf(false) }
    var pressuredUrgency by remember { mutableStateOf(false) }
    var unknownRemoteApp by remember { mutableStateOf(false) }
    var unverifiedJobOrFee by remember { mutableStateOf(false) }

    val redFlags = listOf(
        askedPinToReceive,
        pressuredUrgency,
        unknownRemoteApp,
        unverifiedJobOrFee
    ).count { it }

    val isMl = language == LanguageCode.ML

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "പണം അയയ്ക്കുന്നതിന് മുമ്പ്" else "Before You Pay",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )
        com.cybersaathi.app.features.safety.PaymentReview(isMl)
        Text(
            text = if (isMl)
                "ഏതെങ്കിലും പേയ്‌മെന്റ് പൂർത്തിയാക്കുന്നതിന് മുമ്പ് താഴെ പറയുന്ന കാര്യങ്ങൾ പരിശോധിക്കുക."
            else
                "Check these quick warning signs before entering your UPI PIN, OTP, or card details.",
            fontSize = 14.sp
        )

        ChecklistRow(
            checked = askedPinToReceive,
            onCheckedChange = { askedPinToReceive = it },
            label = if (isMl) "പണം ലഭിക്കാൻ UPI PIN അല്ലെങ്കിൽ QR സ്കാൻ ആവശ്യപ്പെട്ടു"
            else "Someone asked me to enter a UPI PIN or scan a QR code to RECEIVE money"
        )
        ChecklistRow(
            checked = pressuredUrgency,
            onCheckedChange = { pressuredUrgency = it },
            label = if (isMl) "ഉടൻ പണം അടച്ചില്ലെങ്കിൽ അക്കൗണ്ട് ബ്ലോക്ക് ആകുമെന്നോ അറസ്റ്റ് ചെയ്യുമെന്നോ ഭീഷണി"
            else "They are rushing me with threats (account block, police/digital arrest, or expiry)"
        )
        ChecklistRow(
            checked = unknownRemoteApp,
            onCheckedChange = { unknownRemoteApp = it },
            label = if (isMl) "AnyDesk / TeamViewer പോലുള്ള ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യാൻ ആവശ്യപ്പെട്ടു"
            else "They asked me to install a screen-sharing app (AnyDesk, TeamViewer, QuickSupport)"
        )
        ChecklistRow(
            checked = unverifiedJobOrFee,
            onCheckedChange = { unverifiedJobOrFee = it },
            label = if (isMl) "ജോലി, ലോൺ, അല്ലെങ്കിൽ സമ്മാനം ലഭിക്കാൻ മുൻകൂർ ഫീസ് ചോദിച്ചു"
            else "They asked for an advance fee for a job offer, loan approval, or prize"
        )

        val bannerColor = when {
            redFlags >= 2 -> CriticalWarning
            redFlags == 1 -> KingfisherOrange
            else -> AquaMint
        }
        Surface(
            color = bannerColor,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = when {
                    redFlags > 0 && isMl -> "മുന്നറിയിപ്പ് ($redFlags ലക്ഷണങ്ങൾ): പണം അയയ്ക്കരുത്! ഇത് തട്ടിപ്പാകാൻ സാധ്യത വളരെ കൂടുതലാണ്."
                    redFlags > 0 -> "STOP ($redFlags red flag(s) matched): Do NOT pay or enter your PIN. High likelihood of fraud."
                    isMl -> "ഇതുവരെ അപകട ലക്ഷണങ്ങൾ തിരഞ്ഞെടുത്തിട്ടില്ല. പണം അയയ്ക്കുന്നതിന് മുമ്പ് സ്വീകർത്താവിന്റെ പേര് ഉറപ്പുവരുത്തുക."
                    else -> "No warning signs selected. Still verify the payee name and amount in your official app."
                },
                color = MidnightNavy,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                modifier = Modifier.padding(16.dp)
            )
        }
    }
}

@Composable
private fun ChecklistRow(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(12.dp)
        ) {
            Checkbox(checked = checked, onCheckedChange = onCheckedChange)
            Text(text = label, fontSize = 14.sp, modifier = Modifier.padding(start = 8.dp))
        }
    }
}
