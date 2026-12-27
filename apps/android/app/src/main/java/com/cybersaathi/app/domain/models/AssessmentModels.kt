package com.cybersaathi.app.domain.models

import kotlinx.serialization.Serializable

enum class RiskLevel {
    LOW_OBSERVED_RISK,
    CAUTION,
    SUSPICIOUS,
    HIGH,
    CRITICAL,
    INSUFFICIENT_INFO
}

enum class ConfidenceLevel { LOW, MODERATE, HIGH }

enum class LanguageCode(val code: String, val label: String) {
    EN("en", "English"),
    ML("ml", "മലയാളം")
}

enum class RegionCode(val code: String, val label: String) {
    IN("IN", "India"),
    GB("GB", "United Kingdom"),
    AE("AE", "United Arab Emirates")
}

@Serializable
data class Indicator(
    val type: String,
    val severity: String,
    val descriptionEn: String,
    val descriptionMl: String,
)

@Serializable
data class AssessmentResult(
    val id: String,
    val inputType: String,
    val language: String,
    val detectedLanguage: String,
    val region: String,
    val riskLevel: RiskLevel,
    val confidence: ConfidenceLevel,
    val category: String,
    val summaryEn: String,
    val summaryMl: String,
    val indicators: List<Indicator>,
    val recommendedEn: List<String>,
    val recommendedMl: List<String>,
    val avoidEn: List<String>,
    val avoidMl: List<String>,
    val redactedPreview: String,
    val piiDetected: List<String>,
) {
    fun localizedSummary(lang: LanguageCode): String =
        if (lang == LanguageCode.ML) summaryMl else summaryEn

    fun localizedRecommendations(lang: LanguageCode): List<String> =
        if (lang == LanguageCode.ML) recommendedMl else recommendedEn

    fun localizedAvoid(lang: LanguageCode): List<String> =
        if (lang == LanguageCode.ML) avoidMl else avoidEn
}
