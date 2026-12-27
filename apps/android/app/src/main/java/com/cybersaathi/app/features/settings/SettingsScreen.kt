package com.cybersaathi.app.features.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ArcticWhite
import com.cybersaathi.app.core.designsystem.DeepOcean
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.data.preferences.ThemeMode
import com.cybersaathi.app.data.preferences.UserPreferences
import com.cybersaathi.app.domain.models.LanguageCode

@Composable
fun SettingsScreen(
    preferences: UserPreferences,
    onLanguageChange: (String) -> Unit,
    onThemeChange: (ThemeMode) -> Unit,
    onPrivateModeChange: (Boolean) -> Unit,
    onAutoLockChange: (Int) -> Unit,
    onSimpleModeChange: (Boolean) -> Unit = {},
    onOpenVault: () -> Unit = {},
    onOpenPrivacyDashboard: () -> Unit = {},
) {
    val isMl = preferences.languageCode == LanguageCode.ML.code

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = if (isMl) "പ്രൈവസി & ക്രമീകരണങ്ങൾ" else "Privacy & Settings",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (isMl) "പ്രൈവറ്റ് മോഡ് (ഉപകരണത്തിൽ മാത്രം)" else "Private Mode (On-device only)",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                    )
                    Text(
                        text = if (isMl)
                            "സന്ദേശങ്ങളും ലിങ്കുകളും സെർവറിലേക്ക് അയയ്ക്കാതെ ഫോണിൽ തന്നെ പരിശോധിക്കുന്നു."
                        else
                            "All scam, URL, QR, and privacy checks stay strictly on this device.",
                        fontSize = 12.sp
                    )
                }
                Switch(checked = preferences.privateMode, onCheckedChange = onPrivateModeChange)
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (isMl) "സാഥി സിമ്പിൾ മോഡ് (മുതിർന്നവർക്കായി)" else "Saathi Simple Mode",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                    )
                    Text(
                        text = if (isMl)
                            "വലിയ അക്ഷരങ്ങളും 4 ലളിതമായ ബട്ടണുകളും മാത്രം."
                        else
                            "Larger text, high contrast, and 4 clear actions for non-technical users.",
                        fontSize = 12.sp
                    )
                }
                Switch(checked = preferences.simpleModeEnabled, onCheckedChange = onSimpleModeChange)
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = if (isMl) "ഭാഷ (Language)" else "Language",
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    LanguageCode.entries.forEach { lang ->
                        val selected = preferences.languageCode == lang.code
                        OutlinedButton(
                            onClick = { onLanguageChange(lang.code) },
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = if (selected) ElectricBlue else DeepOcean,
                                contentColor = ArcticWhite
                            )
                        ) {
                            Text(lang.label, fontSize = 13.sp)
                        }
                    }
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = if (isMl) "തീം (Theme)" else "Appearance",
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(
                        ThemeMode.SYSTEM to (if (isMl) "സിസ്റ്റം" else "System"),
                        ThemeMode.DARK to (if (isMl) "ഡാർക്ക്" else "Dark"),
                        ThemeMode.LIGHT to (if (isMl) "ലൈറ്റ്" else "Light")
                    ).forEach { (mode, label) ->
                        val selected = preferences.themeMode == mode
                        OutlinedButton(
                            onClick = { onThemeChange(mode) },
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = if (selected) ElectricBlue else DeepOcean,
                                contentColor = ArcticWhite
                            )
                        ) {
                            Text(label, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = if (isMl) "വോൾട്ട് ഓട്ടോ-ലോക്ക്" else "Vault Auto-Lock",
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(
                        0 to (if (isMl) "ഉടൻ" else "Immediate"),
                        60 to "1m",
                        300 to "5m",
                        900 to "15m"
                    ).forEach { (sec, label) ->
                        val selected = preferences.autoLockSeconds == sec
                        OutlinedButton(
                            onClick = { onAutoLockChange(sec) },
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = if (selected) ElectricBlue else DeepOcean,
                                contentColor = ArcticWhite
                            )
                        ) {
                            Text(label, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = if (isMl) "ഓഫ്‌ലൈൻ തയ്യാറെടുപ്പ്" else "Offline Readiness",
                    fontWeight = FontWeight.Bold,
                    color = AquaMint,
                    fontSize = 15.sp
                )
                Text(
                    text = if (isMl)
                        "പ്രാദേശിക തട്ടിപ്പ് നിയമങ്ങൾ, URL പരിശോധന, പ്രൈവസി ചെക്ക്, അടിയന്തര സഹായം എന്നിവ ഇന്റർനെറ്റ് ഇല്ലാതെ പ്രവർത്തിക്കും."
                    else
                        "Local scam rules, URL/QR structural checks, PII redaction, and emergency guides work offline.",
                    fontSize = 13.sp
                )
            }
        }

        OutlinedButton(onClick = onOpenVault, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "എൻക്രിപ്റ്റഡ് വോൾട്ട് തുറക്കുക" else "Open Encrypted Vault")
        }
        OutlinedButton(onClick = onOpenPrivacyDashboard, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "പ്രൈവസി ഡാഷ്ബോർഡ്" else "Open Privacy Dashboard")
        }
    }
}
