package com.cybersaathi.app.features.scanner

import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.platform.testTag
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.DeepOcean
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.detection.RiskEngine
import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.models.RiskLevel

@Composable
fun ScannerScreen(
    sharedText: String?,
    sharedImageUri: Uri?,
    language: LanguageCode,
    onLanguageChange: (LanguageCode) -> Unit,
    onClearShared: () -> Unit,
    onOpenEmergency: () -> Unit,
    onSaveToVault: ((AssessmentResult) -> Unit)? = null,
    onOpenExplain: ((AssessmentResult) -> Unit)? = null,
    onOpenFollowUp: (() -> Unit)? = null,
) {
    var inputText by remember { mutableStateOf(sharedText ?: "") }
    var result by remember { mutableStateOf<AssessmentResult?>(null) }

    LaunchedEffect(sharedText) {
        if (!sharedText.isNullOrBlank()) {
            inputText = sharedText
            result = null
        }
    }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        if (sharedText != null || sharedImageUri != null) {
            Surface(
                color = ElevatedSurface,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = if (language == LanguageCode.ML)
                        "ഷെയർ ചെയ്ത വിവരങ്ങൾ താഴെ പരിശോധിച്ച് വിശകലനം ചെയ്യുക."
                    else
                        "Shared content ready for review. Nothing is sent or saved automatically.",
                    color = AquaMint,
                    fontSize = 12.sp,
                    modifier = Modifier.padding(12.dp)
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            LanguageCode.entries.forEach { lang ->
                val selected = language == lang
                OutlinedButton(
                    onClick = { onLanguageChange(lang) },
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = if (selected) ElectricBlue else DeepOcean,
                        contentColor = com.cybersaathi.app.core.designsystem.ArcticWhite
                    )
                ) {
                    Text(lang.label, fontSize = 12.sp)
                }
            }
        }

        OutlinedTextField(
            value = inputText,
            onValueChange = {
                inputText = it
                result = null
            },
            label = {
                Text(
                    if (language == LanguageCode.ML) "സംശയാസ്പദമായ സന്ദേശം പേസ്റ്റ് ചെയ്യുക"
                    else "Paste suspicious message, SMS, or WhatsApp text"
                )
            },
            minLines = 4,
            modifier = Modifier.fillMaxWidth()
        )

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = {
                    inputText = ""
                    result = null
                    onClearShared()
                },
                modifier = Modifier.weight(1f)
            ) {
                Text(if (language == LanguageCode.ML) "മായ്ക്കുക" else "Clear")
            }

            Button(
                onClick = {
                    if (inputText.isNotBlank()) {
                        result = RiskEngine.evaluateMessage(inputText, language)
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.weight(2f)
            ) {
                Text(
                    text = if (language == LanguageCode.ML) "തട്ടിപ്പ് പരിശോധിക്കുക" else "Check for Scam",
                    fontWeight = FontWeight.Bold
                )
            }
        }

        result?.let { res ->
            Spacer(modifier = Modifier.height(4.dp))
            AssessmentResultCardView(
                result = res,
                displayLanguage = language,
                onToggleLanguage = {
                    onLanguageChange(if (language == LanguageCode.EN) LanguageCode.ML else LanguageCode.EN)
                },
                onOpenEmergency = onOpenEmergency,
                onSaveToVault = onSaveToVault,
                onOpenExplain = onOpenExplain,
                onOpenFollowUp = onOpenFollowUp
            )
        }
    }
}

@Composable
fun AssessmentResultCardView(
    result: AssessmentResult,
    displayLanguage: LanguageCode,
    onToggleLanguage: () -> Unit,
    onOpenEmergency: () -> Unit,
    onSaveToVault: ((AssessmentResult) -> Unit)? = null,
    onOpenExplain: ((AssessmentResult) -> Unit)? = null,
    onOpenFollowUp: (() -> Unit)? = null,
) {
    val badgeColor = when (result.riskLevel) {
        RiskLevel.CRITICAL, RiskLevel.HIGH -> CriticalWarning
        RiskLevel.SUSPICIOUS, RiskLevel.CAUTION -> KingfisherOrange
        RiskLevel.LOW_OBSERVED_RISK -> AquaMint
        RiskLevel.INSUFFICIENT_INFO -> com.cybersaathi.app.core.designsystem.SilverMist
    }

    Card(
        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
        shape = RoundedCornerShape(20.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Surface(color = badgeColor, shape = RoundedCornerShape(50)) {
                Text(
                    text = localizedRiskLabel(result.riskLevel, displayLanguage),
                    color = MidnightNavy,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 12.sp,
                    modifier = Modifier.testTag("assessment_risk").padding(horizontal = 12.dp, vertical = 4.dp)
                )
            }

            Text(
                text = result.localizedSummary(displayLanguage),
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp
            )

            result.indicators.forEach { ind ->
                Text(
                    text = "• ${if (displayLanguage == LanguageCode.ML) ind.descriptionMl else ind.descriptionEn}",
                    fontSize = 13.sp
                )
            }

            Text(
                text = if (displayLanguage == LanguageCode.ML) "നിർദ്ദേശിക്കുന്ന നടപടികൾ:" else "What should I do?",
                fontWeight = FontWeight.Bold,
                color = AquaMint,
                fontSize = 14.sp
            )
            result.localizedRecommendations(displayLanguage).forEach { rec ->
                Text(text = "• $rec", fontSize = 13.sp)
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onToggleLanguage) {
                    Text(
                        if (displayLanguage == LanguageCode.EN) "Explain in Malayalam" else "View in English",
                        fontSize = 12.sp
                    )
                }
                Button(
                    onClick = onOpenEmergency,
                    colors = ButtonDefaults.buttonColors(containerColor = KingfisherOrange, contentColor = MidnightNavy)
                ) {
                    Text(if (displayLanguage == LanguageCode.ML) "സഹായം വേണം" else "I Need Help", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }

            if (onSaveToVault != null || onOpenExplain != null) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    onSaveToVault?.let { saveFn ->
                        OutlinedButton(onClick = { saveFn(result) }) {
                            Text(
                                if (displayLanguage == LanguageCode.ML) "വോൾട്ടിൽ സൂക്ഷിക്കുക" else "Save to Vault",
                                fontSize = 12.sp
                            )
                        }
                    }
                    onOpenExplain?.let { explainFn ->
                        OutlinedButton(onClick = { explainFn(result) }) {
                            Text(
                                if (displayLanguage == LanguageCode.ML) "വിശദമായി കാണുക" else "Saathi Explain",
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            }

            if (onOpenFollowUp != null && result.riskLevel != RiskLevel.LOW_OBSERVED_RISK) {
                OutlinedButton(onClick = onOpenFollowUp, modifier = Modifier.fillMaxWidth()) {
                    Text(
                        if (displayLanguage == LanguageCode.ML) "നിങ്ങൾ ഇതിനോട് പ്രതികരിച്ചിട്ടുണ്ടോ?" else "Have you already interacted with this?",
                        fontSize = 12.sp
                    )
                }
            }

            com.cybersaathi.app.features.feedback.BetaFeedbackCard(
                riskCategory = result.category,
                language = displayLanguage
            )
        }
    }
}

internal fun localizedRiskLabel(level: RiskLevel, language: LanguageCode): String {
    val isMl = language == LanguageCode.ML
    return when (level) {
        RiskLevel.CRITICAL -> if (isMl) "ഗുരുതരമായ മുന്നറിയിപ്പ്" else "Critical warning"
        RiskLevel.HIGH -> if (isMl) "ഉയർന്ന അപകടസാധ്യത" else "High risk"
        RiskLevel.SUSPICIOUS -> if (isMl) "സംശയാസ്പദം" else "Suspicious"
        RiskLevel.CAUTION -> if (isMl) "ജാഗ്രത പാലിക്കുക" else "Caution"
        RiskLevel.LOW_OBSERVED_RISK -> if (isMl) "കുറഞ്ഞ അപകടസാധ്യത" else "Low observed risk"
        RiskLevel.INSUFFICIENT_INFO -> if (isMl) "കൂടുതൽ വിവരങ്ങൾ ആവശ്യമാണ്" else "Insufficient info"
    }
}
