package com.cybersaathi.app

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import com.cybersaathi.app.features.safety.SafetyTools
import org.junit.Rule
import org.junit.Test

class SafetyToolsTest {
    @get:Rule val ui = createComposeRule()

    @Test fun paymentAdviceClearsWhenClosed() {
        ui.setContent {
            Column(Modifier.verticalScroll(rememberScrollState())) { SafetyTools(false) }
        }
        fun click(label: String) = ui.onNodeWithText(label).performScrollTo().performClick()
        click("Personal safety tools")
        click("Before you pay")
        click("I expect to receive money")
        val advice = "Do not enter a UPI PIN to receive money."
        ui.onNodeWithText(advice).assertExists()
        click("Clear and close")
        click("Personal safety tools")
        click("Before you pay")
        ui.onNodeWithText(advice).assertDoesNotExist()
    }
}
