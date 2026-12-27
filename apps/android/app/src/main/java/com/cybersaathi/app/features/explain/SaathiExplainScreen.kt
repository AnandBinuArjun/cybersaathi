package com.cybersaathi.app.features.explain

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
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.scanner.localizedRiskLabel

@Composable
fun SaathiExplainScreen(
    result: AssessmentResult?,
    language: LanguageCode,
    onToggleLanguage: () -> Unit,
    onBack: () -> Unit
) {
    val isMl = language == LanguageCode.ML

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "സാഥി വിശദീകരണം" else "Saathi Explain",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )

        if (result == null) {
            Text(
                text = if (isMl) "ആദ്യം ഒരു സന്ദേശമോ ലിങ്കോ പരിശോധിക്കുക." else "Run a message or link check first to inspect its evidence breakdown.",
                fontSize = 14.sp
            )
            OutlinedButton(onClick = onBack) {
                Text(if (isMl) "തിരികെ പോകുക" else "Back")
            }
            return
        }

        Surface(color = KingfisherOrange, shape = RoundedCornerShape(50)) {
            Text(
                text = localizedRiskLabel(result.riskLevel, language),
                color = MidnightNavy,
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
            )
        }

        Card(colors = CardDefaults.cardColors(containerColor = ElevatedSurface), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = if (isMl) "മറച്ച പ്രിവ്യൂ (സ്വകാര്യതയ്ക്കായി)" else "Masked Preview",
                    color = AquaMint,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
                Text(text = result.redactedPreview, fontSize = 13.sp)
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = ElevatedSurface), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = if (isMl) "കണ്ടെത്തിയ തെളിവുകൾ" else "What CyberSaathi Detected",
                    color = AquaMint,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
                if (result.indicators.isEmpty()) {
                    Text(
                        text = if (isMl) "വ്യക്തമായ തട്ടിപ്പ് ലക്ഷണങ്ങൾ കണ്ടെത്തിയില്ല." else "No specific scam indicators matched.",
                        fontSize = 13.sp
                    )
                } else {
                    result.indicators.forEach { ind ->
                        Text(
                            text = "• ${if (isMl) ind.descriptionMl else ind.descriptionEn}",
                            fontSize = 13.sp
                        )
                    }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = ElevatedSurface), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = if (isMl) "അറിയാത്ത കാര്യങ്ങൾ & പരിമിതികൾ" else "What Remains Unknown",
                    color = KingfisherOrange,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
                Text(
                    text = if (isMl)
                        "പ്രൈവറ്റ് മോഡിൽ ബാഹ്യ വെബ്സൈറ്റ് റെപ്യൂട്ടേഷൻ പരിശോധിക്കുന്നില്ല. അയച്ചയാളുടെ യഥാർത്ഥ ഐഡന്റിറ്റി ഔദ്യോഗിക ചാനൽ വഴി മാത്രം ഉറപ്പുവരുത്തുക."
                    else
                        "In Private Mode, live external domain reputation and sender identity are not queried. Never treat low observed risk as a guarantee of safety.",
                    fontSize = 12.sp
                )
            }
        }

        OutlinedButton(onClick = onToggleLanguage, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "View in English" else "മലയാളത്തിൽ കാണുക")
        }
        OutlinedButton(onClick = onBack, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "തിരികെ പോകുക" else "Back")
        }
    }
}
