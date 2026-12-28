package com.cybersaathi.app

import android.net.Uri
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.ocr.OcrBoundingBox
import com.cybersaathi.app.domain.ocr.OcrLanguage
import com.cybersaathi.app.domain.ocr.OcrResult
import com.cybersaathi.app.domain.ocr.OcrWord
import com.cybersaathi.app.features.assistant.LocalResponseEngine
import com.cybersaathi.app.features.privacycheck.RedactionExportValidator
import com.cybersaathi.app.features.privacycheck.RedactionHistoryManager
import com.cybersaathi.app.features.privacycheck.SensitiveRegionMapper
import com.cybersaathi.app.features.privacycheck.SuggestedRedactionRegion
import com.cybersaathi.app.features.sharesheet.IncomingContentParser
import com.cybersaathi.app.features.sharesheet.IncomingContentType
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BetaFeaturesTest {
    @Test
    fun incomingContentParserClassifiesTextUrlMixedAndEmpty() {
        val urlOnly = IncomingContentParser.parse("https://sbi-kyc.xyz/login", null)
        assertEquals(IncomingContentType.URL_ONLY, urlOnly.type)

        val mixed = IncomingContentParser.parse("Urgent verify now https://bit.ly/3abc", null)
        assertEquals(IncomingContentType.MIXED_TEXT_AND_URL, mixed.type)
        assertEquals("https://bit.ly/3abc", mixed.extractedUrl)

        val textOnly = IncomingContentParser.parse("Never share your OTP", null)
        assertEquals(IncomingContentType.TEXT_ONLY, textOnly.type)

        val empty = IncomingContentParser.parse("   ", null)
        assertEquals(IncomingContentType.EMPTY, empty.type)
    }

    @Test
    fun sensitiveRegionMapperFindsEmailUpiAndOtpCoordinates() {
        val ocr = OcrResult(
            fullText = "OTP 482910 user@okaxis test@example.com",
            words = listOf(
                OcrWord("OTP", OcrBoundingBox(10f, 10f, 40f, 30f)),
                OcrWord("482910", OcrBoundingBox(45f, 10f, 100f, 30f)),
                OcrWord("user@okaxis", OcrBoundingBox(10f, 40f, 120f, 60f)),
                OcrWord("test@example.com", OcrBoundingBox(10f, 70f, 160f, 90f)),
            ),
            imageWidth = 500,
            imageHeight = 500,
            language = OcrLanguage.ENGLISH,
            averageConfidence = 0.9f
        )
        val regions = SensitiveRegionMapper.detectRegions(ocr)
        assertEquals(3, regions.size)
        assertTrue(regions.any { it.label == "OTP/PIN" })
        assertTrue(regions.any { it.label == "UPI ID" })
        assertTrue(regions.any { it.label == "Email" })
    }

    @Test
    fun localAssistantProvidesOtpAndEmergencyGuidance() {
        val en = LocalResponseEngine.respond("What should I do after sharing an OTP?", LanguageCode.EN)
        assertTrue(en.contains("1930"))
        val ml = LocalResponseEngine.respond("OTP പങ്കിട്ടാൽ എന്ത് ചെയ്യണം?", LanguageCode.ML)
        assertTrue(ml.contains("1930"))
    }

    @Test
    fun redactionExportValidatorRejectsEmptyOrFailedExports() {
        val emptyRegions = RedactionExportValidator.validate(
            hasImage = true,
            isProcessing = false,
            hasProcessingError = false,
            regions = emptyList(),
            imageWidth = 500,
            imageHeight = 500
        )
        assertFalse(emptyRegions.isValid)

        val deselected = RedactionExportValidator.validate(
            hasImage = true,
            isProcessing = false,
            hasProcessingError = false,
            regions = listOf(
                SuggestedRedactionRegion("1", "OTP", OcrBoundingBox(0f, 0f, 10f, 10f), selected = false)
            ),
            imageWidth = 500,
            imageHeight = 500
        )
        assertFalse(deselected.isValid)

        val valid = RedactionExportValidator.validate(
            hasImage = true,
            isProcessing = false,
            hasProcessingError = false,
            regions = listOf(
                SuggestedRedactionRegion("1", "OTP", OcrBoundingBox(0f, 0f, 10f, 10f), selected = true)
            ),
            imageWidth = 500,
            imageHeight = 500
        )
        assertTrue(valid.isValid)
    }

    @Test
    fun redactionHistoryManagerSupportsUndoAndRedo() {
        val r1 = SuggestedRedactionRegion("1", "Manual", OcrBoundingBox(0f, 0f, 20f, 20f), selected = true)
        val manager = RedactionHistoryManager(emptyList())
        assertFalse(manager.canUndo)
        manager.applyChange(listOf(r1))
        assertTrue(manager.canUndo)
        assertEquals(1, manager.current.size)
        assertEquals(0, manager.undo().size)
        assertTrue(manager.canRedo)
        assertEquals(1, manager.redo().size)
    }

    @Test
    fun ocrModelManifestAndVerifierRejectInvalidModel() {
        val spec = com.cybersaathi.app.data.ocr.OcrModelManifest.MALAYALAM_4_1_0
        assertEquals(64, spec.expectedSha256.length)
        assertEquals(5_275_996L, spec.expectedBytes)

        val temp = kotlin.io.path.createTempFile("bad_mal", ".traineddata").toFile()
        try {
            temp.writeText("not a valid traineddata file")
            val res = com.cybersaathi.app.data.ocr.OcrModelVerifier.verifyChecksumAndSize(temp, spec)
            assertTrue(res.isFailure)
        } finally {
            temp.delete()
        }
    }
}
