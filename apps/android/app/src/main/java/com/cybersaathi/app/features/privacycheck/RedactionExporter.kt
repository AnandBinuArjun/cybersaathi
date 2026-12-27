package com.cybersaathi.app.features.privacycheck

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.net.Uri
import androidx.core.content.FileProvider
import com.cybersaathi.app.data.ocr.ImagePreprocessor
import com.cybersaathi.app.data.ocr.ImageValidator
import java.io.File
import java.io.FileOutputStream

data class ExportedRedactionResult(
    val contentUri: Uri,
    val previewBitmap: Bitmap
)

/**
 * Renders permanent opaque black redactions onto a fresh flattened PNG with no EXIF or original layers.
 */
object RedactionExporter {

    fun renderAndExport(
        context: Context,
        sourceUri: Uri,
        rotationDegrees: Int,
        regions: List<SuggestedRedactionRegion>,
        ocrImageWidth: Int,
        ocrImageHeight: Int
    ): Result<ExportedRedactionResult> {
        val selected = regions.filter { it.selected }
        if (selected.isEmpty()) {
            return Result.failure(IllegalStateException("At least one redaction region must be selected before exporting."))
        }
        val meta = ImageValidator.validate(context, sourceUri).getOrElse { return Result.failure(it) }
        val base = ImagePreprocessor.decodeAndPrepare(
            context = context,
            uri = sourceUri,
            sampleSize = meta.sampleSize,
            userRotationDegrees = rotationDegrees,
            enhanceContrast = false
        ) ?: return Result.failure(IllegalStateException("Could not decode image for redaction."))

        val outBitmap = Bitmap.createBitmap(base.width, base.height, Bitmap.Config.ARGB_8888)
        try {
            val canvas = Canvas(outBitmap)
            canvas.drawBitmap(base, 0f, 0f, null)

            val scaleX = if (ocrImageWidth > 0) base.width.toFloat() / ocrImageWidth.toFloat() else 1f
            val scaleY = if (ocrImageHeight > 0) base.height.toFloat() / ocrImageHeight.toFloat() else 1f

            val paint = Paint().apply {
                color = Color.BLACK
                style = Paint.Style.FILL
                isAntiAlias = false
            }

            selected.forEach { region ->
                val pad = 6f
                canvas.drawRect(
                    (region.box.left * scaleX - pad).coerceAtLeast(0f),
                    (region.box.top * scaleY - pad).coerceAtLeast(0f),
                    (region.box.right * scaleX + pad).coerceAtMost(base.width.toFloat()),
                    (region.box.bottom * scaleY + pad).coerceAtMost(base.height.toFloat()),
                    paint
                )
            }

            val dir = File(context.cacheDir, "sanitised").apply { mkdirs() }
            dir.listFiles()?.forEach { old -> old.delete() }
            val outFile = File(dir, "cybersaathi_sanitised_${System.currentTimeMillis()}.png")
            FileOutputStream(outFile).use { fos ->
                outBitmap.compress(Bitmap.CompressFormat.PNG, 100, fos)
            }

            val contentUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                outFile
            )
            // Return an independent preview copy so outBitmap is safely managed
            val previewCopy = outBitmap.copy(Bitmap.Config.ARGB_8888, false)
            return Result.success(ExportedRedactionResult(contentUri, previewCopy))
        } finally {
            if (!base.isRecycled) base.recycle()
            if (!outBitmap.isRecycled) outBitmap.recycle()
        }
    }

    fun shareSanitisedImage(context: Context, contentUri: Uri) {
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, contentUri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(shareIntent, "Share Sanitised Screenshot"))
    }
}
