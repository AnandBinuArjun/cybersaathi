package com.cybersaathi.app.data.preferences

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.userPrefsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "cybersaathi_user_prefs"
)

enum class ThemeMode {
    SYSTEM,
    DARK,
    LIGHT
}

data class UserPreferences(
    val onboardingCompleted: Boolean = false,
    val languageCode: String = "en",
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val privateMode: Boolean = true,
    val autoLockSeconds: Int = 300,
    val largeTextEnabled: Boolean = false,
    val reducedMotionEnabled: Boolean = false,
    val notificationsEnabled: Boolean = false,
    val simpleModeEnabled: Boolean = false
)

/**
 * Persists non-sensitive user preferences in Jetpack DataStore.
 * Private scan content and encryption keys are NEVER stored here.
 */
class UserPreferencesRepository(private val context: Context) {

    private object Keys {
        val ONBOARDING_COMPLETED = booleanPreferencesKey("onboarding_completed")
        val LANGUAGE_CODE = stringPreferencesKey("language_code")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val PRIVATE_MODE = booleanPreferencesKey("private_mode")
        val AUTO_LOCK_SECONDS = intPreferencesKey("auto_lock_seconds")
        val LARGE_TEXT_ENABLED = booleanPreferencesKey("large_text_enabled")
        val REDUCED_MOTION_ENABLED = booleanPreferencesKey("reduced_motion_enabled")
        val NOTIFICATIONS_ENABLED = booleanPreferencesKey("notifications_enabled")
        val SIMPLE_MODE_ENABLED = booleanPreferencesKey("simple_mode_enabled")
    }

    val preferencesFlow: Flow<UserPreferences> = context.userPrefsDataStore.data.map { prefs ->
        val themeStr = prefs[Keys.THEME_MODE] ?: ThemeMode.SYSTEM.name
        val theme = runCatching { ThemeMode.valueOf(themeStr) }.getOrDefault(ThemeMode.SYSTEM)
        UserPreferences(
            onboardingCompleted = prefs[Keys.ONBOARDING_COMPLETED] ?: false,
            languageCode = prefs[Keys.LANGUAGE_CODE] ?: "en",
            themeMode = theme,
            privateMode = prefs[Keys.PRIVATE_MODE] ?: true,
            autoLockSeconds = prefs[Keys.AUTO_LOCK_SECONDS] ?: 300,
            largeTextEnabled = prefs[Keys.LARGE_TEXT_ENABLED] ?: false,
            reducedMotionEnabled = prefs[Keys.REDUCED_MOTION_ENABLED] ?: false,
            notificationsEnabled = prefs[Keys.NOTIFICATIONS_ENABLED] ?: false,
            simpleModeEnabled = prefs[Keys.SIMPLE_MODE_ENABLED] ?: false
        )
    }

    suspend fun completeOnboarding(languageCode: String, privateMode: Boolean = true) {
        context.userPrefsDataStore.edit { prefs ->
            prefs[Keys.ONBOARDING_COMPLETED] = true
            prefs[Keys.LANGUAGE_CODE] = languageCode
            prefs[Keys.PRIVATE_MODE] = privateMode
        }
    }

    suspend fun setLanguageCode(languageCode: String) {
        context.userPrefsDataStore.edit { it[Keys.LANGUAGE_CODE] = languageCode }
    }

    suspend fun setThemeMode(themeMode: ThemeMode) {
        context.userPrefsDataStore.edit { it[Keys.THEME_MODE] = themeMode.name }
    }

    suspend fun setPrivateMode(enabled: Boolean) {
        context.userPrefsDataStore.edit { it[Keys.PRIVATE_MODE] = enabled }
    }

    suspend fun setAutoLockSeconds(seconds: Int) {
        context.userPrefsDataStore.edit { it[Keys.AUTO_LOCK_SECONDS] = seconds }
    }

    suspend fun setLargeTextEnabled(enabled: Boolean) {
        context.userPrefsDataStore.edit { it[Keys.LARGE_TEXT_ENABLED] = enabled }
    }

    suspend fun setReducedMotionEnabled(enabled: Boolean) {
        context.userPrefsDataStore.edit { it[Keys.REDUCED_MOTION_ENABLED] = enabled }
    }

    suspend fun setNotificationsEnabled(enabled: Boolean) {
        context.userPrefsDataStore.edit { it[Keys.NOTIFICATIONS_ENABLED] = enabled }
    }

    suspend fun setSimpleModeEnabled(enabled: Boolean) {
        context.userPrefsDataStore.edit { it[Keys.SIMPLE_MODE_ENABLED] = enabled }
    }
}
