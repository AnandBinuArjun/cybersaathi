package com.cybersaathi.app.features.sharesheet

import android.net.Uri

enum class IncomingContentType {
    TEXT_ONLY,
    URL_ONLY,
    MIXED_TEXT_AND_URL,
    IMAGE,
    EMPTY
}

data class ParsedIncomingContent(
    val type: IncomingContentType,
    val text: String? = null,
    val extractedUrl: String? = null,
    val imageUri: Uri? = null
)

/**
 * Classifies incoming Android Sharesheet payloads locally without opening links or fetching remote metadata.
 */
object IncomingContentParser {
    private val urlRegex = Regex("https?://[\\w\\-._~:/?#\\[\\]@!$&'()*+,;=%]+", RegexOption.IGNORE_CASE)

    fun parse(sharedText: String?, sharedImageUri: Uri?): ParsedIncomingContent {
        if (sharedImageUri != null) {
            return ParsedIncomingContent(type = IncomingContentType.IMAGE, imageUri = sharedImageUri)
        }
        val clean = sharedText?.trim()?.take(10_000) ?: ""
        if (clean.isBlank()) {
            return ParsedIncomingContent(type = IncomingContentType.EMPTY)
        }
        val urlMatch = urlRegex.find(clean)?.value
        return when {
            urlMatch != null && urlMatch == clean -> ParsedIncomingContent(
                type = IncomingContentType.URL_ONLY,
                text = clean,
                extractedUrl = urlMatch
            )
            urlMatch != null -> ParsedIncomingContent(
                type = IncomingContentType.MIXED_TEXT_AND_URL,
                text = clean,
                extractedUrl = urlMatch
            )
            else -> ParsedIncomingContent(
                type = IncomingContentType.TEXT_ONLY,
                text = clean
            )
        }
    }
}
