package com.cybersaathi.app.domain.detection

import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.ConfidenceLevel
import com.cybersaathi.app.domain.models.Indicator
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.models.RegionCode
import com.cybersaathi.app.domain.models.RiskLevel
import java.text.Normalizer
import java.util.UUID

object TextNormaliser {
    private val zeroWidthRegex = Regex("[\\u200B\\u200C\\u200D\\uFEFF]")
    private val multiSpaceRegex = Regex("\\s+")
    private val sentenceSplitRegex = Regex("(?<=[.!?।\\n])\\s+")

    fun normalize(text: String): String {
        val nfkc = Normalizer.normalize(text, Normalizer.Form.NFKC)
        return nfkc.replace(zeroWidthRegex, "").replace(multiSpaceRegex, " ").trim()
    }

    fun splitSentences(text: String): List<String> {
        val norm = normalize(text)
        if (norm.isEmpty()) return emptyList()
        return norm.split(sentenceSplitRegex).map { it.trim() }.filter { it.isNotEmpty() }
    }
}

object LanguageDetector {
    private val mlRegex = Regex("[\\u0D00-\\u0D7F]")
    private val latinRegex = Regex("[A-Za-z]")
    private val manglishTokens = setOf(
        "njan", "njn", "joli", "veettil", "ethi", "kazhinju", "aarkkum", "kodukkaruthu",
        "ayakku", "ayakkuka", "ippo", "ippol", "aavum", "aakum", "ningalude", "ente"
    )
    private val ignoredLatin = setOf("otp", "pin", "kyc", "upi", "cvv", "sms")

    fun detect(text: String): String {
        if (text.isBlank()) return "unknown"
        val hasMl = mlRegex.containsMatchIn(text)
        val hasLatin = latinRegex.containsMatchIn(text)
        val words = Regex("[a-z]+").findAll(text.lowercase()).map { it.value }.toSet()
        val manglishHits = words.intersect(manglishTokens).size

        if (hasMl && hasLatin) {
            val substantialLatin = Regex("[A-Za-z]+").findAll(text)
                .map { it.value.lowercase() }
                .any { it !in ignoredLatin }
            return if (substantialLatin) "mixed" else "ml"
        }
        if (hasMl) return "ml"
        if (manglishHits >= 2) return "manglish"
        if (hasLatin) return "en"
        return "unknown"
    }
}

object RedactionEngine {
    private val otpRegex = Regex("\\b(otp|pin|code|cvv|mpin)\\s*[:\\-]?\\s*(\\d{4,8})\\b", RegexOption.IGNORE_CASE)
    private val aadhaarRegex = Regex("\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\b")
    private val emailRegex = Regex("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b")
    private val phoneRegex = Regex("(?:\\+?\\d{1,3}[-.\\s]?)?(?:\\(?\\d{3,5}\\)?[-.\\s]?)?\\d{3,5}[-.\\s]?\\d{4}")

    fun redact(text: String): Pair<String, List<String>> {
        val detected = mutableListOf<String>()
        var out = text
        if (otpRegex.containsMatchIn(out)) {
            detected.add("OTP_OR_PIN")
            out = otpRegex.replace(out) { "${it.groupValues[1]} [OTP]" }
        }
        if (aadhaarRegex.containsMatchIn(out)) {
            detected.add("AADHAAR_NUMBER")
            out = aadhaarRegex.replace(out, "[AADHAAR]")
        }
        if (emailRegex.containsMatchIn(out)) {
            detected.add("EMAIL_ADDRESS")
            out = emailRegex.replace(out, "[EMAIL]")
        }
        if (phoneRegex.containsMatchIn(out)) {
            detected.add("PHONE_NUMBER")
            out = phoneRegex.replace(out, "[PHONE]")
        }
        return out to detected
    }
}

object RiskEngine {
    private val protectivePatterns = listOf(
        Regex("\\b(never|do\\s+not|don't|avoid|refuse\\s+to)\\s+(share|send|give|disclose|tell|enter)\\b.{0,35}\\b(otp|pin|cvv|password|passcode|mpin|code)\\b", RegexOption.IGNORE_CASE),
        Regex("(ഒടിപി|otp|പിൻ|pin|പാസ്‌വേഡ്).{0,35}(പങ്കുവെക്കരുത്|അയക്കരുത്|പറയരുത്|നൽകരുത്|ഷെയർ ചെയ്യരുത്)", RegexOption.IGNORE_CASE),
        Regex("\\b(otp|pin|password)\\s+aarkkum\\s+(kodukkaruthu|parayaruthu|ayakkalle)\\b", RegexOption.IGNORE_CASE),
    )

    private val infoOtpPatterns = listOf(
        Regex("\\b(your|the)\\s+(otp|verification\\s+code|one[\\s-]*time\\s+password)\\b.{0,40}\\b(expires?\\s+in|is\\s+valid\\s+for|is\\s+\\d{4,8})\\b", RegexOption.IGNORE_CASE),
        Regex("\\bdo\\s+not\\s+share\\s+it\\s+with\\s+anyone\\b", RegexOption.IGNORE_CASE),
    )

    private val userReportPatterns = listOf(
        Regex("\\b(i\\s+received|someone\\s+sent\\s+me|got\\s+a\\s+message|they\\s+are\\s+asking|was\\s+asked\\s+to\\s+pay|asking\\s+for\\s+an?\\s+advance)\\b", RegexOption.IGNORE_CASE)
    )

    fun evaluateMessage(
        text: String,
        language: LanguageCode = LanguageCode.EN,
        region: RegionCode = RegionCode.IN,
    ): AssessmentResult {
        val norm = TextNormaliser.normalize(text)
        val detectedLang = LanguageDetector.detect(norm)
        val (redacted, piiDetected) = RedactionEngine.redact(norm)
        val sentences = TextNormaliser.splitSentences(norm)

        val hits = mutableMapOf<String, Pair<Indicator, Pair<String, Int>>>()
        var protectiveFound = false

        fun addHit(group: String, category: String, weight: Int, indicator: Indicator) {
            val existing = hits[group]
            if (existing == null || weight > existing.second.second) {
                hits[group] = indicator to (category to weight)
            }
        }

        for (s in sentences) {
            val isProtective = protectivePatterns.any { it.containsMatchIn(s) }
            val isInfoOtp = infoOtpPatterns.any { it.containsMatchIn(s) }
            val isUserReport = userReportPatterns.any { it.containsMatchIn(s) }
            if (isProtective) protectiveFound = true

            if (!isProtective && !Regex("""(?:\b(?:do not|don't|never|avoid|beware of)\b|ചെയ്യരുത്|അയക്കരുത്|നൽകരുത്|വേണ്ട|ചെയ്യല്ലേ|cheyyaruth|ayakkaruth)""", RegexOption.IGNORE_CASE).containsMatchIn(s)) {
                if (!Regex("""\b(?:online class|lecture|presentation|classroom)\b""", RegexOption.IGNORE_CASE).containsMatchIn(s) && Regex("""(?:\b(?:share|show|broadcast)\s+(?:your|the|my)\s+screen\b|\b(?:allow|grant|give)\b.{0,20}\bremote access\b|(?:screen\s*share|സ്ക്രീൻ ഷെയർ).{0,18}(?:cheyy|ചെയ്യ)|(?:റീഫണ്ട്|തിരികെ|refund).{0,40}(?:ആപ്പ് ഇൻസ്റ്റാൾ|install.{0,10}app))""", RegexOption.IGNORE_CASE).containsMatchIn(s)) {
                    addHit("REMOTE_TAKEOVER", "ACCOUNT_TAKEOVER", 40, Indicator(
                        type = "REMOTE_SUPPORT_REQUEST", severity = "high",
                        descriptionEn = "A request to share your screen or give remote access can expose private information.",
                        descriptionMl = "സ്ക്രീനോ റിമോട്ട് ആക്സസോ നൽകുന്നത് സ്വകാര്യ വിവരങ്ങൾ പുറത്താക്കാം."
                    ))
                }
                if (Regex("""(?:\bguaranteed\s+(?:returns|profits|income)\b|\bdouble\s+(?:your|the)\s+(?:cash|money|investment)\b|(?:ഇരട്ടി|ഉറപ്പായ)\s*ലാഭം|(?:മുൻകൂർ|ജോലി).{0,34}(?:പണം|തുക|ഫീസ്)|(?:പണം|തുക)\s*അയ(?:ക്ക|യ്ക്ക)(?!ാൻ|ാ[ൻം])|\b(?:registration|processing|recruitment)\s+fee\s+(?:adakk|ayakk|pay|required))""", RegexOption.IGNORE_CASE).containsMatchIn(s)) {
                    addHit("FINANCIAL", "FINANCIAL_SCAM", 28, Indicator(
                        type = "ADVANCE_OR_RETURN", severity = "high",
                        descriptionEn = "An upfront fee, a money request or a promise of unusually high returns needs independent verification.",
                        descriptionMl = "മുൻകൂർ തുകയോ അമിത ലാഭ വാഗ്ദാനമോ പണം ആവശ്യപ്പെടുന്നതോ പ്രത്യേകം പരിശോധിക്കുക."
                    ))
                }
            }

            if (!isProtective && !isInfoOtp) {
                val credReq =
                    Regex("\\b(share|send|give|verify|confirm|enter|update|tell)\\b.{0,30}\\b(otp|pin|cvv|password|passcode|mpin)\\b", RegexOption.IGNORE_CASE).containsMatchIn(s) ||
                        Regex("\\b(otp|pin|cvv|mpin)\\b.{0,35}\\b(share|send|required|immediately|ippo|ayakku|ayakkuka|tharu)\\b", RegexOption.IGNORE_CASE).containsMatchIn(s) ||
                        Regex("(ഒടിപി|പിൻ|പാസ്‌വേഡ്|otp)\\s*[:\\-]?\\s*\\d{0,8}\\s*(അയക്കൂ|നൽകൂ|പറയൂ|ഷെയർ ചെയ്യൂ)", RegexOption.IGNORE_CASE).containsMatchIn(s)
                if (credReq) {
                    addHit(
                        "CREDENTIALS", "ACCOUNT_TAKEOVER", 45,
                        Indicator(
                            type = "CREDENTIAL_HARVESTING",
                            severity = "critical",
                            descriptionEn = "The message asks you to send or share an OTP, PIN, password, or card code.",
                            descriptionMl = "സന്ദേശത്തിൽ OTP, PIN, പാസ്‌വേഡ് അല്ലെങ്കിൽ CVV അയക്കാൻ ആവശ്യപ്പെടുന്നു."
                        )
                    )
                }
            }

            if (!Regex("""\b(?:fee reimbursement|fee waiver|deposit refunded)\b""", RegexOption.IGNORE_CASE).containsMatchIn(s) && (Regex("\\b(registration\\s*fee|training\\s*fee|security\\s*deposit|processing\\s*fee|visa\\s*fee|advance\\s*registration\\s*fee)\\b", RegexOption.IGNORE_CASE).containsMatchIn(s) ||
                Regex("(രജിസ്ട്രേഷൻ ഫീസ്|ട്രെയിനിംഗ് ഫീസ്)", RegexOption.IGNORE_CASE).containsMatchIn(s))
            ) {
                addHit(
                    "RECRUITMENT_FEE", "RECRUITMENT_FRAUD", 40,
                    Indicator(
                        type = if (isUserReport) "RECRUITMENT_FEE_REPORTED" else "RECRUITMENT_FEE_REQUEST",
                        severity = "high",
                        descriptionEn = "The message references an upfront registration or visa fee for a job offer.",
                        descriptionMl = "ജോലി ലഭിക്കുന്നതിനായി മുൻകൂർ രജിസ്ട്രേഷൻ ഫീസ് ആവശ്യപ്പെടുന്നു."
                    )
                )
            }

            if (Regex("\\b(digital\\s*arrest|cbi|ncb|ed\\s*notice|customs\\s*seized|trai|cyber\\s*cell|arrest\\s*warrant)\\b", RegexOption.IGNORE_CASE).containsMatchIn(s) ||
                Regex("(ഡിജിറ്റൽ അറസ്റ്റ്|അറസ്റ്റ് വാറണ്ട്)", RegexOption.IGNORE_CASE).containsMatchIn(s)
            ) {
                addHit(
                    "COERCION", "GOVERNMENT_IMPERSONATION", 45,
                    Indicator(
                        type = "GOVERNMENT_COERCION",
                        severity = "critical",
                        descriptionEn = "The message uses government, police, or 'digital arrest' threats.",
                        descriptionMl = "പോലീസ് അല്ലെങ്കിൽ 'ഡിജിറ്റൽ അറസ്റ്റ്' ഭീഷണികൾ ഈ സന്ദേശത്തിൽ ഉണ്ട്."
                    )
                )
            }

            if (Regex("\\b(kyc\\s*(update|expired|pending|suspended)|account\\s*(will\\s*be\\s*)?(blocked|suspended|frozen)|block\\s*aavum|ബ്ലോക്ക് ആകും)\\b", RegexOption.IGNORE_CASE).containsMatchIn(s)) {
                addHit(
                    "ACCOUNT_THREAT", "BANKING_IMPERSONATION", 25,
                    Indicator(
                        type = "ACCOUNT_OR_KYC_THREAT",
                        severity = "high",
                        descriptionEn = "The message threatens that your bank account or KYC will be blocked.",
                        descriptionMl = "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് അല്ലെങ്കിൽ KYC ബ്ലോക്ക് ആകുമെന്ന് ഭീഷണിപ്പെടുത്തുന്നു."
                    )
                )
            }
        }

        val window = norm.take(750)
        if (!Regex("""\b(?:never|do not|avoid)\s+(?:send|give|pay|share|read|buy|transfer)\b""", RegexOption.IGNORE_CASE).containsMatchIn(window)) {
            if (Regex("""(?:\b(?:room|rental|flat|house|viewing|വീട്)|വീട്|(?:holding|rent)\s+deposit)""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""(?:deposit|advance|ടോക്കൺ തുക|മുൻകൂർ)""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""(?:before|without|ippo|kaanikkilla|മുമ്പ്|കാണിക്കില്ല)""", RegexOption.IGNORE_CASE).containsMatchIn(window)) {
                addHit("RENTAL_ADVANCE", "FINANCIAL_SCAM", 35, Indicator(
                    type = "RENTAL_ADVANCE", severity = "high",
                    descriptionEn = "Advance rent or a deposit is being requested before a viewing.",
                    descriptionMl = "വീട് കാണിക്കും മുമ്പ് അഡ്വാൻസ് ആവശ്യപ്പെടുന്നു."
                ))
            }
            if (Regex("""(?:new number|phone.{0,15}(?:lost|broken|poyi)|lost.{0,12}phone|ഫോൺ.{0,12}(?:പോയി|നഷ്ട)|പുതിയ നമ്പർ)""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""(?:money|account|transfer|ayakka|പണം|രൂപ|അയക്ക|pay\b)""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""(?:dad|mum|mom|amme|acha|അമ്മ|അച്ഛ|don.t call|vilikkalle|വിളിക്കേണ്ട)""", RegexOption.IGNORE_CASE).containsMatchIn(window)) {
                addHit("FAMILY_REQUEST", "FINANCIAL_SCAM", 35, Indicator(
                    type = "FAMILY_REQUEST", severity = "high",
                    descriptionEn = "A changed phone story accompanies a request for money. Call the person's usual number.",
                    descriptionMl = "ഫോൺ മാറിയെന്ന് പറഞ്ഞ് പണം ആവശ്യപ്പെടുന്നു. പരിചിതമായ നമ്പറിൽ വിളിക്കുക."
                ))
            }
            if (Regex("""(?:withdraw|wallet|courier|parcel|trading|shipment|പാഴ്സൽ)""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""(?:release|unlock|frozen|hold|വിട്ടുകിട്ടാൻ)""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""(?:fee|tax|payment|പണം|തുക)""", RegexOption.IGNORE_CASE).containsMatchIn(window)) {
                addHit("FUND_RELEASE", "FINANCIAL_SCAM", 35, Indicator(
                    type = "FUND_RELEASE", severity = "high",
                    descriptionEn = "A demand for payment to unlock money or a delivery needs independent verification.",
                    descriptionMl = "പണമോ സാധനമോ വിട്ടുകിട്ടാൻ ആവശ്യപ്പെടുന്ന തുക പ്രത്യേകം പരിശോധിക്കുക."
                ))
            }
            if (Regex("""\bgift\s*cards?\b""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""\b(?:send|share|read|text|forward)\b""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""\b(?:numbers?|codes?|pins?|photos?)\b""", RegexOption.IGNORE_CASE).containsMatchIn(window)) {
                addHit("GIFT_CODE", "FINANCIAL_SCAM", 35, Indicator(
                    type = "GIFT_CODE", severity = "high",
                    descriptionEn = "Someone is asking for gift cards and their codes. Check with them separately.",
                    descriptionMl = "ഗിഫ്റ്റ് കാർഡ് കോഡുകൾ ആവശ്യപ്പെടുന്നു. നേരിട്ട് ഉറപ്പാക്കുക."
                ))
            }
            if (Regex("""\b(?:tell|share|forward|read|send)\b.{0,26}\bcode\b""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""\b(?:phone|texted|received|sms|verification)\b""", RegexOption.IGNORE_CASE).containsMatchIn(window) &&
                Regex("""\b(?:withdrawal|security|payment|bank|transaction|fraud)\b""", RegexOption.IGNORE_CASE).containsMatchIn(window)) {
                addHit("PHONE_CODE", "FINANCIAL_SCAM", 35, Indicator(
                    type = "PHONE_CODE", severity = "high",
                    descriptionEn = "A caller wants a code from your phone. Do not disclose it.",
                    descriptionMl = "ഫോണിൽ ലഭിച്ച കോഡ് ആവശ്യപ്പെടുന്നു. നൽകരുത്."
                ))
            }
        }

        var score = 0
        var hasCritical = false
        val indicators = mutableListOf<Indicator>()
        var primaryCategory: String? = null

        for ((ind, meta) in hits.values) {
            indicators.add(ind)
            score += meta.second
            if (ind.severity == "critical") hasCritical = true
            if (primaryCategory == null) primaryCategory = meta.first
        }

        val riskLevel = when {
            norm.length < 6 && score == 0 -> RiskLevel.INSUFFICIENT_INFO
            hasCritical || score >= 65 -> RiskLevel.CRITICAL
            score >= 40 -> RiskLevel.HIGH
            score >= 20 -> RiskLevel.SUSPICIOUS
            score >= 10 -> RiskLevel.CAUTION
            else -> RiskLevel.LOW_OBSERVED_RISK
        }

        val confidence = when {
            norm.length < 10 && indicators.isEmpty() -> ConfidenceLevel.LOW
            indicators.size >= 2 -> ConfidenceLevel.MODERATE
            else -> ConfidenceLevel.LOW
        }

        val category = primaryCategory ?: if (protectiveFound) "SECURITY_AWARENESS" else "NO_SPECIFIC_SCAM_PATTERN"

        return AssessmentResult(
            id = "android-${UUID.randomUUID()}",
            inputType = "message",
            language = language.code,
            detectedLanguage = detectedLang,
            region = region.code,
            riskLevel = riskLevel,
            confidence = confidence,
            category = category,
            summaryEn = summaryEn(riskLevel),
            summaryMl = summaryMl(riskLevel),
            indicators = indicators,
            recommendedEn = listOf(
                "Verify the request independently via the official app or known phone number.",
                "Never share OTPs, PINs, or passwords.",
                "Open Emergency Help ('I Need Help') if you already shared details or sent money."
            ),
            recommendedMl = listOf(
                "ഔദ്യോഗിക ആപ്പ് വഴിയോ അറിയാവുന്ന നമ്പർ വഴിയോ മാത്രം വിവരങ്ങൾ ഉറപ്പുവരുത്തുക.",
                "OTP, PIN, പാസ്‌വേഡ് എന്നിവ ഒരിക്കലും പങ്കുവെക്കരുത്.",
                "ഇതിനകം പണമോ OTP-യോ നൽകിയിട്ടുണ്ടെങ്കിൽ 'സഹായം വേണം' തുറക്കുക."
            ),
            avoidEn = listOf("Do not click links or install remote screen-sharing apps (e.g. AnyDesk)."),
            avoidMl = listOf("സംശയാസ്പദമായ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യുകയോ റിമോട്ട് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യുകയോ ചെയ്യരുത്."),
            redactedPreview = redacted.take(400),
            piiDetected = piiDetected,
        )
    }

    private fun summaryEn(risk: RiskLevel): String = when (risk) {
        RiskLevel.CRITICAL -> "Critical warning: Strong scam or account-takeover indicators detected locally."
        RiskLevel.HIGH -> "High risk: Multiple scam indicators detected. Do not share codes or send money."
        RiskLevel.SUSPICIOUS -> "Suspicious: Warning signs found. Verify independently first."
        RiskLevel.CAUTION -> "Caution: Minor risk signals observed."
        RiskLevel.LOW_OBSERVED_RISK -> "No common warning signs detected. CyberSaathi cannot guarantee safety."
        RiskLevel.INSUFFICIENT_INFO -> "We need more information to assess this."
    }

    private fun summaryMl(risk: RiskLevel): String = when (risk) {
        RiskLevel.CRITICAL -> "ഗുരുതരമായ മുന്നറിയിപ്പ്: തട്ടിപ്പുകളിലോ അക്കൗണ്ട് ഹാക്കിംഗിലോ കാണുന്ന ശക്തമായ ലക്ഷണങ്ങൾ കണ്ടെത്തി."
        RiskLevel.HIGH -> "ഉയർന്ന അപകടസാധ്യത: ഒന്നിലധികം തട്ടിപ്പ് ലക്ഷണങ്ങൾ കണ്ടെത്തി. പണമോ OTP-യോ നൽകരുത്."
        RiskLevel.SUSPICIOUS -> "സംശയാസ്പദം: ചില അപകട സൂചനകൾ ഉണ്ട്. ഔദ്യോഗികമായി ഉറപ്പുവരുത്തുക."
        RiskLevel.CAUTION -> "ജാഗ്രത: ചില സംശയാസ്പദ ഘടകങ്ങൾ ഉണ്ട്."
        RiskLevel.LOW_OBSERVED_RISK -> "സാധാരണ തട്ടിപ്പ് ലക്ഷണങ്ങളൊന്നും കണ്ടെത്തിയില്ല; എങ്കിലും സുരക്ഷിതമാണെന്ന് ഉറപ്പുനൽകാനാവില്ല."
        RiskLevel.INSUFFICIENT_INFO -> "ഇത് വിലയിരുത്താൻ കൂടുതൽ വിവരങ്ങൾ ആവശ്യമാണ്."
    }
}
