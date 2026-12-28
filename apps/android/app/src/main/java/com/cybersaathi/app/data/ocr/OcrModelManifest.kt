package com.cybersaathi.app.data.ocr

data class PinnedOcrModelSpec(
    val languageCode: String,
    val displayName: String,
    val version: String,
    val license: String,
    val url: String,
    val expectedBytes: Long,
    val expectedSha256: String
)

/**
 * Pinned, verified offline OCR model manifest (no unverified or mutable floating URLs).
 */
object OcrModelManifest {
    val MALAYALAM_4_1_0 = PinnedOcrModelSpec(
        languageCode = "mal",
        displayName = "Malayalam (tesseract-ocr/tessdata_fast)",
        version = "4.1.0",
        license = "Apache-2.0",
        url = "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/mal.traineddata",
        expectedBytes = 5_275_996L,
        expectedSha256 = "bd05cbf1b197e7810d2903419aedb06f9ef77bfedf50b358673c1d18d707cdb4"
    )
}
