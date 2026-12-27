package com.cybersaathi.app.data.ocr

import android.content.Context
import android.net.Uri
import com.cybersaathi.app.domain.ocr.OcrBoundingBox
import com.cybersaathi.app.domain.ocr.OcrEngine
import com.cybersaathi.app.domain.ocr.OcrLanguage
import com.cybersaathi.app.domain.ocr.OcrResult
import com.cybersaathi.app.domain.ocr.OcrWord
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlin.coroutines.resume

/**
 * On-device OCR repository backed by ML Kit Latin TextRecognizer.
 * Runs off the main thread, validates image bounds, and recycles bitmaps.
 */
class AndroidOcrRepository(private val context: Context) : OcrEngine {

    private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)

    override suspend fun recognize(
        imageUriString: String,
        rotationDegrees: Int,
        enhanceContrast: Boolean,
        language: OcrLanguage
    ): Result<OcrResult> = withContext(Dispatchers.IO) {
        val uri = runCatching { Uri.parse(imageUriString) }.getOrNull()
            ?: return@withContext Result.failure(IllegalArgumentException("Invalid image URI."))

        val metaResult = ImageValidator.validate(context, uri)
        val meta = metaResult.getOrElse { return@withContext Result.failure(it) }

        val bitmap = ImagePreprocessor.decodeAndPrepare(
            context = context,
            uri = uri,
            sampleSize = meta.sampleSize,
            userRotationDegrees = rotationDegrees,
            enhanceContrast = enhanceContrast
        ) ?: return@withContext Result.failure(IllegalStateException("Could not decode screenshot."))

        try {
            val width = bitmap.width
            val height = bitmap.height
            val inputImage = InputImage.fromBitmap(bitmap, 0)

            val visionText = suspendCancellableCoroutine { cont ->
                recognizer.process(inputImage)
                    .addOnSuccessListener { result ->
                        if (cont.isActive) cont.resume(Result.success(result))
                    }
                    .addOnFailureListener { err ->
                        if (cont.isActive) cont.resume(Result.failure(err))
                    }
            }.getOrElse { return@withContext Result.failure(it) }

            val words = mutableListOf<OcrWord>()
            val confidences = mutableListOf<Float>()
            for (block in visionText.textBlocks) {
                for (line in block.lines) {
                    for (el in line.elements) {
                        val box = el.boundingBox ?: continue
                        val conf = el.confidence
                        if (conf > 0f) confidences.add(conf)
                        words.add(
                            OcrWord(
                                text = el.text,
                                box = OcrBoundingBox(
                                    left = box.left.toFloat(),
                                    top = box.top.toFloat(),
                                    right = box.right.toFloat(),
                                    bottom = box.bottom.toFloat()
                                ),
                                confidence = if (conf > 0f) conf else null
                            )
                        )
                    }
                }
            }

            val avgConf = if (confidences.isNotEmpty()) confidences.average().toFloat() else null
            Result.success(
                OcrResult(
                    fullText = visionText.text.trim(),
                    words = words,
                    imageWidth = width,
                    imageHeight = height,
                    language = language,
                    averageConfidence = avgConf,
                    limitationNote = LocalLanguageManager.statusMessage(language, isMlUi = false)
                )
            )
        } finally {
            if (!bitmap.isRecycled) {
                bitmap.recycle()
            }
        }
    }
}
