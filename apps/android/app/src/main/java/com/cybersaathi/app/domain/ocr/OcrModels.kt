package com.cybersaathi.app.domain.ocr

enum class OcrLanguage(val code: String, val labelEn: String, val labelMl: String) {
    ENGLISH("en", "English / Manglish", "ഇംഗ്ലീഷ് / മംഗ്ലീഷ്"),
    MALAYALAM("ml", "Malayalam (Manual / Assisted)", "മലയാളം"),
    MIXED("mixed", "Mixed English + Malayalam", "മിക്സഡ് (EN + ML)")
}

data class OcrBoundingBox(
    val left: Float,
    val top: Float,
    val right: Float,
    val bottom: Float
)

data class OcrWord(
    val text: String,
    val box: OcrBoundingBox,
    val confidence: Float? = null
)

data class OcrResult(
    val fullText: String,
    val words: List<OcrWord>,
    val imageWidth: Int,
    val imageHeight: Int,
    val language: OcrLanguage,
    val averageConfidence: Float?,
    val limitationNote: String? = null
)

interface OcrEngine {
    suspend fun recognize(
        imageUriString: String,
        rotationDegrees: Int,
        enhanceContrast: Boolean,
        language: OcrLanguage
    ): Result<OcrResult>
}
