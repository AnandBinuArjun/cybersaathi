package com.cybersaathi.app.data.ocr

import android.content.Context
import android.graphics.BitmapFactory
import android.net.Uri

data class ValidatedImageMeta(
    val width: Int,
    val height: Int,
    val mimeType: String,
    val sampleSize: Int
)

/**
 * Validates incoming image URIs before decoding into memory to prevent OOM or malformed input crashes.
 */
object ImageValidator {
    private val allowedMimeTypes = setOf("image/png", "image/jpeg", "image/jpg", "image/webp")
    const val MAX_DIMENSION_PX = 2048
    const val MAX_PIXELS = 16_000_000L

    fun validate(context: Context, uri: Uri): Result<ValidatedImageMeta> {
        val resolver = context.contentResolver
        if (uri.scheme != "content" || uri.authority.isNullOrBlank()) {
            return Result.failure(IllegalArgumentException("Invalid image URI"))
        }
        val mime = runCatching {
            resolver.openAssetFileDescriptor(uri, "r")?.use {
                require(it.length <= 20L * 1024 * 1024)
            }
            resolver.getType(uri)?.lowercase().orEmpty()
        }.getOrElse { return Result.failure(IllegalArgumentException("Image unavailable or too large")) }
        if (mime.isNotBlank() && mime !in allowedMimeTypes) {
            return Result.failure(IllegalArgumentException("Unsupported image format: $mime"))
        }

        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        val opened = runCatching {
            resolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, bounds)
            }
        }
        if (opened.isFailure) {
            return Result.failure(IllegalStateException("Unable to read image from URI."))
        }

        val w = bounds.outWidth
        val h = bounds.outHeight
        if (bounds.outMimeType !in allowedMimeTypes || w !in 1..32768 || h !in 1..32768) {
            return Result.failure(IllegalArgumentException("Invalid or corrupted image file."))
        }
        if (w.toLong() * h.toLong() > MAX_PIXELS) {
            // Compute safe sample size instead of failing large phone screenshots
            var sample = 1
            while ((w.toLong() / sample) * (h / sample) > MAX_PIXELS || (w / sample) > MAX_DIMENSION_PX || (h / sample) > MAX_DIMENSION_PX) {
                sample *= 2
            }
            return Result.success(ValidatedImageMeta(w, h, bounds.outMimeType.orEmpty(), sample))
        }

        var sample = 1
        while (w / sample > MAX_DIMENSION_PX || h / sample > MAX_DIMENSION_PX) {
            sample *= 2
        }
        return Result.success(ValidatedImageMeta(w, h, bounds.outMimeType.orEmpty(), sample))
    }
}
