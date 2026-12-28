package com.cybersaathi.app.features.safety

import org.junit.Assert.assertEquals
import org.junit.Test

class SignalsTest {
    private val rules = listOf(listOf("act now"), listOf("ഒടിപി അയ", "otp ayakku"))

    @Test fun preservesLineOrder() {
        assertEquals(listOf(1 to 0, 2 to 1, 3 to 1),
            findSignals("hello\r\nACT  NOW\nഒടിപി അയക്കൂ\notp ayakku", rules))
    }

    @Test fun quietHoursSpanMidnight() {
        assertEquals(listOf(true, false, false, true), listOf(7, 8, 19, 20).map(::isQuiet))
    }

    @Test fun boundedResults() {
        assertEquals(20, findSignals("act now\n".repeat(100), rules).size)
        assertEquals(0, findSignals("hello", rules).size)
    }
}
