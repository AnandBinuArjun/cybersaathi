package com.cybersaathi.app.domain.detection

import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.ConfidenceLevel
import com.cybersaathi.app.domain.models.Indicator
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.models.RiskLevel
import java.net.URI
import java.util.UUID

/**
 * On-device structural URL and QR payload analyser.
 * Never makes network requests; safe for Private Mode.
 */
object UrlAnalyser {

    private val shorteners = setOf(
        "bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly", "is.gd", "rb.gy", "shorturl.at"
    )

    private val suspiciousTlds = setOf(
        ".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".click", ".loan", ".buzz", ".icu"
    )

    private val brandKeywords = listOf(
        "sbi", "hdfc", "icici", "axis", "kotak", "paytm", "phonepe", "gpay",
        "npci", "uidai", "aadhaar", "epfo", "incometax", "passport", "amazon", "flipkart"
    )

    fun evaluateUrl(rawInput: String, language: LanguageCode): AssessmentResult {
        val trimmed = rawInput.trim()
        if (trimmed.isBlank()) {
            return AssessmentResult(
                id = UUID.randomUUID().toString(),
                inputType = "url",
                language = language.code,
                detectedLanguage = language.code,
                region = "IN",
                riskLevel = RiskLevel.INSUFFICIENT_INFO,
                confidence = ConfidenceLevel.LOW,
                category = "INSUFFICIENT_CONTEXT",
                summaryEn = "Enter a website link or QR payload to inspect.",
                summaryMl = "പരിശോധിക്കാൻ ഒരു വെബ്സൈറ്റ് ലിങ്കോ QR ഉള്ളടക്കമോ നൽകുക.",
                indicators = emptyList(),
                recommendedEn = listOf("Paste the full URL starting with https:// or http://."),
                recommendedMl = listOf("https:// അല്ലെങ്കിൽ http:// ഉപയോഗിച്ച് തുടങ്ങുന്ന പൂർണ്ണ ലിങ്ക് നൽകുക."),
                avoidEn = emptyList(),
                avoidMl = emptyList(),
                redactedPreview = "",
                piiDetected = emptyList()
            )
        }

        if (trimmed.startsWith("upi://pay", ignoreCase = true)) {
            return evaluateUpiPayload(trimmed, language)
        }

        val normalized = if (trimmed.contains("://")) trimmed else "https://$trimmed"
        val parsed = runCatching { URI(normalized) }.getOrNull()
        val host = parsed?.host?.lowercase() ?: ""
        val scheme = parsed?.scheme?.lowercase() ?: ""

        if (host.isBlank()) {
            return AssessmentResult(
                id = UUID.randomUUID().toString(),
                inputType = "url",
                language = language.code,
                detectedLanguage = language.code,
                region = "IN",
                riskLevel = RiskLevel.INSUFFICIENT_INFO,
                confidence = ConfidenceLevel.LOW,
                category = "INVALID_URL",
                summaryEn = "Could not extract a valid web address from this input.",
                summaryMl = "ഈ ഉള്ളടക്കത്തിൽ നിന്ന് സാധുവായ വെബ് വിലാസം കണ്ടെത്താനായില്ല.",
                indicators = emptyList(),
                recommendedEn = listOf("Check the link spelling and try again."),
                recommendedMl = listOf("ലിങ്ക് ശരിയാണോ എന്ന് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക."),
                avoidEn = emptyList(),
                avoidMl = emptyList(),
                redactedPreview = trimmed.take(200),
                piiDetected = emptyList()
            )
        }

        val indicators = mutableListOf<Indicator>()
        var score = 0

        if (scheme == "http") {
            score += 2
            indicators += Indicator(
                type = "insecure_http",
                severity = "medium",
                descriptionEn = "Uses unencrypted HTTP instead of HTTPS.",
                descriptionMl = "സുരക്ഷിതമല്ലാത്ത HTTP ആണ് ഉപയോഗിക്കുന്നത് (HTTPS അല്ല)."
            )
        }

        if (normalized.contains("@")) {
            score += 4
            indicators += Indicator(
                type = "userinfo_at_trick",
                severity = "high",
                descriptionEn = "Contains '@' before the real destination domain (classic phishing trick).",
                descriptionMl = "യഥാർത്ഥ വെബ്സൈറ്റ് മറയ്ക്കാൻ '@' ചിഹ്നം ഉപയോഗിച്ചിരിക്കുന്നു."
            )
        }

        if (host.matches(Regex("^\\d{1,3}(\\.\\d{1,3}){3}$"))) {
            score += 4
            indicators += Indicator(
                type = "ip_literal_host",
                severity = "high",
                descriptionEn = "Uses a raw IP address instead of a registered domain name.",
                descriptionMl = "വെബ്സൈറ്റ് പേരിന് പകരം IP വിലാസമാണ് ഉപയോഗിച്ചിരിക്കുന്നത്."
            )
        }

        if (host.contains("xn--")) {
            score += 3
            indicators += Indicator(
                type = "punycode_homograph",
                severity = "high",
                descriptionEn = "Uses internationalised Punycode (xn--) which can mimic trusted domains.",
                descriptionMl = "വിശ്വസനീയമായ വെബ്സൈറ്റുകളെ അനുകരിക്കാൻ Punycode ഉപയോഗിച്ചിരിക്കാം."
            )
        }

        if (shorteners.any { host == it || host.endsWith(".$it") }) {
            score += 2
            indicators += Indicator(
                type = "url_shortener",
                severity = "medium",
                descriptionEn = "Shortened link hides the final destination.",
                descriptionMl = "ചുരുക്കിയ ലിങ്ക് യഥാർത്ഥ വെബ്സൈറ്റ് മറയ്ക്കുന്നു."
            )
        }

        if (suspiciousTlds.any { host.endsWith(it) }) {
            score += 2
            indicators += Indicator(
                type = "high_risk_tld",
                severity = "medium",
                descriptionEn = "Uses a domain extension frequently seen in scam campaigns.",
                descriptionMl = "തട്ടിപ്പുകളിൽ സാധാരണയായി കാണുന്ന ഡൊമെയ്ൻ എക്സ്റ്റൻഷൻ ആണ്."
            )
        }

        val matchedBrand = brandKeywords.firstOrNull { host.contains(it) }
        val looksOfficial = host.endsWith(".gov.in") || host.endsWith(".nic.in") ||
            host == "onlinesbi.sbi" || host == "hdfcbank.com" || host == "icicibank.com"
        if (matchedBrand != null && !looksOfficial) {
            score += 4
            indicators += Indicator(
                type = "brand_impersonation",
                severity = "critical",
                descriptionEn = "Contains '$matchedBrand' in an unverified domain ($host).",
                descriptionMl = "സ്ഥിരീകരിക്കാത്ത ഡൊമെയ്നിൽ '$matchedBrand' എന്ന പേര് ഉപയോഗിച്ചിരിക്കുന്നു ($host)."
            )
        }

        val riskLevel = when {
            score >= 6 -> RiskLevel.CRITICAL
            score >= 4 -> RiskLevel.HIGH
            score >= 2 -> RiskLevel.SUSPICIOUS
            else -> RiskLevel.LOW_OBSERVED_RISK
        }

        val confidence = when {
            indicators.size >= 2 -> ConfidenceLevel.HIGH
            indicators.size == 1 -> ConfidenceLevel.MODERATE
            else -> ConfidenceLevel.LOW
        }

        val (sumEn, sumMl) = when (riskLevel) {
            RiskLevel.CRITICAL, RiskLevel.HIGH ->
                "High structural risk detected in link ($host)." to "ലിങ്കിൽ ഉയർന്ന അപകടസാധ്യത കണ്ടെത്തി ($host)."
            RiskLevel.SUSPICIOUS ->
                "Suspicious link traits detected ($host). Verify before opening." to "ലിങ്കിൽ സംശയാസ്പദമായ ലക്ഷണങ്ങൾ ഉണ്ട് ($host). തുറക്കുന്നതിന് മുമ്പ് ഉറപ്പുവരുത്തുക."
            else ->
                "No obvious structural red flags in $host. Still verify the sender." to "$host എന്ന ലിങ്കിൽ വ്യക്തമായ ഘടനാപരമായ അപകടങ്ങൾ കണ്ടില്ല. എങ്കിലും അയച്ചയാളെ ഉറപ്പുവരുത്തുക."
        }

        return AssessmentResult(
            id = UUID.randomUUID().toString(),
            inputType = "url",
            language = language.code,
            detectedLanguage = language.code,
            region = "IN",
            riskLevel = riskLevel,
            confidence = confidence,
            category = if (score >= 4) "PHISHING_URL" else "URL_CHECK",
            summaryEn = sumEn,
            summaryMl = sumMl,
            indicators = indicators,
            recommendedEn = listOf(
                "Do not enter banking passwords, PINs, or OTPs on unfamiliar links.",
                "Open your bank or government service directly from its official app or bookmark."
            ),
            recommendedMl = listOf(
                "അപരിചിതമായ ലിങ്കുകളിൽ ബാങ്ക് പാസ്‌വേഡ്, പിൻ, ഒടിപി എന്നിവ നൽകരുത്.",
                "ഔദ്യോഗിക ആപ്പ് വഴിയോ ബുക്ക്മാർക്ക് വഴിയോ മാത്രം സേവനങ്ങൾ തുറക്കുക."
            ),
            avoidEn = listOf("Do not log in or share personal details on this page."),
            avoidMl = listOf("ഈ പേജിൽ ലോഗിൻ ചെയ്യുകയോ വ്യക്തിഗത വിവരങ്ങൾ നൽകുകയോ ചെയ്യരുത്."),
            redactedPreview = trimmed.take(200),
            piiDetected = emptyList()
        )
    }

    private fun evaluateUpiPayload(payload: String, language: LanguageCode): AssessmentResult {
        val hasAmount = payload.contains("am=", ignoreCase = true)
        return AssessmentResult(
            id = UUID.randomUUID().toString(),
            inputType = "qr",
            language = language.code,
            detectedLanguage = language.code,
            region = "IN",
            riskLevel = if (hasAmount) RiskLevel.CAUTION else RiskLevel.LOW_OBSERVED_RISK,
            confidence = ConfidenceLevel.MODERATE,
            category = "UPI_QR",
            summaryEn = "UPI payment QR detected. Remember: scanning a QR only sends money, never receives it.",
            summaryMl = "UPI പേയ്‌മെന്റ് QR കണ്ടെത്തി. ഓർക്കുക: QR സ്കാൻ ചെയ്യുന്നത് പണം അയയ്ക്കാൻ മാത്രമാണ്, ലഭിക്കാനല്ല.",
            indicators = listOf(
                Indicator(
                    type = "upi_qr_detected",
                    severity = "medium",
                    descriptionEn = "UPI intent payload detected. Verify the payee name and amount before entering your UPI PIN.",
                    descriptionMl = "UPI പേയ്‌മെന്റ് ലിങ്ക് കണ്ടെത്തി. UPI PIN നൽകുന്നതിന് മുമ്പ് സ്വീകർത്താവിന്റെ പേരും തുകയും പരിശോധിക്കുക."
                )
            ),
            recommendedEn = listOf(
                "Never enter your UPI PIN to receive a refund, prize, or marketplace payment.",
                "Verify the merchant name shown inside your UPI app."
            ),
            recommendedMl = listOf(
                "പണം ലഭിക്കാനോ റീഫണ്ടിനോ ഒരിക്കലും UPI PIN നൽകരുത്.",
                "UPI ആപ്പിൽ കാണുന്ന സ്വീകർത്താവിന്റെ പേര് ശരിയാണെന്ന് ഉറപ്പുവരുത്തുക."
            ),
            avoidEn = listOf("Do not approve collect requests from unknown callers."),
            avoidMl = listOf("അപരിചിതർ അയയ്ക്കുന്ന കളക്ട് റിക്വസ്റ്റുകൾ അംഗീകരിക്കരുത്."),
            redactedPreview = "upi://pay?[REDACTED]",
            piiDetected = listOf("UPI_PAYLOAD")
        )
    }
}
