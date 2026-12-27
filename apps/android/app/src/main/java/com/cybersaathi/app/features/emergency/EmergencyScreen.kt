package com.cybersaathi.app.features.emergency

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.domain.models.LanguageCode

@Composable
fun EmergencyScreen(language: LanguageCode) {
    val isMl = language == LanguageCode.ML

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "അടിയന്തര സഹായം (ഓഫ്‌ലൈനിലും ലഭ്യം)" else "Emergency Response (Available Offline)",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp,
            color = CriticalWarning
        )

        EmergencyCard(
            title = if (isMl) "1. ആദ്യ 15 മിനിറ്റിൽ ചെയ്യേണ്ടത്" else "1. First 15 Minutes — Stop Further Loss",
            bullets = if (isMl) listOf(
                "നിങ്ങളുടെ ബാങ്കിന്റെ ഔദ്യോഗിക ഹെൽപ്പ്‌ലൈനിൽ വിളിച്ച് അക്കൗണ്ടും കാർഡുകളും താൽക്കാലികമായി ബ്ലോക്ക് ചെയ്യുക.",
                "തട്ടിപ്പുകാരുമായുള്ള ഫോൺ കോളോ ചാറ്റോ ഉടൻ അവസാനിപ്പിക്കുക.",
                "AnyDesk അല്ലെങ്കിൽ TeamViewer പോലുള്ള സ്ക്രീൻ ഷെയറിംഗ് ആപ്പുകൾ ഉടൻ അൺഇൻസ്റ്റാൾ ചെയ്യുക."
            ) else listOf(
                "Call your bank's official fraud helpline immediately to freeze cards, UPI, and netbanking.",
                "Disconnect from the call and uninstall any remote-access app (AnyDesk, TeamViewer).",
                "Do not transfer any 'verification' or 'security deposit' amount."
            )
        )

        EmergencyCard(
            title = if (isMl) "2. ഔദ്യോഗിക റിപ്പോർട്ടിംഗ് (ഇന്ത്യ / യുകെ / യുഎഇ)" else "2. Official Reporting Helplines",
            bullets = if (isMl) listOf(
                "ഇന്ത്യ: 1930 (നാഷണൽ സൈബർ ക്രൈം ഹെൽപ്പ്‌ലൈൻ) • cybercrime.gov.in",
                "യുകെ: Action Fraud — 0300 123 2040 • report.ncsc.gov.uk",
                "യുഎഇ: Dubai Police eCrime (901) • Aman Service (800 2626)"
            ) else listOf(
                "India: Dial 1930 (National Cyber Crime Helpline) or report at cybercrime.gov.in",
                "United Kingdom: Action Fraud 0300 123 2040 or forward scam texts to 7726",
                "UAE: Dubai Police eCrime (901) or Abu Dhabi Aman Service (800 2626)"
            )
        )

        EmergencyCard(
            title = if (isMl) "3. തെളിവുകൾ സൂക്ഷിക്കുക" else "3. Preserve Evidence Safely",
            bullets = if (isMl) listOf(
                "തട്ടിപ്പ് സന്ദേശങ്ങൾ, ഇടപാട് ഐഡി (UTR), ഫോൺ നമ്പറുകൾ എന്നിവയുടെ സ്ക്രീൻഷോട്ട് സൂക്ഷിക്കുക.",
                "ഫോൺ റീസെറ്റ് ചെയ്യുന്നതിന് മുമ്പ് തെളിവുകൾ പകർത്തുക."
            ) else listOf(
                "Keep screenshots of messages, UPI transaction IDs (UTR), and caller numbers.",
                "Do not factory-reset your phone before recording incident details."
            )
        )
    }
}

@Composable
private fun EmergencyCard(title: String, bullets: List<String>) {
    Card(
        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(text = title, fontWeight = FontWeight.Bold, color = AquaMint, fontSize = 15.sp)
            bullets.forEach { item ->
                Text(text = "• $item", fontSize = 13.sp)
            }
        }
    }
}
