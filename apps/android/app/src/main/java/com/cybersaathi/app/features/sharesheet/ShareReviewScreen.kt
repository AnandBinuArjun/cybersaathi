package com.cybersaathi.app.features.sharesheet

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode

@Composable
fun ShareReviewScreen(
    parsed: ParsedIncomingContent,
    language: LanguageCode,
    onCheckMessage: (String) -> Unit,
    onCheckWebsite: (String) -> Unit,
    onCheckScreenshot: () -> Unit,
    onCancel: () -> Unit
) {
    val isMl = language == LanguageCode.ML

    Column(
        modifier = Modifier.padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = if (isMl) "ഷെയർ ചെയ്ത ഉള്ളടക്കം പരിശോധിക്കുക" else "Review Shared Content",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )
        Text(
            text = if (isMl)
                "ഒന്നും സ്വയമേവ തുറക്കുകയോ സെർവറിലേക്ക് അയയ്ക്കുകയോ ചെയ്യുന്നില്ല. എങ്ങനെ പരിശോധിക്കണമെന്ന് തിരഞ്ഞെടുക്കുക."
            else
                "Nothing is opened or sent externally. Choose how you want CyberSaathi to inspect this locally.",
            fontSize = 13.sp
        )

        Card(
            colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = when (parsed.type) {
                        IncomingContentType.IMAGE -> if (isMl) "ചിത്രം / സ്ക്രീൻഷോട്ട്" else "Shared Screenshot / Image"
                        IncomingContentType.URL_ONLY -> if (isMl) "വെബ്സൈറ്റ് ലിങ്ക്" else "Shared Website Link"
                        IncomingContentType.MIXED_TEXT_AND_URL -> if (isMl) "സന്ദേശവും ലിങ്കും" else "Message + Website Link"
                        else -> if (isMl) "സന്ദേശം" else "Shared Message"
                    },
                    color = AquaMint,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp
                )
                parsed.text?.let {
                    Text(text = it.take(400), fontSize = 13.sp)
                }
                parsed.imageUri?.let {
                    Text(text = it.lastPathSegment ?: "image", fontSize = 13.sp)
                }
            }
        }

        when (parsed.type) {
            IncomingContentType.IMAGE -> {
                Button(
                    onClick = onCheckScreenshot,
                    colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isMl) "സ്ക്രീൻഷോട്ട് OCR പരിശോധന തുടങ്ങുക" else "Open in Screenshot OCR Review", fontWeight = FontWeight.Bold)
                }
            }
            IncomingContentType.URL_ONLY -> {
                Button(
                    onClick = { onCheckWebsite(parsed.extractedUrl ?: parsed.text.orEmpty()) },
                    colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isMl) "ലിങ്ക് സുരക്ഷാ പരിശോധന" else "Inspect Link Locally", fontWeight = FontWeight.Bold)
                }
            }
            IncomingContentType.MIXED_TEXT_AND_URL -> {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = { onCheckMessage(parsed.text.orEmpty()) },
                        colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(if (isMl) "സന്ദേശം പരിശോധിക്കുക" else "Check Full Message")
                    }
                    Button(
                        onClick = { onCheckWebsite(parsed.extractedUrl.orEmpty()) },
                        colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(if (isMl) "ലിങ്ക് മാത്രം" else "Inspect Link Only", fontWeight = FontWeight.Bold)
                    }
                }
            }
            IncomingContentType.TEXT_ONLY -> {
                Button(
                    onClick = { onCheckMessage(parsed.text.orEmpty()) },
                    colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isMl) "സന്ദേശം പരിശോധിക്കുക" else "Check Message Locally", fontWeight = FontWeight.Bold)
                }
            }
            IncomingContentType.EMPTY -> Unit
        }

        OutlinedButton(onClick = onCancel, modifier = Modifier.fillMaxWidth()) {
            Text(if (isMl) "റദ്ദാക്കുക" else "Cancel & Clear")
        }
    }
}
