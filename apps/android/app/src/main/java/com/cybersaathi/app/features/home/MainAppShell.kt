package com.cybersaathi.app.features.home

import android.net.Uri
import android.content.res.Configuration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.MaterialTheme
import com.cybersaathi.app.core.designsystem.ArcticWhite
import android.speech.tts.TextToSpeech
import androidx.activity.compose.BackHandler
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
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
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
import com.cybersaathi.app.core.navigation.AppDestination
import com.cybersaathi.app.data.preferences.ThemeMode
import com.cybersaathi.app.data.preferences.UserPreferences
import com.cybersaathi.app.data.repositories.AndroidVaultRepository
import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.assistant.InteractiveAssistantScreen
import com.cybersaathi.app.features.beforeyoupay.BeforeYouPayScreen
import com.cybersaathi.app.features.emergency.EmergencyScreen
import com.cybersaathi.app.features.explain.SaathiExplainScreen
import com.cybersaathi.app.features.privacycheck.PrivacyCheckScreen
import com.cybersaathi.app.features.qr.QrAndUrlScreen
import com.cybersaathi.app.features.scanner.ScannerScreen
import com.cybersaathi.app.features.screenshot.ScreenshotScreen
import com.cybersaathi.app.features.settings.SettingsScreen
import com.cybersaathi.app.features.sharesheet.IncomingContentParser
import com.cybersaathi.app.features.sharesheet.ShareReviewScreen
import com.cybersaathi.app.features.vault.VaultScreen
import kotlinx.coroutines.launch
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CyberSaathiAppRoot(
    sharedText: String?,
    sharedImageUri: Uri?,
    shareEventId: Long = 0L,
    quickAction: String? = null,
    onClearQuickAction: () -> Unit = {},
    onClearShared: () -> Unit,
    onboardingCompleted: Boolean = false,
    languageCode: String = "en",
    privateMode: Boolean = true,
    vaultUnlocked: Boolean = false,
    onVaultUnlockChanged: (Boolean) -> Unit = {},
    onCompleteOnboarding: (String) -> Unit = {},
    onLanguageChange: (String) -> Unit = {},
    onPrivateModeChange: (Boolean) -> Unit = {},
    preferences: UserPreferences = UserPreferences(),
    onThemeChange: (ThemeMode) -> Unit = {},
    onAutoLockChange: (Int) -> Unit = {},
    onSimpleModeChange: (Boolean) -> Unit = {},
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val vaultRepository = remember { AndroidVaultRepository(context.applicationContext) }

    var destination by remember { mutableStateOf<AppDestination>(AppDestination.Home) }
    var previousDestination by remember { mutableStateOf<AppDestination>(AppDestination.Home) }
    var prefilledUrl by remember { mutableStateOf<String?>(null) }
    var prefilledMessage by remember { mutableStateOf<String?>(null) }
    var redactImageUri by remember { mutableStateOf<Uri?>(null) }
    var explainTarget by remember { mutableStateOf<AssessmentResult?>(null) }

    var language by remember(languageCode) {
        mutableStateOf(if (languageCode == LanguageCode.ML.code) LanguageCode.ML else LanguageCode.EN)
    }
    var onboardingDone by remember(onboardingCompleted) { mutableStateOf(onboardingCompleted) }

    fun navigateTo(next: AppDestination) {
        if (next != destination) {
            if (destination == AppDestination.ShareReview && next != AppDestination.ScanScreenshot) onClearShared()
            previousDestination = destination
            destination = next
        }
    }

    LaunchedEffect(shareEventId, sharedText, sharedImageUri) {
        if (shareEventId > 0L && (!sharedText.isNullOrBlank() || sharedImageUri != null)) {
            onboardingDone = true
            prefilledUrl = null
            prefilledMessage = null
            destination = AppDestination.ShareReview
        }
    }

    LaunchedEffect(quickAction) {
        when (quickAction) {
            "checkup" -> { destination = AppDestination.SecurityCheckup; onClearQuickAction() }
            "scan" -> { onboardingDone = true; destination = AppDestination.ScanMessage; onClearQuickAction() }
            "qr" -> { onboardingDone = true; destination = AppDestination.ScanQr; onClearQuickAction() }
            "screenshot" -> { onboardingDone = true; destination = AppDestination.ScanScreenshot; onClearQuickAction() }
            "privacy" -> { onboardingDone = true; destination = AppDestination.PrivacyCheck; onClearQuickAction() }
            "emergency" -> { onboardingDone = true; destination = AppDestination.Emergency; onClearQuickAction() }
        }
    }

    BackHandler(enabled = onboardingDone && destination != AppDestination.Home) {
        if (destination == AppDestination.ShareReview) onClearShared()
        destination = if (destination == AppDestination.Explain) previousDestination else AppDestination.Home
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

    val isMl = language == LanguageCode.ML
    val isScanFamily = destination in setOf(
        AppDestination.ScanMessage,
        AppDestination.ScanScreenshot,
        AppDestination.ScanWebsite,
        AppDestination.ScanQr
    )
    val isProtectFamily = destination in setOf(
        AppDestination.BeforeYouPay,
        AppDestination.PrivacyCheck,
        AppDestination.Emergency,
        AppDestination.Vault,
        AppDestination.SecurityCheckup
    )

    val saveAssessmentToVault: (AssessmentResult) -> Unit = { assessment ->
        val res = vaultRepository.saveAssessment(assessment)
        scope.launch {
            snackbarHostState.showSnackbar(
                res.fold(
                    onSuccess = {
                        if (isMl) "വോൾട്ടിൽ സുരക്ഷിതമായി സംരക്ഷിച്ചു." else "Saved encrypted assessment to Vault."
                    },
                    onFailure = {
                        if (isMl) "സംരക്ഷിക്കാൻ കഴിഞ്ഞില്ല." else "Could not save to Vault."
                    }
                )
            )
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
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
                NavigationBarItem(
                    selected = destination == AppDestination.Home,
                    onClick = { navigateTo(AppDestination.Home) },
                    icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                    label = { Text("Home", fontSize = 11.sp) }
                )
                NavigationBarItem(
                    selected = isScanFamily,
                    onClick = { navigateTo(AppDestination.ScanMessage) },
                    icon = { Icon(Icons.Default.QrCodeScanner, contentDescription = "Scan") },
                    label = { Text("Scan", fontSize = 11.sp) }
                )
                NavigationBarItem(
                    selected = destination == AppDestination.Assistant,
                    onClick = { navigateTo(AppDestination.Assistant) },
                    icon = { Icon(Icons.Default.SmartToy, contentDescription = "Saathi AI") },
                    label = { Text("Saathi AI", fontSize = 11.sp) }
                )
                NavigationBarItem(
                    selected = isProtectFamily,
                    onClick = { navigateTo(AppDestination.BeforeYouPay) },
                    icon = { Icon(Icons.Default.Shield, contentDescription = "Protect") },
                    label = { Text("Protect", fontSize = 11.sp) }
                )
                NavigationBarItem(
                    selected = destination == AppDestination.Settings,
                    onClick = { navigateTo(AppDestination.Settings) },
                    icon = { Icon(Icons.Default.Person, contentDescription = "Profile") },
                    label = { Text("Profile", fontSize = 11.sp) }
                )
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            if (isScanFamily) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                ) {
                    FilterChip(
                        selected = destination == AppDestination.ScanMessage,
                        onClick = {
                            prefilledUrl = null
                            navigateTo(AppDestination.ScanMessage)
                        },
                        label = { Text(if (isMl) "സന്ദേശം" else "Message") }
                    )
                    FilterChip(
                        selected = destination == AppDestination.ScanScreenshot,
                        onClick = {
                            prefilledUrl = null
                            prefilledMessage = null
                            navigateTo(AppDestination.ScanScreenshot)
                        },
                        label = { Text(if (isMl) "സ്ക്രീൻഷോട്ട്" else "Screenshot") }
                    )
                    FilterChip(
                        selected = destination == AppDestination.ScanWebsite || destination == AppDestination.ScanQr,
                        onClick = {
                            prefilledMessage = null
                            navigateTo(AppDestination.ScanQr)
                        },
                        label = { Text(if (isMl) "വെബ് / QR" else "Website / QR") }
                    )
                }
            } else if (isProtectFamily) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    FilterChip(
                        selected = destination == AppDestination.BeforeYouPay,
                        onClick = { navigateTo(AppDestination.BeforeYouPay) },
                        label = { Text(if (isMl) "പേയ്‌മെന്റ്" else "Pay", fontSize = 11.sp) }
                    )
                    FilterChip(
                        selected = destination == AppDestination.PrivacyCheck,
                        onClick = { navigateTo(AppDestination.PrivacyCheck) },
                        label = { Text(if (isMl) "പ്രൈവസി" else "Privacy", fontSize = 11.sp) }
                    )
                    FilterChip(
                        selected = destination == AppDestination.Vault,
                        onClick = { navigateTo(AppDestination.Vault) },
                        label = { Text(if (isMl) "വോൾട്ട്" else "Vault", fontSize = 11.sp) }
                    )
                    FilterChip(
                        selected = destination == AppDestination.Emergency,
                        onClick = { navigateTo(AppDestination.Emergency) },
                        label = { Text(if (isMl) "സഹായം" else "Emergency", fontSize = 11.sp) }
                    )
                    FilterChip(
                        selected = destination == AppDestination.SecurityCheckup,
                        onClick = { navigateTo(AppDestination.SecurityCheckup) },
                        label = { Text(if (isMl) "ചെക്കപ്പ്" else "Checkup", fontSize = 11.sp) }
                    )
                }
            }

            when (destination) {
                AppDestination.Home -> {
                    if (preferences.simpleModeEnabled) {
                        SimpleModeHomeScreen(
                            language = language,
                            onCheckMessage = { navigateTo(AppDestination.ScanMessage) },
                            onCheckScreenshot = { navigateTo(AppDestination.ScanScreenshot) },
                            onCheckQr = { navigateTo(AppDestination.ScanQr) },
                            onOpenEmergency = { navigateTo(AppDestination.Emergency) }
                        )
                    } else {
                        HomeOverviewScreen(
                            language = language,
                            onStartScan = { navigateTo(AppDestination.ScanMessage) },
                            onOpenScreenshot = { navigateTo(AppDestination.ScanScreenshot) },
                            onOpenQr = { navigateTo(AppDestination.ScanQr) },
                            onOpenBeforeYouPay = { navigateTo(AppDestination.BeforeYouPay) },
                            onOpenPrivacyCheck = { navigateTo(AppDestination.PrivacyCheck) },
                            onOpenVault = { navigateTo(AppDestination.Vault) },
                            onOpenEmergency = { navigateTo(AppDestination.Emergency) }
                        )
                    }
                }
                AppDestination.ShareReview -> {
                    val parsed = IncomingContentParser.parse(sharedText, sharedImageUri)
                    androidx.compose.runtime.key(shareEventId) {
                        ShareReviewScreen(
                            parsed = parsed,
                            language = language,
                            onCheckMessage = { msg ->
                                prefilledMessage = msg
                                onClearShared()
                                navigateTo(AppDestination.ScanMessage)
                            },
                            onCheckWebsite = { url ->
                                prefilledUrl = url
                                onClearShared()
                                navigateTo(AppDestination.ScanQr)
                            },
                            onCheckScreenshot = {
                                navigateTo(AppDestination.ScanScreenshot)
                            },
                            onCancel = {
                                onClearShared()
                                navigateTo(AppDestination.Home)
                            }
                        )
                    }
                }
                AppDestination.ScanMessage -> ScannerScreen(
                    sharedText = prefilledMessage ?: sharedText,
                    sharedImageUri = sharedImageUri,
                    language = language,
                    onLanguageChange = {
                        language = it
                        onLanguageChange(it.code)
                    },
                    onClearShared = {
                        prefilledMessage = null
                        onClearShared()
                    },
                    onOpenEmergency = { navigateTo(AppDestination.Emergency) },
                    onSaveToVault = saveAssessmentToVault,
                    onOpenExplain = { res ->
                        explainTarget = res
                        navigateTo(AppDestination.Explain)
                    },
                    onOpenFollowUp = { navigateTo(AppDestination.IncidentFollowUp) }
                )
                AppDestination.ScanScreenshot -> ScreenshotScreen(
                    sharedImageUri = sharedImageUri,
                    language = language,
                    onToggleLanguage = {
                        val next = if (language == LanguageCode.EN) LanguageCode.ML else LanguageCode.EN
                        language = next
                        onLanguageChange(next.code)
                    },
                    onClearShared = onClearShared,
                    onOpenEmergency = { navigateTo(AppDestination.Emergency) },
                    onOpenPrivacyRedact = { uri ->
                        redactImageUri = uri
                        navigateTo(AppDestination.PrivacyCheck)
                    }
                )
                AppDestination.ScanWebsite, AppDestination.ScanQr -> QrAndUrlScreen(
                    language = language,
                    initialPayload = prefilledUrl,
                    onToggleLanguage = {
                        val next = if (language == LanguageCode.EN) LanguageCode.ML else LanguageCode.EN
                        language = next
                        onLanguageChange(next.code)
                    },
                    onOpenEmergency = { navigateTo(AppDestination.Emergency) },
                    onSaveToVault = saveAssessmentToVault,
                    onOpenExplain = { res ->
                        explainTarget = res
                        navigateTo(AppDestination.Explain)
                    },
                    onOpenFollowUp = { navigateTo(AppDestination.IncidentFollowUp) }
                )
                AppDestination.Explain -> SaathiExplainScreen(
                    result = explainTarget,
                    language = language,
                    onToggleLanguage = {
                        val next = if (language == LanguageCode.EN) LanguageCode.ML else LanguageCode.EN
                        language = next
                        onLanguageChange(next.code)
                    },
                    onBack = { destination = previousDestination }
                )
                AppDestination.Assistant -> InteractiveAssistantScreen(language = language)
                AppDestination.BeforeYouPay -> BeforeYouPayScreen(language = language)
                AppDestination.PrivacyCheck -> PrivacyCheckScreen(
                    language = language,
                    initialImageUri = redactImageUri
                )
                AppDestination.Emergency -> EmergencyScreen(language = language)
                AppDestination.IncidentFollowUp -> com.cybersaathi.app.features.followup.IncidentFollowUpScreen(
                    language = language,
                    onOpenEmergency = { navigateTo(AppDestination.Emergency) },
                    onBack = { destination = previousDestination }
                )
                AppDestination.Vault -> VaultScreen(
                    language = language,
                    isUnlocked = vaultUnlocked,
                    onUnlockSuccess = { onVaultUnlockChanged(true) },
                    onLockNow = { onVaultUnlockChanged(false) }
                )
                AppDestination.SecurityCheckup -> com.cybersaathi.app.features.checkup.SecurityCheckupScreen(language = language)
                AppDestination.OfflineCapabilities -> com.cybersaathi.app.features.privacy.OfflineCapabilitiesScreen(
                    language = language,
                    onBack = { destination = AppDestination.PrivacyDashboard }
                )
                AppDestination.PrivacyDashboard -> com.cybersaathi.app.features.privacy.PrivacyDashboardScreen(
                    preferences = preferences,
                    vaultUnlocked = vaultUnlocked,
                    onOpenVault = { navigateTo(AppDestination.Vault) },
                    onOpenOfflineCapabilities = { navigateTo(AppDestination.OfflineCapabilities) }
                )
                AppDestination.Settings -> SettingsScreen(
                    preferences = preferences,
                    onLanguageChange = { code ->
                        language = if (code == LanguageCode.ML.code) LanguageCode.ML else LanguageCode.EN
                        onLanguageChange(code)
                    },
                    onThemeChange = onThemeChange,
                    onPrivateModeChange = onPrivateModeChange,
                    onAutoLockChange = onAutoLockChange,
                    onSimpleModeChange = onSimpleModeChange,
                    onOpenVault = { navigateTo(AppDestination.Vault) },
                    onOpenPrivacyDashboard = { navigateTo(AppDestination.PrivacyDashboard) }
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
    val context = LocalContext.current
    val config = Configuration(context.resources.configuration).apply {
        setLocale(java.util.Locale.forLanguageTag(language.code))
    }
    val copy = context.createConfigurationContext(config)
    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.background,
        contentColor = MaterialTheme.colorScheme.onBackground
    ) {
        Column(
            modifier = Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Image(
                painter = painterResource(id = R.drawable.ic_kingfisher_logo),
                contentDescription = "CyberSaathi Kingfisher",
                modifier = Modifier.size(96.dp).clip(RoundedCornerShape(24.dp))
            )
            Text(
                text = copy.getString(R.string.welcome_companion),
                fontWeight = FontWeight.Bold,
                fontSize = 22.sp,
                modifier = Modifier.padding(top = 20.dp)
            )
            Text(
                text = copy.getString(R.string.welcome_check),
                fontSize = 14.sp,
                modifier = Modifier.padding(top = 8.dp, bottom = 20.dp)
            )
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                LanguageCode.entries.forEach { lang ->
                    Button(
                        onClick = { onSelectLanguage(lang) },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (language == lang) ElectricBlue else ElevatedSurface,
                            contentColor = ArcticWhite
                        )
                    ) {
                        Text((if (language == lang) "✓ " else "") + lang.label)
                    }
                }
            }
            Button(
                onClick = onComplete,
                colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 24.dp)
                    .testTag("onboarding_continue")
            ) {
                Text(copy.getString(R.string.welcome_continue), fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun HomeOverviewScreen(
    language: LanguageCode,
    onStartScan: () -> Unit,
    onOpenScreenshot: () -> Unit,
    onOpenQr: () -> Unit,
    onOpenBeforeYouPay: () -> Unit,
    onOpenPrivacyCheck: () -> Unit,
    onOpenVault: () -> Unit,
    onOpenEmergency: () -> Unit,
) {
    val isMl = language == LanguageCode.ML
    Column(
        modifier = Modifier.verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "ഇത് തട്ടിപ്പാണോ എന്ന് സംശയമുണ്ടോ?" else "Not sure if it's a scam?",
            fontWeight = FontWeight.ExtraBold,
            fontSize = 26.sp
        )
        Text(
            text = if (isMl) "പ്രവർത്തിക്കുന്നതിന് മുമ്പ് നിങ്ങളുടെ ഫോണിൽ തന്നെ പരിശോധിക്കുക." else "Check it before you act. Processed locally on your device.",
            fontSize = 14.sp
        )
        Button(
            onClick = onStartScan,
            colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
            modifier = Modifier.fillMaxWidth().testTag("home_check_scam")
        ) {
            Text(if (isMl) "തട്ടിപ്പ് പരിശോധിക്കുക" else "Check for Scam", fontWeight = FontWeight.Bold)
        }

        Button(
            onClick = onOpenEmergency,
            colors = ButtonDefaults.buttonColors(containerColor = KingfisherOrange, contentColor = MidnightNavy),
            modifier = Modifier.fillMaxWidth().testTag("home_emergency_button")
        ) {
            Text(if (isMl) "സഹായം വേണം (Emergency)" else "I Need Help (Emergency)", fontWeight = FontWeight.Bold)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(onClick = onOpenScreenshot, modifier = Modifier.weight(1f)) {
                Text(if (isMl) "സ്ക്രീൻഷോട്ട്" else "Screenshot", fontSize = 12.sp)
            }
            OutlinedButton(onClick = onOpenQr, modifier = Modifier.weight(1f)) {
                Text(if (isMl) "QR / ലിങ്ക്" else "Scan QR / URL", fontSize = 12.sp)
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(onClick = onOpenBeforeYouPay, modifier = Modifier.weight(1f)) {
                Text(if (isMl) "പണം അയയ്ക്കും മുമ്പ്" else "Before You Pay", fontSize = 12.sp)
            }
            OutlinedButton(onClick = onOpenPrivacyCheck, modifier = Modifier.weight(1f)) {
                Text(if (isMl) "പ്രൈവസി ചെക്ക്" else "Privacy Check", fontSize = 12.sp)
            }
        }
        com.cybersaathi.app.features.safety.SafetyTools(isMl)
        OutlinedButton(onClick = onOpenVault, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "എൻക്രിപ്റ്റഡ് വോൾട്ട്" else "Open Encrypted Vault", fontSize = 13.sp)
        }

    }
}

@Composable
private fun SimpleModeHomeScreen(
    language: LanguageCode,
    onCheckMessage: () -> Unit,
    onCheckScreenshot: () -> Unit,
    onCheckQr: () -> Unit,
    onOpenEmergency: () -> Unit,
) {
    val context = LocalContext.current
    val isMl = language == LanguageCode.ML
    val voiceManager = remember { com.cybersaathi.app.features.voice.OfflineVoiceManager(context) }
    var voiceNotice by remember { mutableStateOf<String?>(null) }

    DisposableEffect(Unit) {
        onDispose {
            voiceManager.shutdown()
        }
    }

    Column(
        modifier = Modifier.verticalScroll(rememberScrollState()).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = if (isMl) "സാഥി സിമ്പിൾ മോഡ്" else "Saathi Simple Mode",
            fontWeight = FontWeight.ExtraBold,
            fontSize = 26.sp
        )
        Button(
            onClick = onOpenEmergency,
            colors = ButtonDefaults.buttonColors(containerColor = KingfisherOrange, contentColor = MidnightNavy),
            modifier = Modifier.fillMaxWidth().testTag("home_emergency_button")
        ) {
            Text(if (isMl) "സഹായം വേണം" else "I Need Help", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(vertical = 8.dp))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = {
                    val guidance = if (isMl) {
                        "ഒരിക്കലും ഒടിപി, പിൻ, പാസ്‌വേഡ് എന്നിവ ആരുമായും പങ്കിടരുത്."
                    } else {
                        "Never share your OTP, PIN, or password with anyone. Tap Check a Message to verify."
                    }
                    val status = voiceManager.speakProtectiveGuidance(
                        guidanceText = guidance,
                        language = language,
                        privateMode = true
                    )
                    voiceNotice = if (isMl) status.statusMessageMl else status.statusMessageEn
                },
                modifier = Modifier.weight(2f)
            ) {
                Text(if (isMl) "സുരക്ഷാ നിർദ്ദേശം കേൾക്കുക" else "Read Safety Tip Aloud", fontSize = 14.sp)
            }
            OutlinedButton(
                onClick = { voiceManager.stop() },
                modifier = Modifier.weight(1f)
            ) {
                Text(if (isMl) "നിർത്തുക" else "Stop", fontSize = 14.sp)
            }
        }
        voiceNotice?.let { notice ->
            Text(text = notice, color = AquaMint, fontSize = 12.sp)
        }

        Button(
            onClick = onCheckMessage,
            colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (isMl) "1. സന്ദേശം പരിശോധിക്കുക" else "1. Check a Message", fontSize = 18.sp, modifier = Modifier.padding(vertical = 8.dp))
        }
        Button(
            onClick = onCheckScreenshot,
            colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (isMl) "2. സ്ക്രീൻഷോട്ട് പരിശോധിക്കുക" else "2. Check a Screenshot", fontSize = 18.sp, modifier = Modifier.padding(vertical = 8.dp))
        }
        Button(
            onClick = onCheckQr,
            colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (isMl) "3. QR കോഡ് പരിശോധിക്കുക" else "3. Check a QR Code", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(vertical = 8.dp))
        }

        com.cybersaathi.app.features.safety.SafetyTools(isMl)
    }
}
