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
                val mergedWords = reconcileWords(mal.words, lat.words)
                val groupedText = mergedWords
                    .groupBy { (it.box.top / 28f).toInt() }
                    .toSortedMap()
                    .values
                    .joinToString("\n") { lineWords ->
                        lineWords.sortedBy { it.box.left }.joinToString(" ") { it.text }
                    }
                Result.success(
                    lat.copy(
                        fullText = groupedText.ifBlank { lat.fullText },
                        words = mergedWords,
                        limitationNote = "Combined offline Malayalam (Tesseract) + English (ML Kit) with line-grouped deduplication."
                    )
                )
            }
            malRes.isSuccess -> malRes
            else -> latinRes
        }
    }

    private fun reconcileWords(
        malWords: List<com.cybersaathi.app.domain.ocr.OcrWord>,
        latWords: List<com.cybersaathi.app.domain.ocr.OcrWord>
    ): List<com.cybersaathi.app.domain.ocr.OcrWord> {
        val result = malWords.toMutableList()
        for (lw in latWords) {
            val overlaps = result.any { mw ->
                val ix1 = maxOf(mw.box.left, lw.box.left)
                val iy1 = maxOf(mw.box.top, lw.box.top)
                val ix2 = minOf(mw.box.right, lw.box.right)
                val iy2 = minOf(mw.box.bottom, lw.box.bottom)
                if (ix2 <= ix1 || iy2 <= iy1) false
                else {
                    val inter = (ix2 - ix1) * (iy2 - iy1)
                    val areaA = (mw.box.right - mw.box.left) * (mw.box.bottom - mw.box.top)
                    val areaB = (lw.box.right - lw.box.left) * (lw.box.bottom - lw.box.top)
                    val union = areaA + areaB - inter
                    union > 0f && (inter / union) > 0.45f && mw.text.equals(lw.text, ignoreCase = true)
                }
            }
            if (!overlaps) result.add(lw)
        }
        return result
    }
}

object OcrEngineFactory {
    fun forLanguage(context: Context, language: OcrLanguage): OcrEngine = when (language) {
        OcrLanguage.ENGLISH -> AndroidOcrRepository(context)
        OcrLanguage.MALAYALAM -> MalayalamOcrEngine(context)
        OcrLanguage.MIXED -> MixedLanguageOcrEngine(context)
    }
}
