package com.cybersaathi.app

import com.cybersaathi.app.domain.detection.UrlAnalyser
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.models.RiskLevel
import com.cybersaathi.app.features.privacycheck.LocalPiiRedactor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class UrlAndPrivacyTest {
    @Test
    fun brandImpersonationAndIpLiteralTriggerHighOrCritical() {
        val brandPhish = UrlAnalyser.evaluateUrl("http://sbi-kyc-update.xyz/login", LanguageCode.EN)
        assertTrue(brandPhish.riskLevel == RiskLevel.HIGH || brandPhish.riskLevel == RiskLevel.CRITICAL)

        val ipPhish = UrlAnalyser.evaluateUrl("http://192.168.1.10/verify@bank.com", LanguageCode.EN)
        assertEquals(RiskLevel.CRITICAL, ipPhish.riskLevel)
    }

    @Test
    fun upiQrPayloadGivesCautionOrLowWithGuidance() {
        val upi = UrlAnalyser.evaluateUrl("upi://pay?pa=merchant@okaxis&pn=Store&am=500", LanguageCode.EN)
        assertEquals(RiskLevel.CAUTION, upi.riskLevel)
        assertTrue(upi.indicators.any { it.type == "upi_qr_detected" })
    }

    @Test
    fun piiRedactorSanitisesOtpPhoneUpiAndAadhaar() {
        val input = "Call +91 9876543210, OTP: 123456, UPI user@okicici, Aadhaar 1234 5678 9012"
        val (sanitised, count) = LocalPiiRedactor.redact(input)
        assertTrue(count >= 4)
        assertFalse(sanitised.contains("9876543210"))
        assertFalse(sanitised.contains("123456"))
        assertFalse(sanitised.contains("user@okicici"))
        assertFalse(sanitised.contains("1234 5678 9012"))
    }
}
