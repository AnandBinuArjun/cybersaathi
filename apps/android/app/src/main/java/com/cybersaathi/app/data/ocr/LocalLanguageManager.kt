package com.cybersaathi.app.data.ocr

import com.cybersaathi.app.domain.ocr.OcrLanguage

/**
 * Tracks offline OCR language model capabilities honestly without claiming Malayalam script support
 * where only the bundled ML Kit Latin model is present.
 */
object LocalLanguageManager {
    fun isScriptAutomaticallyRecognised(language: OcrLanguage): Boolean = when (language) {
        OcrLanguage.ENGLISH -> true
        OcrLanguage.MALAYALAM -> false
        OcrLanguage.MIXED -> true
    }

    fun statusMessage(language: OcrLanguage, isMlUi: Boolean): String? = when (language) {
        OcrLanguage.ENGLISH -> null
        OcrLanguage.MALAYALAM -> if (isMlUi) {
            "ബണ്ടിൽ ചെയ്ത ഓഫ്‌ലൈൻ OCR ഇംഗ്ലീഷ്/മംഗ്ലീഷ് മാത്രമേ നേരിട്ട് വായിക്കൂ. മലയാളം അക്ഷരങ്ങൾക്ക് താഴെയുള്ള ബോക്സിൽ ടെക്സ്റ്റ് തിരുത്താം."
        } else {
            "Bundled offline ML Kit OCR recognises Latin script (English/Manglish). For Malayalam script, review or paste the text below—no cloud OCR is used."
        }
        OcrLanguage.MIXED -> if (isMlUi) {
            "ഇംഗ്ലീഷ് ഭാഗങ്ങൾ സ്വയമേവ വായിക്കും; മലയാളം ഭാഗങ്ങൾ ആവശ്യമെങ്കിൽ താഴെ തിരുത്തുക."
        } else {
            "English/Manglish text is recognised offline automatically; review or add any Malayalam lines below."
        }
    }
}
