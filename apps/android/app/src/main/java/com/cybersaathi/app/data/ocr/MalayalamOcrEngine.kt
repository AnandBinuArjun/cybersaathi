package com.cybersaathi.app.data.ocr

import android.content.Context
import android.net.Uri
import com.cybersaathi.app.domain.ocr.OcrBoundingBox
import com.cybersaathi.app.domain.ocr.OcrEngine
import com.cybersaathi.app.domain.ocr.OcrLanguage
import com.cybersaathi.app.domain.ocr.OcrResult
import com.cybersaathi.app.domain.ocr.OcrWord
import com.googlecode.tesseract.android.TessBaseAPI
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Genuine on-device Malayalam OCR powered by Tesseract4Android (tessdata_fast/mal.traineddata).
 * Never falls back to cloud OCR and never claims Malayalam support when the model is absent.
 */
class MalayalamOcrEngine(private val context: Context) : OcrEngine {
    private val modelManager = OcrModelManager(context)

    override suspend fun recognize(
        imageUriString: String,
        rotationDegrees: Int,
        enhanceContrast: Boolean,
        language: OcrLanguage
    ): Result<OcrResult> = withContext(Dispatchers.IO) {
        if (!modelManager.getMalayalamModelStatus().isInstalled) {
            return@withContext Result.failure(
                IllegalStateException("Malayalam OCR model is not installed yet. Install the ~4.2 MB offline model or edit text manually.")
            )
        }

        val uri = runCatching { Uri.parse(imageUriString) }.getOrNull()
            ?: return@withContext Result.failure(IllegalArgumentException("Invalid image URI."))

        val meta = ImageValidator.validate(context, uri)
            .getOrElse { return@withContext Result.failure(it) }

        val bitmap = ImagePreprocessor.decodeAndPrepare(
            context = context,
            uri = uri,
            sampleSize = meta.sampleSize,
            userRotationDegrees = rotationDegrees,
            enhanceContrast = enhanceContrast
        ) ?: return@withContext Result.failure(IllegalStateException("Could not decode screenshot."))

        val tess = TessBaseAPI()
        try {
            val dataPath = context.filesDir.absolutePath
            val initialized = tess.init(dataPath, "mal")
            if (!initialized) {
                return@withContext Result.failure(
                    IllegalStateException("Could not initialise Malayalam Tesseract engine.")
                )
            }
            tess.setImage(bitmap)
            val text = tess.utF8Text?.trim().orEmpty()
            val meanConf = tess.meanConfidence() / 100f

            val words = mutableListOf<OcrWord>()
            val iter = tess.resultIterator
            if (iter != null) {
                iter.begin()
                do {
                    val wordText = iter.getUTF8Text(TessBaseAPI.PageIteratorLevel.RIL_WORD)?.trim()
                    val box = iter.getBoundingRect(TessBaseAPI.PageIteratorLevel.RIL_WORD)
                    val conf = iter.confidence(TessBaseAPI.PageIteratorLevel.RIL_WORD) / 100f
                    if (!wordText.isNullOrBlank() && box != null) {
                        words.add(
                            OcrWord(
                                text = wordText,
                                box = OcrBoundingBox(
                                    left = box.left.toFloat(),
                                    top = box.top.toFloat(),
                                    right = box.right.toFloat(),
                                    bottom = box.bottom.toFloat()
                                ),
                                confidence = conf
                            )
                        )
                    }
                } while (iter.next(TessBaseAPI.PageIteratorLevel.RIL_WORD))
                iter.delete()
            }

            Result.success(
                OcrResult(
                    fullText = text,
                    words = words,
                    imageWidth = bitmap.width,
                    imageHeight = bitmap.height,
                    language = language,
                    averageConfidence = meanConf.coerceIn(0f, 1f),
                    limitationNote = "Recognised offline using Tesseract Malayalam model."
                )
            )
        } finally {
            runCatching { tess.recycle() }
            if (!bitmap.isRecycled) bitmap.recycle()
        }
    }
}
