package com.cybersaathi.app.features.screenshot

import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.data.ocr.ImagePreprocessor
import com.cybersaathi.app.data.ocr.ImageValidator
import com.cybersaathi.app.data.ocr.LocalLanguageManager
import com.cybersaathi.app.data.ocr.OcrDownloadState
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.ocr.OcrLanguage
import com.cybersaathi.app.features.scanner.AssessmentResultCardView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@Composable
fun ScreenshotScreen(
    sharedImageUri: Uri?,
    language: LanguageCode,
    onToggleLanguage: () -> Unit,
    onClearShared: () -> Unit,
    onOpenEmergency: () -> Unit,
    onOpenPrivacyRedact: (Uri) -> Unit = {},
    screenshotViewModel: ScreenshotViewModel = viewModel()
) {
    val isMl = language == LanguageCode.ML
    val context = LocalContext.current
    val state by screenshotViewModel.uiState.collectAsState()

    LaunchedEffect(sharedImageUri) {
        if (sharedImageUri != null) {
            screenshotViewModel.selectImage(sharedImageUri)
        }
    }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            screenshotViewModel.selectImage(uri)
        }
    }

    var previewBitmap by remember { mutableStateOf<android.graphics.Bitmap?>(null) }

    LaunchedEffect(state.selectedUri, state.rotationDegrees, state.enhanceContrast) {
        val nextBitmap = withContext(Dispatchers.IO) {
            val uri = state.selectedUri ?: return@withContext null
            val meta = ImageValidator.validate(context, uri).getOrNull() ?: return@withContext null
            ImagePreprocessor.decodeAndPrepare(
                context = context,
                uri = uri,
                sampleSize = meta.sampleSize.coerceAtLeast(2),
                userRotationDegrees = state.rotationDegrees,
                enhanceContrast = state.enhanceContrast
            )
        }
        previewBitmap = nextBitmap
    }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "സ്ക്രീൻഷോട്ട് പരിശോധന (ഓഫ്‌ലൈൻ)" else "Screenshot Scam Check (On-Device)",
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp
        )
        Text(
            text = if (isMl)
                "സ്ക്രീൻഷോട്ടിലെ ടെക്സ്റ്റ് ഉപകരണത്തിൽ തന്നെ വായിച്ച് അപകടസാധ്യത പരിശോധിക്കുക. ചിത്രം സെർവറിലേക്ക് അയയ്ക്കില്ല."
            else
                "Extract text from screenshots locally on your device. Private screenshots never leave your phone.",
            fontSize = 13.sp
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = {
                    photoPicker.launch(
                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                    )
                },
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.weight(1f)
            ) {
                Text(if (isMl) "സ്ക്രീൻഷോട്ട് തിരഞ്ഞെടുക്കുക" else "Choose Screenshot", fontWeight = FontWeight.Bold)
            }
            if (state.selectedUri != null) {
                OutlinedButton(
                    onClick = {
                        screenshotViewModel.clearAll()
                        onClearShared()
                    }
                ) {
                    Text(if (isMl) "മായ്ക്കുക" else "Clear")
                }
            }
        }

        previewBitmap?.let { bmp ->
            Image(
                bitmap = bmp.asImageBitmap(),
                contentDescription = if (isMl) "തിരഞ്ഞെടുത്ത സ്ക്രീൻഷോട്ട്" else "Selected screenshot preview",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 260.dp)
                    .clip(RoundedCornerShape(14.dp))
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { screenshotViewModel.rotate90() }) {
                    Text(if (isMl) "90° തിരിക്കുക" else "Rotate 90°")
                }
                FilterChip(
                    selected = state.enhanceContrast,
                    onClick = { screenshotViewModel.toggleEnhanceContrast() },
                    label = { Text(if (isMl) "വ്യക്തത കൂട്ടുക" else "Enhance Contrast") }
                )
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OcrLanguage.entries.forEach { lang ->
                    FilterChip(
                        selected = state.ocrLanguage == lang,
                        onClick = { screenshotViewModel.setOcrLanguage(lang) },
                        label = { Text(if (isMl) lang.labelMl else lang.labelEn, fontSize = 11.sp) }
                    )
                }
            }

            LocalLanguageManager.statusMessage(state.ocrLanguage, isMl)?.let { note ->
                Surface(color = ElevatedSurface, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(text = note, color = KingfisherOrange, fontSize = 12.sp)
                        val malStatus = state.malayalamModelStatus
                        if (malStatus != null && !malStatus.isInstalled) {
                            when (val dl = state.downloadState) {
                                is OcrDownloadState.Downloading -> {
                                    LinearProgressIndicator(
                                        progress = { dl.progressPercent / 100f },
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Text(
                                        text = if (isMl) "ഡൗൺലോഡ് ചെയ്യുന്നു: ${dl.progressPercent}%" else "Downloading Malayalam OCR (~5.0 MB): ${dl.progressPercent}%",
                                        fontSize = 11.sp
                                    )
                                }
                                is OcrDownloadState.Verifying -> {
                                    LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                                    Text(
                                        text = if (isMl) "SHA-256 & എഞ്ചിൻ പരിശോധിക്കുന്നു..." else "Verifying checksum and engine...",
                                        fontSize = 11.sp
                                    )
                                }
                                else -> {
                                    OutlinedButton(onClick = { screenshotViewModel.downloadMalayalamModel() }) {
                                        Text(
                                            if (isMl) "മലയാളം OCR മോഡൽ ഡൗൺലോഡ് ചെയ്യുക (~4.2 MB)" else "Download Malayalam OCR (~4.2 MB)",
                                            fontSize = 11.sp
                                        )
                                    }
                                    if (dl is OcrDownloadState.Failed) {
                                        Text(text = dl.reason, color = CriticalWarning, fontSize = 11.sp)
                                    }
                                }
                            }
                        } else if (malStatus?.isInstalled == true) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    text = if (isMl) "മലയാളം OCR തയ്യാറാണ് (v${malStatus.version})" else "Malayalam OCR installed (v${malStatus.version})",
                                    color = AquaMint,
                                    fontSize = 11.sp
                                )
                                OutlinedButton(onClick = { screenshotViewModel.deleteMalayalamModel() }) {
                                    Text(if (isMl) "നീക്കം ചെയ്യുക" else "Remove Model", fontSize = 10.sp)
                                }
                            }
                        }
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = { screenshotViewModel.runOcr() },
                    enabled = !state.isProcessing,
                    colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = if (isMl) "ടെക്സ്റ്റ് വായിക്കുക (OCR)" else "Extract Text Locally",
                        fontWeight = FontWeight.Bold
                    )
                }
                state.selectedUri?.let { uri ->
                    OutlinedButton(onClick = { onOpenPrivacyRedact(uri) }) {
                        Text(if (isMl) "മറയ്ക്കുക" else "Redact PII")
                    }
                }
            }
        }

        if (state.isProcessing) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
        }

        state.errorMessage?.let { err ->
            Surface(color = CriticalWarning, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                Text(text = err, color = MidnightNavy, fontSize = 13.sp, modifier = Modifier.padding(12.dp))
            }
        }

        if (state.ocrResult != null || state.editableText.isNotBlank()) {
            state.ocrResult?.averageConfidence?.let { conf ->
                Text(
                    text = if (isMl) "OCR കൃത്യത: ${(conf * 100).toInt()}%" else "OCR confidence: ${(conf * 100).toInt()}%",
                    color = AquaMint,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }

            OutlinedTextField(
                value = state.editableText,
                onValueChange = { screenshotViewModel.updateEditableText(it) },
                label = {
                    Text(if (isMl) "വായിച്ചെടുത്ത ടെക്സ്റ്റ് (ആവശ്യമെങ്കിൽ തിരുത്തുക)" else "Extracted text (review or edit before checking)")
                },
                minLines = 4,
                modifier = Modifier.fillMaxWidth()
            )

            val masked = screenshotViewModel.maskedPreview()
            if (masked.isNotBlank()) {
                Card(colors = CardDefaults.cardColors(containerColor = ElevatedSurface), shape = RoundedCornerShape(12.dp)) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = if (isMl) "സ്വകാര്യ വിവരങ്ങൾ മറച്ച പ്രിവ്യൂ:" else "Sensitive-info masked preview:",
                            color = AquaMint,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(text = masked, fontSize = 12.sp)
                    }
                }
            }

            Button(
                onClick = { screenshotViewModel.analyseExtractedText(language) },
                enabled = state.editableText.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (isMl) "തട്ടിപ്പ് പരിശോധിക്കുക" else "Check Extracted Text", fontWeight = FontWeight.Bold)
            }
        }

        state.assessmentResult?.let { res ->
            AssessmentResultCardView(
                result = res,
                displayLanguage = language,
                onToggleLanguage = onToggleLanguage,
                onOpenEmergency = onOpenEmergency
            )
        }
    }
}
