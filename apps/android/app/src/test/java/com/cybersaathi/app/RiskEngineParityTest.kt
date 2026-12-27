package com.cybersaathi.app

import com.cybersaathi.app.domain.detection.RiskEngine
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.models.RiskLevel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RiskEngineParityTest {
    @Test
    fun protectiveOtpAdviceDoesNotTriggerFalseCritical() {
        val en = RiskEngine.evaluateMessage("Never share your OTP with anyone.", LanguageCode.EN)
        assertEquals(RiskLevel.LOW_OBSERVED_RISK, en.riskLevel)
        assertEquals("SECURITY_AWARENESS", en.category)

        val ml = RiskEngine.evaluateMessage("നിങ്ങളുടെ ഒടിപി ആരുമായും പങ്കുവെക്കരുത്.", LanguageCode.ML)
        assertEquals(RiskLevel.LOW_OBSERVED_RISK, ml.riskLevel)

        val mg = RiskEngine.evaluateMessage("OTP aarkkum kodukkaruthu.", LanguageCode.EN)
        assertEquals(RiskLevel.LOW_OBSERVED_RISK, mg.riskLevel)
    }

    @Test
    fun credentialRequestTriggersCriticalAndRedactsOtp() {
        val res = RiskEngine.evaluateMessage(
            "Please send me your OTP: 482910 immediately or your account will be blocked.",
            LanguageCode.EN
        )
        assertEquals(RiskLevel.CRITICAL, res.riskLevel)
        assertFalse(res.redactedPreview.contains("482910"))
        assertTrue(res.piiDetected.contains("OTP_OR_PIN"))
    }

    @Test
    fun recruitmentFeeTriggersHighRisk() {
        val res = RiskEngine.evaluateMessage(
            "I received a job offer asking for an advance registration fee.",
            LanguageCode.EN
        )
        assertTrue(res.riskLevel == RiskLevel.HIGH || res.riskLevel == RiskLevel.CRITICAL)
        assertEquals("RECRUITMENT_FRAUD", res.category)
    }
}
