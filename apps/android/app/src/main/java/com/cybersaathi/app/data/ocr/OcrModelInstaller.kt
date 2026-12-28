package com.cybersaathi.app.data.ocr

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

sealed class OcrDownloadState {
    data object Idle : OcrDownloadState()
    data class Downloading(val progressPercent: Int, val downloadedBytes: Long, val totalBytes: Long) : OcrDownloadState()
    data object Verifying : OcrDownloadState()
    data class Completed(val sha256: String) : OcrDownloadState()
    data class Failed(val reason: String, val state: OcrModelInstallationState = OcrModelInstallationState.FAILED) : OcrDownloadState()
}

/**
 * Downloads, checksum-verifies, and engine-validates the pinned Malayalam tessdata_fast 4.1.0 model
 * in an isolated staging directory before activating it. Preserves any existing model on failure.
 */
class OcrModelInstaller(private val context: Context) {
    private val activeDir = File(context.filesDir, "tessdata").apply { mkdirs() }
    private val stagingRoot = File(context.cacheDir, "ocr_staging").apply { mkdirs() }
    private val stagingTessDir = File(stagingRoot, "tessdata").apply { mkdirs() }

    private val targetFile = File(activeDir, "mal.traineddata")
    private val stagingFile = File(stagingTessDir, "mal.traineddata")
    private val partFile = File(stagingTessDir, "mal.traineddata.part")

    fun downloadMalayalamModel(): Flow<OcrDownloadState> = flow {
        val spec = OcrModelManifest.MALAYALAM_4_1_0
        emit(OcrDownloadState.Downloading(0, 0L, spec.expectedBytes))
        var conn: HttpURLConnection? = null
        try {
            val url = URL(spec.url)
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 15_000
                readTimeout = 30_000
                instanceFollowRedirects = true
            }
            val code = conn.responseCode
            if (code !in 200..299) {
                emit(OcrDownloadState.Failed("HTTP $code while downloading Malayalam OCR model."))
                return@flow
            }
            val total = if (conn.contentLengthLong > 0) conn.contentLengthLong else spec.expectedBytes
            var downloaded = 0L
            conn.inputStream.use { input ->
                FileOutputStream(partFile).use { output ->
                    val buf = ByteArray(16_384)
                    while (true) {
                        val read = input.read(buf)
                        if (read <= 0) break
                        downloaded += read
                        if (downloaded > spec.expectedBytes + 65_536L) {
                            throw IllegalStateException("Download exceeded expected model size limit.")
                        }
                        output.write(buf, 0, read)
                        val pct = ((downloaded * 100L) / total).toInt().coerceIn(0, 99)
                        emit(OcrDownloadState.Downloading(pct, downloaded, total))
                    }
                }
            }

            emit(OcrDownloadState.Verifying)
            val hash = OcrModelVerifier.verifyChecksumAndSize(partFile, spec).getOrElse { err ->
                partFile.delete()
                emit(OcrDownloadState.Failed(err.message ?: "Checksum verification failed.", OcrModelInstallationState.CORRUPTED))
                return@flow
            }

            if (stagingFile.exists()) stagingFile.delete()
            if (!partFile.renameTo(stagingFile)) {
                partFile.copyTo(stagingFile, overwrite = true)
                partFile.delete()
            }

            OcrModelVerifier.verifyEngineCanLoad(stagingRoot, spec.languageCode).getOrElse { err ->
                stagingFile.delete()
                emit(OcrDownloadState.Failed(err.message ?: "Engine validation failed.", OcrModelInstallationState.CORRUPTED))
                return@flow
            }

            // Atomically activate verified model without deleting active model before verification
            stagingFile.copyTo(targetFile, overwrite = true)
            stagingFile.delete()
            emit(OcrDownloadState.Completed(hash))
        } catch (e: Exception) {
            partFile.delete()
            stagingFile.delete()
            emit(OcrDownloadState.Failed(e.message ?: "Failed to download Malayalam OCR model."))
        } finally {
            conn?.disconnect()
        }
    }.flowOn(Dispatchers.IO)
}
