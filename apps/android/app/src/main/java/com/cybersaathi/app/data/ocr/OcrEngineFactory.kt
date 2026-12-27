package com.cybersaathi.app.data.ocr

import android.content.Context
import com.cybersaathi.app.domain.ocr.OcrEngine
import com.cybersaathi.app.domain.ocr.OcrLanguage
import com.cybersaathi.app.domain.ocr.OcrResult

/**
 * Combines ML Kit Latin (English/Manglish) and Tesseract Malayalam offline OCR when the Malayalam model is installed.
 */
class MixedLanguageOcrEngine(context: Context) : OcrEngine {
    private val latinEngine = AndroidOcrRepository(context)
    private val malayalamEngine = MalayalamOcrEngine(context)
    private val modelManager = OcrModelManager(context)

    override suspend fun recognize(
        imageUriString: String,
        rotationDegrees: Int,
        enhanceContrast: Boolean,
        language: OcrLanguage
    ): Result<OcrResult> {
        val latinRes = latinEngine.recognize(imageUriString, rotationDegrees, enhanceContrast, language)
        if (!modelManager.getMalayalamModelStatus().isInstalled) {
            return latinRes.map {
                it.copy(
                    limitationNote = "Recognised Latin script offline; install the Malayalam model for Malayalam script."
                )
            }
        }
        val malRes = malayalamEngine.recognize(imageUriString, rotationDegrees, enhanceContrast, language)
        return when {
            latinRes.isSuccess && malRes.isSuccess -> {
                val lat = latinRes.getOrThrow()
                val mal = malRes.getOrThrow()
                val combinedText = listOf(mal.fullText, lat.fullText)
                    .filter { it.isNotBlank() }
                    .distinct()
                    .joinToString("\n\n")
                Result.success(
                    lat.copy(
                        fullText = combinedText,
                        words = mal.words + lat.words,
                        limitationNote = "Combined offline Malayalam (Tesseract) + English (ML Kit) recognition."
                    )
                )
            }
            malRes.isSuccess -> malRes
            else -> latinRes
        }
    }
}

object OcrEngineFactory {
    fun forLanguage(context: Context, language: OcrLanguage): OcrEngine = when (language) {
        OcrLanguage.ENGLISH -> AndroidOcrRepository(context)
        OcrLanguage.MALAYALAM -> MalayalamOcrEngine(context)
        OcrLanguage.MIXED -> MixedLanguageOcrEngine(context)
    }
}
