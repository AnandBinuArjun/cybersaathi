package com.cybersaathi.app.features.privacycheck

import android.net.Uri

data class RedactionExportValidationResult(
    val isValid: Boolean,
    val errorMessageEn: String? = null,
    val errorMessageMl: String? = null
)

/**
 * Enforces that an image cannot be exported as sanitised unless at least one valid redaction region
 * is selected and OCR/decoding is complete for the active image.
 */
object RedactionExportValidator {
    fun validate(
        imageUri: Uri?,
        isProcessing: Boolean,
        hasProcessingError: Boolean,
        regions: List<SuggestedRedactionRegion>,
        imageWidth: Int,
        imageHeight: Int
    ): RedactionExportValidationResult = validate(
        hasImage = imageUri != null,
        isProcessing = isProcessing,
        hasProcessingError = hasProcessingError,
        regions = regions,
        imageWidth = imageWidth,
        imageHeight = imageHeight
    )

    fun validate(
        hasImage: Boolean,
        isProcessing: Boolean,
        hasProcessingError: Boolean,
        regions: List<SuggestedRedactionRegion>,
        imageWidth: Int,
        imageHeight: Int
    ): RedactionExportValidationResult {
        if (!hasImage) {
            return RedactionExportValidationResult(
                isValid = false,
                errorMessageEn = "Select a screenshot first.",
                errorMessageMl = "ആദ്യം ഒരു സ്ക്രീൻഷോട്ട് തിരഞ്ഞെടുക്കുക."
            )
        }
        if (isProcessing) {
            return RedactionExportValidationResult(
                isValid = false,
                errorMessageEn = "Wait for screenshot analysis to finish.",
                errorMessageMl = "സ്ക്രീൻഷോട്ട് പരിശോധന പൂർത്തിയാകുന്നത് വരെ കാത്തിരിക്കുക."
            )
        }
        if (hasProcessingError) {
            return RedactionExportValidationResult(
                isValid = false,
                errorMessageEn = "Cannot export because image processing failed.",
                errorMessageMl = "ചിത്രം പ്രോസസ്സ് ചെയ്യാൻ കഴിയാത്തതിനാൽ എക്സ്പോർട്ട് ചെയ്യാനാകില്ല."
            )
        }
        if (imageWidth <= 0 || imageHeight <= 0) {
            return RedactionExportValidationResult(
                isValid = false,
                errorMessageEn = "Invalid image dimensions for redaction.",
                errorMessageMl = "ചിത്രത്തിന്റെ അളവുകൾ സാധുവല്ല."
            )
        }
        val selectedCount = regions.count { it.selected }
        if (selectedCount == 0) {
            return RedactionExportValidationResult(
                isValid = false,
                errorMessageEn = "Select or draw at least one redaction box before exporting.",
                errorMessageMl = "എക്സ്പോർട്ട് ചെയ്യുന്നതിന് മുമ്പ് കുറഞ്ഞത് ഒരു ഭാഗമെങ്കിലും മറയ്ക്കുക."
            )
        }
        return RedactionExportValidationResult(isValid = true)
    }
}
