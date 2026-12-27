package com.cybersaathi.app.features.onboarding

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cybersaathi.app.CyberSaathiApplication
import com.cybersaathi.app.data.preferences.UserPreferences
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class OnboardingUiState(
    val isReady: Boolean = false,
    val onboardingCompleted: Boolean = false,
    val selectedLanguage: String = "en",
    val privateMode: Boolean = true
)

class OnboardingViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as CyberSaathiApplication).preferencesRepository

    val uiState: StateFlow<OnboardingUiState> = repository.preferencesFlow
        .map { prefs: UserPreferences ->
            OnboardingUiState(
                isReady = true,
                onboardingCompleted = prefs.onboardingCompleted,
                selectedLanguage = prefs.languageCode,
                privateMode = prefs.privateMode
            )
        }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = OnboardingUiState(isReady = false)
        )

    fun completeOnboarding(languageCode: String, privateMode: Boolean = true) {
        viewModelScope.launch {
            repository.completeOnboarding(languageCode, privateMode)
        }
    }
}
