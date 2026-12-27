package com.cybersaathi.app.features.privacycheck

import com.cybersaathi.app.domain.ocr.OcrBoundingBox
import com.cybersaathi.app.domain.ocr.OcrResult

data class SuggestedRedactionRegion(
    val id: String,
    val label: String,
    val box: OcrBoundingBox,
    val selected: Boolean = true,
    val isManual: Boolean = false
)

/**
 * Maps OCR word bounding boxes matching sensitive patterns (OTP, phone, email, UPI, PAN, Aadhaar, card, auth link)
 * to image-space redaction regions.
 */
object SensitiveRegionMapper {
    private val phoneRegex = Regex("^(\\+?\\d[\\d\\-]{6,}\\d)$")
    private val emailRegex = Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}")
    private val upiRegex = Regex("^[a-zA-Z0-9.\\-_]{2,}@[a-zA-Z]{2,}$")
    private val panRegex = Regex("^[A-Z]{5}\\d{4}[A-Z]$")
    private val otpDigitsRegex = Regex("^\\d{4,8}$")
    private val cardGroupRegex = Regex("^\\d{4}$")
    private val urlRegex = Regex("^https?://.*", RegexOption.IGNORE_CASE)

    fun detectRegions(ocr: OcrResult): List<SuggestedRedactionRegion> {
        val regions = mutableListOf<SuggestedRedactionRegion>()
        val words = ocr.words
        words.forEachIndexed { idx, w ->
            val t = w.text.trim()
            val prev = words.getOrNull(idx - 1)?.text?.lowercase().orEmpty()
            val matchedLabel = when {
                emailRegex.containsMatchIn(t) -> "Email"
                upiRegex.matches(t) -> "UPI ID"
                panRegex.matches(t) -> "PAN"
                urlRegex.matches(t) -> "Auth Link"
                phoneRegex.matches(t) -> "Phone"
                otpDigitsRegex.matches(t) && (prev.contains("otp") || prev.contains("pin") || prev.contains("code")) -> "OTP/PIN"
                cardGroupRegex.matches(t) && (prev.contains("card") || prev.contains("aadhaar") || prev.matches(cardGroupRegex)) -> "Card/ID"
                else -> null
            }
            if (matchedLabel != null) {
                regions.add(
                    SuggestedRedactionRegion(
                        id = "auto_${idx}_${t.hashCode()}",
                        label = matchedLabel,
                        box = w.box,
                        selected = true,
                        isManual = false
                    )
                )
            }
        }
        return regions
    }
}
