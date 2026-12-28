package com.cybersaathi.app.features.voice

import android.content.Context
import android.speech.tts.TextToSpeech
import com.cybersaathi.app.domain.models.LanguageCode
import java.util.Locale

data class OfflineVoiceAvailability(
    val engineReady: Boolean,
    val languageSupported: Boolean,
    val offlineVoiceAvailable: Boolean,
    val statusMessageEn: String,
    val statusMessageMl: String
)

/**
 * Verifies local offline TextToSpeech availability before speaking protective guidance.
 * Never invokes network-dependent voices in Private Mode and never reads raw private scam messages by default.
 */
class OfflineVoiceManager(context: Context) {
    private var tts: TextToSpeech? = null
    val initialization = kotlinx.coroutines.flow.MutableStateFlow<Boolean?>(null)
    private fun offline(engine: TextToSpeech, locale: Locale) =
        engine.voices.orEmpty().filter {
            it.locale.language == locale.language && !it.isNetworkConnectionRequired &&
                TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features.orEmpty()
        }.maxByOrNull { if (it.locale == locale) 1 else 0 }

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            initialization.value = (status == TextToSpeech.SUCCESS)
        }
    }

    fun checkAvailability(language: LanguageCode): OfflineVoiceAvailability {
        val engine = tts
        if (initialization.value != true || engine == null) {
            return OfflineVoiceAvailability(
                engineReady = false,
                languageSupported = false,
                offlineVoiceAvailable = false,
                statusMessageEn = "Device speech engine is not ready yet.",
                statusMessageMl = "ഉപകരണത്തിലെ വോയ്സ് എഞ്ചിൻ തയ്യാറായിട്ടില്ല."
            )
        }
        val locale = if (language == LanguageCode.ML) Locale("ml", "IN") else Locale.ENGLISH
        val langResult = engine.isLanguageAvailable(locale)
        val supported = langResult >= TextToSpeech.LANG_AVAILABLE
        val offlineVoice = supported && offline(engine, locale) != null

        return OfflineVoiceAvailability(
            engineReady = true,
            languageSupported = supported,
            offlineVoiceAvailable = offlineVoice,
            statusMessageEn = when {
                !supported -> "Offline ${language.label} voice is not installed on this device. Install it in Android Text-to-Speech settings."
                !offlineVoice -> "Only a network-dependent ${language.label} voice was found. Private Mode will not send text to cloud speech."
                else -> "Offline ${language.label} voice ready."
            },
            statusMessageMl = when {
                !supported -> "${language.label} ഓഫ്‌ലൈൻ വോയ്സ് ഫോണിൽ ഇൻസ്റ്റാൾ ചെയ്തിട്ടില്ല. Android Text-to-Speech ക്രമീകരണത്തിൽ ഇൻസ്റ്റാൾ ചെയ്യുക."
                !offlineVoice -> "ഇന്റർനെറ്റ് ആവശ്യമുള്ള വോയ്സ് മാത്രമാണ് ഉള്ളത്. പ്രൈവറ്റ് മോഡിൽ ഇത് ഉപയോഗിക്കില്ല."
                else -> "ഓഫ്‌ലൈൻ ${language.label} വോയ്സ് തയ്യാറാണ്."
            }
        )
    }

    fun speakProtectiveGuidance(
        guidanceText: String,
        language: LanguageCode,
        privateMode: Boolean,
        speechRate: Float = 1.0f
    ): OfflineVoiceAvailability {
        val availability = checkAvailability(language)
        if (!availability.engineReady || !availability.languageSupported) return availability
        if (privateMode && !availability.offlineVoiceAvailable) return availability

        val engine = tts ?: return availability
        val locale = if (language == LanguageCode.ML) Locale("ml", "IN") else Locale.ENGLISH
        if (privateMode) {
            val selected = offline(engine, locale)
            if (selected == null || engine.setVoice(selected) != TextToSpeech.SUCCESS ||
                engine.voice?.name != selected.name || engine.voice?.isNetworkConnectionRequired != false
            ) {
                return availability.copy(
                    offlineVoiceAvailable = false,
                    statusMessageEn = "Offline voice unavailable.",
                    statusMessageMl = "ഓഫ്‌ലൈൻ ശബ്ദം ലഭ്യമല്ല."
                )
            }
        } else {
            engine.language = locale
        }
        engine.setSpeechRate(speechRate.coerceIn(0.7f, 1.4f))
        engine.speak(guidanceText, TextToSpeech.QUEUE_FLUSH, null, "cybersaathi_guidance")
        return availability
    }

    fun stop() {
        runCatching { tts?.stop() }
    }

    fun shutdown() {
        runCatching {
            tts?.stop()
            tts?.shutdown()
        }
        tts = null
        initialization.value = null
    }
}
