package com.cybersaathi.app.features.privacycheck

import android.graphics.Bitmap
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.ElevatedSurface
import com.cybersaathi.app.core.designsystem.KingfisherOrange
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.data.ocr.ImagePreprocessor
import com.cybersaathi.app.data.ocr.ImageValidator
import com.cybersaathi.app.data.ocr.LocalLanguageManager
import com.cybersaathi.app.data.ocr.OcrEngineFactory
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.ocr.OcrLanguage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

object LocalPiiRedactor {
    private val phoneRegex = Regex("(\\+?\\d[\\d\\s-]{7,13}\\d)")
    private val emailRegex = Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}")
    private val upiRegex = Regex("\\b[a-zA-Z0-9.\\-_]{2,}@[a-zA-Z]{2,}\\b")
    private val aadhaarRegex = Regex("\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\b")
    private val panRegex = Regex("\\b[A-Z]{5}\\d{4}[A-Z]\\b")
    private val otpRegex = Regex("(?i)\\b(otp|code|pin)\\s*[:\\-]?\\s*\\d{4,8}\\b")

    fun redact(input: String): Pair<String, Int> {
        var count = 0
        var out = input
        listOf(
            otpRegex to "[REDACTED_OTP]",
            aadhaarRegex to "[REDACTED_AADHAAR]",
            panRegex to "[REDACTED_PAN]",
            emailRegex to "[REDACTED_EMAIL]",
            upiRegex to "[REDACTED_UPI]",
            phoneRegex to "[REDACTED_PHONE]"
        ).forEach { (regex, token) ->
            val matches = regex.findAll(out).count()
            if (matches > 0) {
                count += matches
                out = regex.replace(out, token)
            }
        }
        return out to count
    }
}

@Composable
fun PrivacyCheckScreen(
    language: LanguageCode,
    initialImageUri: Uri? = null
) {
    val isMl = language == LanguageCode.ML
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val clipboard = LocalClipboardManager.current

    var mode by remember(initialImageUri) { mutableIntStateOf(if (initialImageUri != null) 1 else 0) }
    var rawText by remember { mutableStateOf("") }
    var redactedText by remember { mutableStateOf<String?>(null) }
    var detectedCount by remember { mutableStateOf(0) }

    // Screenshot Privacy Check state
    var imageUri by remember(initialImageUri) { mutableStateOf(initialImageUri) }
    var ocrLanguage by remember { mutableStateOf(OcrLanguage.ENGLISH) }
    var sourceBitmap by remember { mutableStateOf<Bitmap?>(null) }
    var isScanning by remember { mutableStateOf(false) }
    var ocrCompleted by remember { mutableStateOf(false) }
    val historyManager = remember { RedactionHistoryManager() }
    var regions by remember { mutableStateOf<List<SuggestedRedactionRegion>>(emptyList()) }
    var ocrWidth by remember { mutableIntStateOf(0) }
    var ocrHeight by remember { mutableIntStateOf(0) }
    var pendingExport by remember { mutableStateOf<ExportedRedactionResult?>(null) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val picker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            imageUri = uri
            sourceBitmap = null
            regions = emptyList()
            historyManager.reset(emptyList())
            pendingExport = null
            ocrCompleted = false
            errorMsg = null
        }
    }

    LaunchedEffect(imageUri, ocrLanguage) {
        val uri = imageUri ?: return@LaunchedEffect
        isScanning = true
        ocrCompleted = false
        pendingExport = null
        errorMsg = null

        val bmp = withContext(Dispatchers.IO) {
            val meta = ImageValidator.validate(context, uri).getOrNull() ?: return@withContext null
            ImagePreprocessor.decodeAndPrepare(
                context = context,
                uri = uri,
                sampleSize = meta.sampleSize,
                userRotationDegrees = 0,
                enhanceContrast = false
            )
        }
        sourceBitmap = bmp

        val engine = OcrEngineFactory.forLanguage(context.applicationContext, ocrLanguage)
        val ocr = engine.recognize(
            imageUriString = uri.toString(),
            rotationDegrees = 0,
            enhanceContrast = false,
            language = ocrLanguage
        )
        isScanning = false
        ocr.fold(
            onSuccess = { res ->
                ocrWidth = res.imageWidth
                ocrHeight = res.imageHeight
                val detected = SensitiveRegionMapper.detectRegions(res)
                historyManager.reset(detected)
                regions = detected
                ocrCompleted = true
            },
            onFailure = { err ->
                ocrWidth = 0
                ocrHeight = 0
                historyManager.reset(emptyList())
                regions = emptyList()
                errorMsg = err.message ?: "Failed to scan screenshot."
            }
        )
    }

    fun updateRegions(next: List<SuggestedRedactionRegion>) {
        historyManager.applyChange(next)
        regions = next
        pendingExport = null
    }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "സാഥി പ്രൈവസി ചെക്ക്" else "Saathi Privacy Check",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = mode == 0,
                onClick = { mode = 0 },
                label = { Text(if (isMl) "ടെക്സ്റ്റ്" else "Text Privacy Check") }
            )
            FilterChip(
                selected = mode == 1,
                onClick = { mode = 1 },
                label = { Text(if (isMl) "സ്ക്രീൻഷോട്ട് മറയ്ക്കൽ" else "Screenshot Privacy Check") }
            )
        }

        if (mode == 0) {
            Text(
                text = if (isMl)
                    "മറ്റുള്ളവരുമായി പങ്കിടുന്നതിന് മുമ്പ് സന്ദേശങ്ങളിലെ ഫോൺ നമ്പർ, OTP, UPI ID, ആധാർ എന്നിവ ഉപകരണത്തിൽ തന്നെ മറയ്ക്കുക."
                else
                    "Automatically redact phone numbers, OTPs, emails, UPI IDs, PAN, and Aadhaar numbers on-device before sharing.",
                fontSize = 14.sp
            )

            OutlinedTextField(
                value = rawText,
                onValueChange = {
                    rawText = it
                    redactedText = null
                },
                label = {
                    Text(if (isMl) "പരിശോധിക്കേണ്ട സന്ദേശം പേസ്റ്റ് ചെയ്യുക" else "Paste text to sanitise")
                },
                minLines = 4,
                modifier = Modifier.fillMaxWidth()
            )

            Button(
                onClick = {
                    val (sanitised, count) = LocalPiiRedactor.redact(rawText)
                    redactedText = sanitised
                    detectedCount = count
                },
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (isMl) "സ്വകാര്യ വിവരങ്ങൾ മറയ്ക്കുക" else "Detect & Redact Locally", fontWeight = FontWeight.Bold)
            }

            redactedText?.let { clean ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = if (isMl) "കണ്ടെത്തിയ സ്വകാര്യ വിവരങ്ങൾ: $detectedCount" else "Sensitive items redacted: $detectedCount",
                            color = AquaMint,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp
                        )
                        Text(text = clean, fontSize = 14.sp)
                        Button(
                            onClick = { clipboard.setText(AnnotatedString(clean)) },
                            colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy)
                        ) {
                            Text(if (isMl) "സുരക്ഷിത ടെക്സ്റ്റ് കോപ്പി ചെയ്യുക" else "Copy Sanitised Text", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        } else {
            Surface(color = ElevatedSurface, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = if (isMl)
                        "പങ്കിടുന്നതിന് മുമ്പ് ചിത്രം പരിശോധിക്കുക. സ്വയമേവയുള്ള കണ്ടെത്തലിൽ ചില സ്വകാര്യ വിവരങ്ങൾ വിട്ടുപോയേക്കാം."
                    else
                        "Review the image before sharing. Automatic detection may miss sensitive information.",
                    color = KingfisherOrange,
                    fontSize = 12.sp,
                    modifier = Modifier.padding(12.dp)
                )
            }

            Button(
                onClick = {
                    picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                },
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (isMl) "സ്ക്രീൻഷോട്ട് തിരഞ്ഞെടുക്കുക" else "Choose Screenshot to Redact", fontWeight = FontWeight.Bold)
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OcrLanguage.entries.forEach { lang ->
                    FilterChip(
                        selected = ocrLanguage == lang,
                        onClick = { ocrLanguage = lang },
                        label = { Text(if (isMl) lang.labelMl else lang.labelEn, fontSize = 11.sp) }
                    )
                }
            }
            LocalLanguageManager.statusMessage(ocrLanguage, isMl)?.let { note ->
                Text(text = note, color = KingfisherOrange, fontSize = 11.sp)
            }

            if (isScanning) {
                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            }

            errorMsg?.let { err ->
                Surface(color = CriticalWarning, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                    Text(text = err, color = MidnightNavy, fontSize = 12.sp, modifier = Modifier.padding(12.dp))
                }
            }

            sourceBitmap?.let { bmp ->
                Text(
                    text = if (isMl)
                        "വിരൽ കൊണ്ട് വരച്ച് സ്വകാര്യ ഭാഗങ്ങൾ മറയ്ക്കാം. തിരഞ്ഞെടുത്തവ: ${regions.count { it.selected }}"
                    else
                        "Drag on the image to draw manual redaction boxes. Selected regions: ${regions.count { it.selected }}",
                    color = AquaMint,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold
                )
                RedactionCanvas(
                    bitmap = bmp,
                    regions = regions,
                    coordWidth = if (ocrWidth > 0) ocrWidth else bmp.width,
                    coordHeight = if (ocrHeight > 0) ocrHeight else bmp.height,
                    onAddManualRegion = { box ->
                        val next = regions + SuggestedRedactionRegion(
                            id = "manual_${System.currentTimeMillis()}",
                            label = if (isMl) "സ്വയം മറച്ച ഭാഗം" else "Manual Box",
                            box = box,
                            selected = true,
                            isManual = true
                        )
                        updateRegions(next)
                    }
                )
            }

            if (ocrCompleted && regions.isEmpty()) {
                Surface(color = ElevatedSurface, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = if (isMl)
                            "സ്വകാര്യ വിവരങ്ങൾ സ്വയമേവ കണ്ടെത്തിയില്ല. ചിത്രം പരിശോധിച്ച് സ്വകാര്യ ഭാഗങ്ങൾ സ്വയം മറയ്ക്കുക."
                        else
                            "No sensitive information was automatically identified. Review the image and manually cover anything private.",
                        color = KingfisherOrange,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            if (regions.isNotEmpty()) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { updateRegions(regions.map { it.copy(selected = true) }) }) {
                        Text(if (isMl) "എല്ലാം" else "Select All", fontSize = 11.sp)
                    }
                    OutlinedButton(onClick = { updateRegions(regions.map { it.copy(selected = false) }) }) {
                        Text(if (isMl) "ഒഴിവാക്കുക" else "Deselect All", fontSize = 11.sp)
                    }
                    OutlinedButton(
                        enabled = historyManager.canUndo,
                        onClick = {
                            regions = historyManager.undo()
                            pendingExport = null
                        }
                    ) {
                        Text("Undo", fontSize = 11.sp)
                    }
                    OutlinedButton(
                        enabled = historyManager.canRedo,
                        onClick = {
                            regions = historyManager.redo()
                            pendingExport = null
                        }
                    ) {
                        Text("Redo", fontSize = 11.sp)
                    }
                }

                regions.forEach { region ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = ElevatedSurface),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Checkbox(
                                checked = region.selected,
                                onCheckedChange = { checked ->
                                    updateRegions(regions.map { if (it.id == region.id) it.copy(selected = checked) else it })
                                }
                            )
                            Text(text = region.label, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            val validation = RedactionExportValidator.validate(
                imageUri = imageUri,
                isProcessing = isScanning,
                hasProcessingError = errorMsg != null,
                regions = regions,
                imageWidth = if (ocrWidth > 0) ocrWidth else (sourceBitmap?.width ?: 0),
                imageHeight = if (ocrHeight > 0) ocrHeight else (sourceBitmap?.height ?: 0)
            )

            imageUri?.let { uri ->
                Button(
                    enabled = validation.isValid,
                    onClick = {
                        scope.launch {
                            val res = withContext(Dispatchers.IO) {
                                RedactionExporter.renderAndExport(
                                    context = context,
                                    sourceUri = uri,
                                    rotationDegrees = 0,
                                    regions = regions,
                                    ocrImageWidth = if (ocrWidth > 0) ocrWidth else (sourceBitmap?.width ?: 0),
                                    ocrImageHeight = if (ocrHeight > 0) ocrHeight else (sourceBitmap?.height ?: 0)
                                )
                            }
                            res.fold(
                                onSuccess = { exported -> pendingExport = exported },
                                onFailure = { err -> errorMsg = err.message ?: "Export failed." }
                            )
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        if (isMl) "പ്രിവ്യൂ കണ്ട് പങ്കിടുക" else "Preview Flattened Image (${regions.count { it.selected }})",
                        fontWeight = FontWeight.Bold
                    )
                }

                if (!validation.isValid && !isScanning) {
                    val reason = if (isMl) validation.errorMessageMl else validation.errorMessageEn
                    reason?.let {
                        Text(text = it, color = KingfisherOrange, fontSize = 12.sp)
                    }
                }
            }

            pendingExport?.let { exported ->
                RedactionPreviewCard(
                    flattenedBitmap = exported.previewBitmap,
                    selectedCount = regions.count { it.selected },
                    language = language,
                    onConfirmShare = {
                        RedactionExporter.shareSanitisedImage(context, exported.contentUri)
                    },
                    onCancel = { pendingExport = null }
                )
            }
        }
    }
}
