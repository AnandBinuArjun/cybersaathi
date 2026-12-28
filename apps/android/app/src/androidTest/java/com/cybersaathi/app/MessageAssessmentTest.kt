package com.cybersaathi.app

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performScrollTo().performTextReplacement
import org.junit.Rule
import org.junit.Test

class MessageAssessmentTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun editingInputClearsStaleAssessmentResult() {
        val continueNodes = composeRule.onAllNodes(hasTestTag("onboarding_continue")).fetchSemanticsNodes()
        if (continueNodes.isNotEmpty()) {
            composeRule.onNodeWithTag("onboarding_continue").performClick()
        }
        composeRule.onNodeWithText("Scan").performClick()
        composeRule.onNodeWithText("Paste suspicious message, SMS, or WhatsApp text")
            .performTextInput("Please send me your OTP: 482910 immediately or your account will be blocked.")
        composeRule.onNodeWithText("Check for Scam").performScrollTo().performClick()
        composeRule.onNodeWithTag("assessment_risk").performScrollTo().assertIsDisplayed().assertTextEquals("Critical warning")

        composeRule.onNodeWithText("Paste suspicious message, SMS, or WhatsApp text")
            .performScrollTo().performTextReplacement("I completed my interview today.")
        composeRule.onNodeWithTag("assessment_risk").assertDoesNotExist()
    }
}
