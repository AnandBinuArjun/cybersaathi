package com.cybersaathi.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.fragment.app.FragmentActivity
import com.cybersaathi.app.core.designsystem.CyberSaathiTheme
import com.cybersaathi.app.data.preferences.ThemeMode
import com.cybersaathi.app.features.home.CyberSaathiAppRoot
import com.cybersaathi.app.features.onboarding.OnboardingViewModel
import com.cybersaathi.app.features.settings.SettingsViewModel
import kotlinx.coroutines.delay

class MainActivity : FragmentActivity() {
    private var sharedTextState by mutableStateOf<String?>(null)
    private var sharedImageUriState by mutableStateOf<Uri?>(null)
    private var shareEventIdState by mutableLongStateOf(0L)
    private var quickActionState by mutableStateOf<String?>(null)
    private var vaultUnlockedState by mutableStateOf(false)
    private var lastInteractionEpochMs by mutableLongStateOf(System.currentTimeMillis())
    private val onboardingViewModel: OnboardingViewModel by viewModels()
    private val settingsViewModel: SettingsViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleIncomingIntent(intent)
        setContent {
            val prefs by settingsViewModel.preferences.collectAsState()
            val onboardingState by onboardingViewModel.uiState.collectAsState()

            LaunchedEffect(vaultUnlockedState, lastInteractionEpochMs, prefs.autoLockSeconds) {
                if (vaultUnlockedState) {
                    window.setFlags(
                        WindowManager.LayoutParams.FLAG_SECURE,
                        WindowManager.LayoutParams.FLAG_SECURE
                    )
                    if (prefs.autoLockSeconds > 0) {
                        delay(prefs.autoLockSeconds * 1000L)
                        vaultUnlockedState = false
                    }
                } else {
                    window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                }
            }
            val darkTheme = when (prefs.themeMode) {
                ThemeMode.DARK -> true
                ThemeMode.LIGHT -> false
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
            }
            CyberSaathiTheme(darkTheme = darkTheme) {
                CyberSaathiAppRoot(
                    sharedText = sharedTextState,
                    sharedImageUri = sharedImageUriState,
                    shareEventId = shareEventIdState,
                    quickAction = quickActionState,
                    onClearQuickAction = { quickActionState = null },
                    onClearShared = {
                        sharedTextState = null
                        sharedImageUriState = null
                    },
                    onboardingCompleted = onboardingState.onboardingCompleted,
                    languageCode = prefs.languageCode,
                    privateMode = prefs.privateMode,
                    vaultUnlocked = vaultUnlockedState,
                    onVaultUnlockChanged = { vaultUnlockedState = it },
                    onCompleteOnboarding = { lang ->
                        onboardingViewModel.completeOnboarding(lang, prefs.privateMode)
                    },
                    onLanguageChange = { lang ->
                        settingsViewModel.setLanguage(lang)
                    },
                    onPrivateModeChange = { enabled ->
                        settingsViewModel.setPrivateMode(enabled)
                    },
                    preferences = prefs,
                    onThemeChange = { mode ->
                        settingsViewModel.setThemeMode(mode)
                    },
                    onAutoLockChange = { sec ->
                        settingsViewModel.setAutoLockSeconds(sec)
                    },
                    onSimpleModeChange = { enabled ->
                        settingsViewModel.setSimpleModeEnabled(enabled)
                    }
                )
            }
        }
    }

    override fun onUserInteraction() {
        super.onUserInteraction()
        lastInteractionEpochMs = System.currentTimeMillis()
    }

    override fun onStop() {
        super.onStop()
        // Lock vault when app is backgrounded to protect decrypted state
        vaultUnlockedState = false
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun handleIncomingIntent(intent: Intent?) {
        val quick = intent?.getStringExtra("quick_action")
        if (!quick.isNullOrBlank()) {
            quickActionState = quick
            intent.removeExtra("quick_action")
        }
        if (intent?.action != Intent.ACTION_SEND) return
        sharedTextState = null
        sharedImageUriState = null
        val type = intent.type ?: return
        if (type == "text/plain") {
            val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.takeIf { it.length <= 10_000 }
            if (!text.isNullOrBlank()) {
                sharedTextState = text
                sharedImageUriState = null
                shareEventIdState += 1L
                setIntent(Intent())
            }
        } else if (type.startsWith("image/")) {
            @Suppress("DEPRECATION")
            val uri = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            if (uri != null && uri.scheme == "content" && !uri.authority.isNullOrBlank()) {
                sharedImageUriState = uri
                sharedTextState = null
                shareEventIdState += 1L
                setIntent(Intent())
            }
        }
    }
}
