package com.cybersaathi.app

import android.app.Application
import com.cybersaathi.app.data.preferences.UserPreferencesRepository

class CyberSaathiApplication : Application() {
    val preferencesRepository: UserPreferencesRepository by lazy {
        UserPreferencesRepository(applicationContext)
    }
}
