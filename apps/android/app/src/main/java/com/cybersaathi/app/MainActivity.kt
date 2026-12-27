package com.cybersaathi.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.cybersaathi.app.core.designsystem.CyberSaathiTheme
import com.cybersaathi.app.data.preferences.ThemeMode
import com.cybersaathi.app.features.home.CyberSaathiAppRoot
import com.cybersaathi.app.features.onboarding.OnboardingViewModel
import com.cybersaathi.app.features.settings.SettingsViewModel

class MainActivity : ComponentActivity() {
    private var sharedTextState by mutableStateOf<String?>(null)
    private var sharedImageUriState by mutableStateOf<Uri?>(null)
    private val onboardingViewModel: OnboardingViewModel by viewModels()
    private val settingsViewModel: SettingsViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleIncomingIntent(intent)
        setContent {
            val prefs by settingsViewModel.preferences.collectAsState()
            val onboardingState by onboardingViewModel.uiState.collectAsState()
            val darkTheme = when (prefs.themeMode) {
                ThemeMode.DARK -> true
                ThemeMode.LIGHT -> false
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
            }
            CyberSaathiTheme(darkTheme = darkTheme) {
                CyberSaathiAppRoot(
                    sharedText = sharedTextState,
                    sharedImageUri = sharedImageUriState,
                    onClearShared = {
                        sharedTextState = null
                        sharedImageUriState = null
                    },
                    onboardingCompleted = onboardingState.onboardingCompleted,
                    languageCode = prefs.languageCode,
                    privateMode = prefs.privateMode,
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
                    }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun handleIncomingIntent(intent: Intent?) {
        if (intent?.action != Intent.ACTION_SEND) return
        val type = intent.type ?: return
        if (type == "text/plain") {
            val text = intent.getStringExtra(Intent.EXTRA_TEXT)?.take(10_000)
            if (!text.isNullOrBlank()) {
                sharedTextState = text
                sharedImageUriState = null
                intent.action = null
            }
        } else if (type.startsWith("image/")) {
            @Suppress("DEPRECATION")
            val uri = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            if (uri != null) {
                sharedImageUriState = uri
                intent.action = null
            }
        }
    }
}
