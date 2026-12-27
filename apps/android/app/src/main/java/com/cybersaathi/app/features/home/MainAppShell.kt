package com.cybersaathi.app.features.home

import android.net.Uri
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.R
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.DeepOcean
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.scanner.ScannerScreen

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CyberSaathiAppRoot(
    sharedText: String?,
    sharedImageUri: Uri?,
    onClearShared: () -> Unit,
    onboardingCompleted: Boolean = false,
    languageCode: String = "en",
    privateMode: Boolean = true,
    onCompleteOnboarding: (String) -> Unit = {},
    onLanguageChange: (String) -> Unit = {},
    onPrivateModeChange: (Boolean) -> Unit = {},
    preferences: com.cybersaathi.app.data.preferences.UserPreferences = com.cybersaathi.app.data.preferences.UserPreferences(),
    onThemeChange: (com.cybersaathi.app.data.preferences.ThemeMode) -> Unit = {},
    onAutoLockChange: (Int) -> Unit = {},
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var scanMode by remember { mutableIntStateOf(0) } // 0 = Message, 1 = Website/QR
    var protectMode by remember { mutableIntStateOf(0) } // 0 = Before You Pay, 1 = Privacy Check, 2 = Emergency
    var language by remember(languageCode) {
        mutableStateOf(if (languageCode == LanguageCode.ML.code) LanguageCode.ML else LanguageCode.EN)
    }
    var onboardingDone by remember(onboardingCompleted) { mutableStateOf(onboardingCompleted) }

    LaunchedEffect(sharedText, sharedImageUri) {
        if (!sharedText.isNullOrBlank() || sharedImageUri != null) {
            onboardingDone = true
            selectedTab = 1 // Jump straight to Scan review when shared from another app
            scanMode = 0
        }
    }

    if (!onboardingDone) {
        OnboardingScreen(
            language = language,
            onSelectLanguage = {
                language = it
                onLanguageChange(it.code)
            },
            onComplete = {
                onboardingDone = true
                onCompleteOnboarding(language.code)
            }
        )
        return
    }

    val navItems = listOf(
        "Home" to Icons.Default.Home,
        "Scan" to Icons.Default.QrCodeScanner,
        "Saathi AI" to Icons.Default.SmartToy,
        "Protect" to Icons.Default.Shield,
        "Profile" to Icons.Default.Person,
    )

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Image(
                            painter = painterResource(id = R.drawable.ic_kingfisher_logo),
                            contentDescription = "CyberSaathi",
                            modifier = Modifier.size(32.dp).clip(RoundedCornerShape(8.dp))
                        )
                        Text("CyberSaathi", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    }
                },
                actions = {
                    Surface(color = ElevatedSurface, shape = RoundedCornerShape(50)) {
                        Text(
                            text = if (privateMode) "Private Mode" else "Balanced",
                            color = AquaMint,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(containerColor = DeepOcean) {
                navItems.forEachIndexed { idx, (label, icon) ->
                    NavigationBarItem(
                        selected = selectedTab == idx,
                        onClick = { selectedTab = idx },
                        icon = { Icon(icon, contentDescription = label) },
                        label = { Text(label, fontSize = 11.sp) }
                    )
                }
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            when (selectedTab) {
                0 -> HomeOverviewScreen(
                    language = language,
                    onStartScan = { selectedTab = 1 },
                    onOpenEmergency = { selectedTab = 3 }
                )
                1 -> {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                    ) {
                        val isMl = language == LanguageCode.ML
                        androidx.compose.material3.FilterChip(
                            selected = scanMode == 0,
                            onClick = { scanMode = 0 },
                            label = { Text(if (isMl) "സന്ദേശം" else "Message") }
                        )
                        androidx.compose.material3.FilterChip(
                            selected = scanMode == 1,
                            onClick = { scanMode = 1 },
                            label = { Text(if (isMl) "വെബ്സൈറ്റ് / QR" else "Website / QR") }
                        )
                    }
                    if (scanMode == 0) {
                        ScannerScreen(
                            sharedText = sharedText,
                            sharedImageUri = sharedImageUri,
                            language = language,
                            onLanguageChange = {
                                language = it
                                onLanguageChange(it.code)
                            },
                            onClearShared = onClearShared,
                            onOpenEmergency = {
                                selectedTab = 3
                                protectMode = 2
                            }
                        )
                    } else {
                        com.cybersaathi.app.features.qr.QrAndUrlScreen(
                            language = language,
                            onToggleLanguage = {
                                val next = if (language == LanguageCode.EN) LanguageCode.ML else LanguageCode.EN
                                language = next
                                onLanguageChange(next.code)
                            },
                            onOpenEmergency = {
                                selectedTab = 3
                                protectMode = 2
                            }
                        )
                    }
                }
                2 -> LocalAssistantScreen(language = language)
                3 -> {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                    ) {
                        val isMl = language == LanguageCode.ML
                        androidx.compose.material3.FilterChip(
                            selected = protectMode == 0,
                            onClick = { protectMode = 0 },
                            label = { Text(if (isMl) "പേയ്‌മെന്റ്" else "Pay Check") }
                        )
                        androidx.compose.material3.FilterChip(
                            selected = protectMode == 1,
                            onClick = { protectMode = 1 },
                            label = { Text(if (isMl) "പ്രൈവസി" else "Privacy") }
                        )
                        androidx.compose.material3.FilterChip(
                            selected = protectMode == 2,
                            onClick = { protectMode = 2 },
                            label = { Text(if (isMl) "അടിയന്തര സഹായം" else "Emergency") }
                        )
                    }
                    when (protectMode) {
                        0 -> com.cybersaathi.app.features.beforeyoupay.BeforeYouPayScreen(language = language)
                        1 -> com.cybersaathi.app.features.privacycheck.PrivacyCheckScreen(language = language)
                        else -> com.cybersaathi.app.features.emergency.EmergencyScreen(language = language)
                    }
                }
                4 -> com.cybersaathi.app.features.settings.SettingsScreen(
                    preferences = preferences,
                    onLanguageChange = { code ->
                        language = if (code == LanguageCode.ML.code) LanguageCode.ML else LanguageCode.EN
                        onLanguageChange(code)
                    },
                    onThemeChange = onThemeChange,
                    onPrivateModeChange = onPrivateModeChange,
                    onAutoLockChange = onAutoLockChange
                )
            }
        }
    }
}

@Composable
private fun OnboardingScreen(
    language: LanguageCode,
    onSelectLanguage: (LanguageCode) -> Unit,
    onComplete: () -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Image(
            painter = painterResource(id = R.drawable.ic_kingfisher_logo),
            contentDescription = "CyberSaathi Kingfisher",
            modifier = Modifier.size(96.dp).clip(RoundedCornerShape(24.dp))
        )
        Text(
            text = "Your personal digital safety companion.",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp,
            modifier = Modifier.padding(top = 20.dp)
        )
        Text(
            text = "Check suspicious messages, screenshots, and links on your device. No account required.",
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 8.dp, bottom = 20.dp)
        )
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            LanguageCode.entries.forEach { lang ->
                Button(
                    onClick = { onSelectLanguage(lang) },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (language == lang) ElectricBlue else ElevatedSurface
                    )
                ) {
                    Text(lang.label)
                }
            }
        }
        Button(
            onClick = onComplete,
            colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
            modifier = Modifier.fillMaxWidth().padding(top = 24.dp)
        ) {
            Text("Continue without an account", fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun HomeOverviewScreen(
    language: LanguageCode,
    onStartScan: () -> Unit,
    onOpenEmergency: () -> Unit,
) {
    Column(
        modifier = Modifier.verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = if (language == LanguageCode.ML) "ഇത് തട്ടിപ്പാണോ എന്ന് സംശയമുണ്ടോ?" else "Not sure if it's a scam?",
            fontWeight = FontWeight.ExtraBold,
            fontSize = 26.sp
        )
        Text(
            text = if (language == LanguageCode.ML) "പ്രവർത്തിക്കുന്നതിന് മുമ്പ് നിങ്ങളുടെ ഫോണിൽ തന്നെ പരിശോധിക്കുക." else "Check it before you act. Processed locally on your device.",
            fontSize = 14.sp
        )
        Button(
            onClick = onStartScan,
            colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (language == LanguageCode.ML) "തട്ടിപ്പ് പരിശോധിക്കുക" else "Check for Scam", fontWeight = FontWeight.Bold)
        }
        Button(
            onClick = onOpenEmergency,
            colors = ButtonDefaults.buttonColors(containerColor = KingfisherOrange, contentColor = MidnightNavy),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (language == LanguageCode.ML) "സഹായം വേണം (Emergency)" else "I Need Help (Emergency)", fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun LocalAssistantScreen(language: LanguageCode) {
    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Saathi AI (Local Knowledge Assistant)", fontWeight = FontWeight.Bold, fontSize = 18.sp)
        Card(colors = CardDefaults.cardColors(containerColor = ElevatedSurface)) {
            Text(
                text = if (language == LanguageCode.ML)
                    "നിങ്ങളുടെ ഫോണിൽ തന്നെ പ്രവർത്തിക്കുന്ന സഹായി: OTP, PIN, പാസ്‌വേഡ് എന്നിവ ഒരിക്കലും ആരുമായും പങ്കുവെക്കരുത്."
                else
                    "On-device guidance: Never share OTPs, PINs, or scan a QR code to 'receive' money.",
                modifier = Modifier.padding(16.dp),
                fontSize = 14.sp
            )
        }
    }
}

@Composable
private fun EmergencyAndProtectScreen(language: LanguageCode) {
    Column(
        modifier = Modifier.verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text(
            text = if (language == LanguageCode.ML) "ഡിജിറ്റൽ എമർജൻസി സഹായം" else "Digital Emergency Assistance",
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp
        )
        val contacts = listOf(
            "India Cyber Crime Helpline: 1930 (cybercrime.gov.in)",
            "UK Fraud Stop Line: 159 / Action Fraud 0300 123 2040",
            "UAE Dubai Police eCrime: 901 / ecrime.ae"
        )
        contacts.forEach { c ->
            Card(colors = CardDefaults.cardColors(containerColor = ElevatedSurface), modifier = Modifier.fillMaxWidth()) {
                Text(c, modifier = Modifier.padding(14.dp), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun ProfileAndPrivacyScreen(
    language: LanguageCode,
    onLanguageChange: (LanguageCode) -> Unit,
) {
    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Privacy & Vault Settings", fontWeight = FontWeight.Bold, fontSize = 18.sp)
        Text("• Local-only processing active (Private Mode)\n• Android Keystore AES-256-GCM ready\n• Zero SMS/Call-log/Accessibility permissions requested", fontSize = 13.sp)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            LanguageCode.entries.forEach { lang ->
                Button(
                    onClick = { onLanguageChange(lang) },
                    colors = ButtonDefaults.buttonColors(containerColor = if (language == lang) ElectricBlue else ElevatedSurface)
                ) {
                    Text(lang.label)
                }
            }
        }
    }
}
