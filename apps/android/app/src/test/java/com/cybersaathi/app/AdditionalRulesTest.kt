package com.cybersaathi.app

import com.cybersaathi.app.domain.detection.RiskEngine
import org.junit.Assert.assertTrue
import org.junit.Assert.assertFalse
import org.junit.Test

class AdditionalRulesTest {
    @Test fun distinguishesAccessRequestFromWarning() {
        val request = RiskEngine.evaluateMessage("Please grant me remote access now")
        val advice = RiskEngine.evaluateMessage("Never grant a caller remote access")
        assertTrue(request.indicators.any { it.type == "REMOTE_SUPPORT_REQUEST" })
        assertFalse(advice.indicators.any { it.type == "REMOTE_SUPPORT_REQUEST" })
    }

    @Test fun localInvestmentRequest() {
        val offer = RiskEngine.evaluateMessage("ഉറപ്പായ ലാഭം ലഭിക്കും")
        assertTrue(offer.indicators.any { it.type == "ADVANCE_OR_RETURN" })
    }
}
