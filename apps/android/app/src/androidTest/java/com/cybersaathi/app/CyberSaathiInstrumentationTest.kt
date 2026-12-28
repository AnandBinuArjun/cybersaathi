package com.cybersaathi.app

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performScrollTo().performTextReplacement
import org.junit.Rule
import org.junit.Test

class CyberSaathiInstrumentationTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun onboardingEmergencyAndMessageFlowWorkEndToEnd() {
        // 1. Complete onboarding without account if shown
        val continueNodes = composeRule.onAllNodes(
            androidx.compose.ui.test.hasTestTag("onboarding_continue")
        ).fetchSemanticsNodes()
        if (continueNodes.isNotEmpty()) {
            composeRule.onNodeWithTag("onboarding_continue").performClick()
        }

        // 2. Home Emergency button navigates directly to Emergency Assistance
        composeRule.onNodeWithTag("home_emergency_button").performClick()
        composeRule.onNodeWithText("Emergency Response (Available Offline)", substring = true)
            .assertIsDisplayed()

        // 3. Navigate to Scan tab, test message assessment & stale result clearing
        composeRule.onNodeWithText("Scan").performClick()
        composeRule.onNodeWithText("Paste suspicious message, SMS, or WhatsApp text")
            .performTextInput("Please send me your OTP: 482910 immediately or your account will be blocked.")
        composeRule.onNodeWithText("Check for Scam").performScrollTo().performClick()
        composeRule.onNodeWithTag("assessment_risk").performScrollTo().assertIsDisplayed().assertTextEquals("Critical warning")

        // Toggle Malayalam explanation without re-running
        composeRule.onNodeWithText("Explain in Malayalam").performScrollTo().performClick()
        composeRule.onNodeWithTag("assessment_risk").performScrollTo().assertIsDisplayed().assertTextEquals("ഗുരുതരമായ മുന്നറിയിപ്പ്")

        // Switch back to English and edit input -> clears stale result
        composeRule.onNodeWithText("View in English").performScrollTo().performClick()
        composeRule.onNodeWithText("Paste suspicious message, SMS, or WhatsApp text")
            .performScrollTo().performTextReplacement("Hello friend")
        composeRule.onNodeWithTag("assessment_risk").assertDoesNotExist()
    }
}
