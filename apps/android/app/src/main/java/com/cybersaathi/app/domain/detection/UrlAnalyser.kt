package com.cybersaathi.app.domain.detection

import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.IndicatorItem
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.models.RiskLevel
import java.net.URI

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
                riskLevel = RiskLevel.INSUFFICIENT_INFO,
                summaryEn = "Enter a website link or QR payload to inspect.",
                summaryMl = "പരിശോധിക്കാൻ ഒരു വെബ്സൈറ്റ് ലിങ്കോ QR ഉള്ളടക്കമോ നൽകുക.",
                indicators = emptyList(),
                recommendationsEn = listOf("Paste the full URL starting with https:// or http://."),
                recommendationsMl = listOf("https:// അല്ലെങ്കിൽ http:// ഉപയോഗിച്ച് തുടങ്ങുന്ന പൂർണ്ണ ലിങ്ക് നൽകുക.")
            )
        }

        // Handle UPI QR payloads explicitly
        if (trimmed.startsWith("upi://pay", ignoreCase = true)) {
            return evaluateUpiPayload(trimmed)
        }

        val normalized = if (trimmed.contains("://")) trimmed else "https://$trimmed"
        val parsed = runCatching { URI(normalized) }.getOrNull()
        val host = parsed?.host?.lowercase() ?: ""
        val scheme = parsed?.scheme?.lowercase() ?: ""

        if (host.isBlank()) {
            return AssessmentResult(
                riskLevel = RiskLevel.INSUFFICIENT_INFO,
                summaryEn = "Could not extract a valid web address from this input.",
                summaryMl = "ഈ ഉള്ളടക്കത്തിൽ നിന്ന് സാധുവായ വെബ് വിലാസം കണ്ടെത്താനായില്ല.",
                indicators = emptyList(),
                recommendationsEn = listOf("Check the link spelling and try again."),
                recommendationsMl = listOf("ലിങ്ക് ശരിയാണോ എന്ന് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.")
            )
        }

        val indicators = mutableListOf<IndicatorItem>()
        var score = 0

        if (scheme == "http") {
            score += 2
            indicators += IndicatorItem(
                id = "insecure_http",
                descriptionEn = "Uses unencrypted HTTP instead of HTTPS.",
                descriptionMl = "സുരക്ഷിതമല്ലാത്ത HTTP ആണ് ഉപയോഗിക്കുന്നത് (HTTPS അല്ല)."
            )
        }

        if (normalized.contains("@")) {
            score += 4
            indicators += IndicatorItem(
                id = "userinfo_at_trick",
                descriptionEn = "Contains '@' before the real destination domain (classic phishing trick).",
                descriptionMl = "യഥാർത്ഥ വെബ്സൈറ്റ് മറയ്ക്കാൻ '@' ചിഹ്നം ഉപയോഗിച്ചിരിക്കുന്നു."
            )
        }

        if (host.matches(Regex("^\\d{1,3}(\\.\\d{1,3}){3}$"))) {
            score += 4
            indicators += IndicatorItem(
                id = "ip_literal_host",
                descriptionEn = "Uses a raw IP address instead of a registered domain name.",
                descriptionMl = "വെബ്സൈറ്റ് പേരിന് പകരം IP വിലാസമാണ് ഉപയോഗിച്ചിരിക്കുന്നത്."
            )
        }

        if (host.contains("xn--")) {
            score += 3
            indicators += IndicatorItem(
                id = "punycode_homograph",
                descriptionEn = "Uses internationalised Punycode (xn--) which can mimic trusted domains.",
                descriptionMl = "വിശ്വസനീയമായ വെബ്സൈറ്റുകളെ അനുകരിക്കാൻ Punycode ഉപയോഗിച്ചിരിക്കാം."
            )
        }

        if (shorteners.any { host == it || host.endsWith(".$it") }) {
            score += 2
            indicators += IndicatorItem(
                id = "url_shortener",
                descriptionEn = "Shortened link hides the final destination.",
                descriptionMl = "ചുരുക്കിയ ലിങ്ക് യഥാർത്ഥ വെബ്സൈറ്റ് മറയ്ക്കുന്നു."
            )
        }

        if (suspiciousTlds.any { host.endsWith(it) }) {
            score += 2
            indicators += IndicatorItem(
                id = "high_risk_tld",
                descriptionEn = "Uses a domain extension frequently seen in scam campaigns.",
                descriptionMl = "തട്ടിപ്പുകളിൽ സാധാരണയായി കാണുന്ന ഡൊമെയ്ൻ എക്സ്റ്റൻഷൻ ആണ്."
            )
        }

        val matchedBrand = brandKeywords.firstOrNull { host.contains(it) }
        val looksOfficial = host.endsWith(".gov.in") || host.endsWith(".nic.in") ||
            host == "onlinesbi.sbi" || host == "hdfcbank.com" || host == "icicibank.com"
        if (matchedBrand != null && !looksOfficial) {
            score += 4
            indicators += IndicatorItem(
                id = "brand_impersonation",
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

        val (sumEn, sumMl) = when (riskLevel) {
            RiskLevel.CRITICAL, RiskLevel.HIGH ->
                "High structural risk detected in link ($host)." to "ലിങ്കിൽ ഉയർന്ന അപകടസാധ്യത കണ്ടെത്തി ($host)."
            RiskLevel.SUSPICIOUS ->
                "Suspicious link traits detected ($host). Verify before opening." to "ലിങ്കിൽ സംശയാസ്പദമായ ലക്ഷണങ്ങൾ ഉണ്ട് ($host). തുറക്കുന്നതിന് മുമ്പ് ഉറപ്പുവരുത്തുക."
            else ->
                "No obvious structural red flags in $host. Still verify the sender." to "$host എന്ന ലിങ്കിൽ വ്യക്തമായ ഘടനാപരമായ അപകടങ്ങൾ കണ്ടില്ല. എങ്കിലും അയച്ചയാളെ ഉറപ്പുവരുത്തുക."
        }

        return AssessmentResult(
            riskLevel = riskLevel,
            summaryEn = sumEn,
            summaryMl = sumMl,
            indicators = indicators,
            recommendationsEn = listOf(
                "Do not enter banking passwords, PINs, or OTPs on unfamiliar links.",
                "Open your bank or government service directly from its official app or bookmark."
            ),
            recommendationsMl = listOf(
                "അപരിചിതമായ ലിങ്കുകളിൽ ബാങ്ക് പാസ്‌വേഡ്, പിൻ, ഒടിപി എന്നിവ നൽകരുത്.",
                "ഔദ്യോഗിക ആപ്പ് വഴിയോ ബുക്ക്മാർക്ക് വഴിയോ മാത്രം സേവനങ്ങൾ തുറക്കുക."
            )
        )
    }

    private fun evaluateUpiPayload(payload: String): AssessmentResult {
        val hasCollectOrNote = payload.contains("am=", ignoreCase = true)
        return AssessmentResult(
            riskLevel = if (hasCollectOrNote) RiskLevel.CAUTION else RiskLevel.LOW_OBSERVED_RISK,
            summaryEn = "UPI payment QR detected. Remember: scanning a QR only sends money, never receives it.",
            summaryMl = "UPI പേയ്‌മെന്റ് QR കണ്ടെത്തി. ഓർക്കുക: QR സ്കാൻ ചെയ്യുന്നത് പണം അയയ്ക്കാൻ മാത്രമാണ്, ലഭിക്കാനല്ല.",
            indicators = listOf(
                IndicatorItem(
                    id = "upi_qr_detected",
                    descriptionEn = "UPI intent payload detected. Verify the payee name and amount before entering your UPI PIN.",
                    descriptionMl = "UPI പേയ്‌മെന്റ് ലിങ്ക് കണ്ടെത്തി. UPI PIN നൽകുന്നതിന് മുമ്പ് സ്വീകർത്താവിന്റെ പേരും തുകയും പരിശോധിക്കുക."
                )
            ),
            recommendationsEn = listOf(
                "Never enter your UPI PIN to receive a refund, prize, or marketplace payment.",
                "Verify the merchant name shown inside your UPI app."
            ),
            recommendationsMl = listOf(
                "പണം ലഭിക്കാനോ റീഫണ്ടിനോ ഒരിക്കലും UPI PIN നൽകരുത്.",
                "UPI ആപ്പിൽ കാണുന്ന സ്വീകർത്താവിന്റെ പേര് ശരിയാണെന്ന് ഉറപ്പുവരുത്തുക."
            )
        )
    }
}
