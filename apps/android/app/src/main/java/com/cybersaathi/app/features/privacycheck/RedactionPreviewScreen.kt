package com.cybersaathi.app.features.privacycheck

import android.graphics.Bitmap
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.models.LanguageCode

/**
 * Displays the flattened exported PNG preview and requires explicit user confirmation
 * before opening the Android Sharesheet.
 */
@Composable
fun RedactionPreviewCard(
    flattenedBitmap: Bitmap,
    selectedCount: Int,
    language: LanguageCode,
    onConfirmShare: () -> Unit,
    onCancel: () -> Unit
) {
    val isMl = language == LanguageCode.ML
    Card(
        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(
                text = if (isMl) "അന്തിമ പ്രിവ്യൂ ($selectedCount ഭാഗങ്ങൾ മറച്ചു)" else "Final Flattened Preview ($selectedCount region(s) covered)",
                color = AquaMint,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp
            )
            Image(
                bitmap = flattenedBitmap.asImageBitmap(),
                contentDescription = if (isMl) "മറച്ച ചിത്രത്തിന്റെ പ്രിവ്യൂ" else "Flattened redacted preview",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 260.dp)
                    .clip(RoundedCornerShape(12.dp))
            )
            Text(
                text = if (isMl)
                    "പങ്കിടുന്നതിന് മുമ്പ് ചിത്രം പരിശോധിക്കുക. സ്വയമേവയുള്ള കണ്ടെത്തലിൽ ചില സ്വകാര്യ വിവരങ്ങൾ വിട്ടുപോയേക്കാം."
                else
                    "Review the image before sharing. Automatic detection may miss sensitive information.",
                fontSize = 12.sp
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(onClick = onCancel, modifier = Modifier.weight(1f)) {
                    Text(if (isMl) "റദ്ദാക്കുക" else "Cancel")
                }
                Button(
                    onClick = onConfirmShare,
                    colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                    modifier = Modifier.weight(2f)
                ) {
                    Text(if (isMl) "സ്ഥിരീകരിച്ച് പങ്കിടുക" else "Confirm & Share PNG", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
