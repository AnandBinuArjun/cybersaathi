package com.cybersaathi.app

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Rule
import org.junit.Test

class EmergencyNavigationTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun homeEmergencyButtonOpensEmergencyAssistanceDirectly() {
        val continueNodes = composeRule.onAllNodes(hasTestTag("onboarding_continue")).fetchSemanticsNodes()
        if (continueNodes.isNotEmpty()) {
            composeRule.onNodeWithTag("onboarding_continue").performClick()
        }
        composeRule.onNodeWithTag("home_emergency_button").performClick()
        composeRule.onNodeWithText("Emergency Response (Available Offline)", substring = true)
            .assertIsDisplayed()
    }
}
