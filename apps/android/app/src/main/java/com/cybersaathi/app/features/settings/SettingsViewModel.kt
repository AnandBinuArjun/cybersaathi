package com.cybersaathi.app.features.settings

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cybersaathi.app.CyberSaathiApplication
import com.cybersaathi.app.data.preferences.ThemeMode
import com.cybersaathi.app.data.preferences.UserPreferences
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class SettingsViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as CyberSaathiApplication).preferencesRepository

    val preferences: StateFlow<UserPreferences> = repository.preferencesFlow
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = UserPreferences()
        )

    fun setLanguage(code: String) {
        viewModelScope.launch { repository.setLanguageCode(code) }
    }

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch { repository.setThemeMode(mode) }
    }

    fun setPrivateMode(enabled: Boolean) {
        viewModelScope.launch { repository.setPrivateMode(enabled) }
    }

    fun setAutoLockSeconds(seconds: Int) {
        viewModelScope.launch { repository.setAutoLockSeconds(seconds) }
    }

    fun setLargeTextEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setLargeTextEnabled(enabled) }
    }

    fun setReducedMotionEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setReducedMotionEnabled(enabled) }
    }

    fun setNotificationsEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setNotificationsEnabled(enabled) }
    }

    fun setSimpleModeEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setSimpleModeEnabled(enabled) }
    }
}
