package com.cybersaathi.app.features.qr

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.cybersaathi.app.core.designsystem.AquaMint
import com.cybersaathi.app.core.designsystem.CriticalWarning
import com.cybersaathi.app.core.designsystem.ElectricBlue
import com.cybersaathi.app.core.designsystem.MidnightNavy
import com.cybersaathi.app.domain.detection.UrlAnalyser
import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.features.scanner.AssessmentResultCardView
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.Executors

@androidx.annotation.OptIn(androidx.camera.core.ExperimentalGetImage::class)
@Composable
fun QrAndUrlScreen(
    language: LanguageCode,
    initialPayload: String? = null,
    onToggleLanguage: () -> Unit,
    onOpenEmergency: () -> Unit,
    onSaveToVault: ((AssessmentResult) -> Unit)? = null,
    onOpenExplain: ((AssessmentResult) -> Unit)? = null,
    onOpenFollowUp: (() -> Unit)? = null,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val clipboard = LocalClipboardManager.current
    val isMl = language == LanguageCode.ML

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }
    var cameraActive by remember { mutableStateOf(false) }
    var torchEnabled by remember { mutableStateOf(false) }
    var boundCamera by remember { mutableStateOf<Camera?>(null) }
    var payloadInput by remember(initialPayload) { mutableStateOf(initialPayload ?: "") }
    var result by remember(initialPayload) {
        mutableStateOf(
            if (!initialPayload.isNullOrBlank()) UrlAnalyser.evaluateUrl(initialPayload, language) else null
        )
    }
    var qrStatusError by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(torchEnabled, boundCamera) {
        boundCamera?.cameraControl?.enableTorch(torchEnabled)
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPermission = granted
        if (granted) cameraActive = true
    }

    val galleryPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            qrStatusError = null
            runCatching { InputImage.fromFilePath(context, uri) }.onSuccess { inputImg ->
                val scanner = BarcodeScanning.getClient()
                scanner.process(inputImg)
                    .addOnSuccessListener { barcodes ->
                        val raw = barcodes.firstOrNull()?.rawValue
                        if (!raw.isNullOrBlank()) {
                            payloadInput = raw
                            result = UrlAnalyser.evaluateUrl(raw, language)
                        } else {
                            qrStatusError = if (isMl) "ചിത്രത്തിൽ QR കോഡ് കണ്ടെത്തിയില്ല." else "No QR code detected in the selected image."
                        }
                    }
                    .addOnFailureListener {
                        qrStatusError = if (isMl) "QR കോഡ് വായിക്കാൻ കഴിഞ്ഞില്ല." else "Failed to decode QR code from image."
                    }
                    .addOnCompleteListener { scanner.close() }
            }.onFailure {
                qrStatusError = if (isMl) "ചിത്രം തുറക്കാൻ കഴിഞ്ഞില്ല." else "Unable to read selected image."
            }
        }
    }

    Column(
        modifier = Modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (isMl) "വെബ്സൈറ്റും QR കോഡും പരിശോധിക്കുക" else "Check Website or QR Code",
            fontWeight = FontWeight.Bold,
            fontSize = 22.sp
        )
        Text(
            text = if (isMl)
                "ലിങ്കുകളോ QR കോഡുകളോ തുറക്കുന്നതിന് മുമ്പ് ഉപകരണത്തിൽ തന്നെ സുരക്ഷാ പരിശോധന നടത്തുക."
            else
                "Inspect links and QR payloads locally before opening them or paying.",
            fontSize = 14.sp
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = {
                    if (hasCameraPermission) {
                        cameraActive = !cameraActive
                        if (!cameraActive) torchEnabled = false
                    } else {
                        permissionLauncher.launch(Manifest.permission.CAMERA)
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = AquaMint, contentColor = MidnightNavy),
                modifier = Modifier.weight(1f)
            ) {
                Text(
                    text = when {
                        cameraActive && isMl -> "ക്യാമറ നിർത്തുക"
                        cameraActive -> "Close Camera"
                        isMl -> "ക്യാമറ QR"
                        else -> "Scan QR"
                    },
                    fontWeight = FontWeight.Bold
                )
            }
            OutlinedButton(
                onClick = {
                    galleryPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                },
                modifier = Modifier.weight(1f)
            ) {
                Text(if (isMl) "ഗാലറിയിൽ നിന്ന് QR" else "QR from Gallery")
            }
        }

        if (cameraActive && hasCameraPermission) {
            val executor = remember { Executors.newSingleThreadExecutor() }
            val scanner = remember { BarcodeScanning.getClient() }

            DisposableEffect(Unit) {
                onDispose {
                    torchEnabled = false
                    boundCamera = null
                    scanner.close()
                    executor.shutdown()
                }
            }

            OutlinedButton(onClick = { torchEnabled = !torchEnabled }) {
                Text(
                    if (torchEnabled) (if (isMl) "ഫ്ലാഷ് ഓഫ് ചെയ്യുക" else "Torch Off")
                    else (if (isMl) "ഫ്ലാഷ് ഓൺ ചെയ്യുക" else "Torch On")
                )
            }

            AndroidView(
                factory = { ctx ->
                    val previewView = PreviewView(ctx)
                    val cameraProviderFuture = ProcessCameraProvider.getInstance(ctx)
                    cameraProviderFuture.addListener({
                        val cameraProvider = cameraProviderFuture.get()
                        val preview = Preview.Builder().build().also {
                            it.surfaceProvider = previewView.surfaceProvider
                        }
                        val analysis = ImageAnalysis.Builder()
                            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                            .build()
                        analysis.setAnalyzer(executor) { imageProxy ->
                            val mediaImage = imageProxy.image
                            if (mediaImage != null) {
                                val image = InputImage.fromMediaImage(
                                    mediaImage,
                                    imageProxy.imageInfo.rotationDegrees
                                )
                                scanner.process(image)
                                    .addOnSuccessListener { barcodes ->
                                        val raw = barcodes.firstOrNull()?.rawValue
                                        if (!raw.isNullOrBlank()) {
                                            payloadInput = raw
                                            result = UrlAnalyser.evaluateUrl(raw, language)
                                            cameraActive = false
                                            torchEnabled = false
                                        }
                                    }
                                    .addOnCompleteListener { imageProxy.close() }
                            } else {
                                imageProxy.close()
                            }
                        }
                        runCatching {
                            cameraProvider.unbindAll()
                            boundCamera = cameraProvider.bindToLifecycle(
                                lifecycleOwner,
                                CameraSelector.DEFAULT_BACK_CAMERA,
                                preview,
                                analysis
                            )
                        }
                    }, ContextCompat.getMainExecutor(ctx))
                    previewView
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(240.dp)
                    .clip(RoundedCornerShape(16.dp))
            )
        }

        qrStatusError?.let { err ->
            Surface(color = CriticalWarning, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                Text(text = err, color = MidnightNavy, fontSize = 12.sp, modifier = Modifier.padding(12.dp))
            }
        }

        OutlinedTextField(
            value = payloadInput,
            onValueChange = {
                payloadInput = it
                result = null
                qrStatusError = null
            },
            label = {
                Text(if (isMl) "വെബ്സൈറ്റ് ലിങ്ക് അല്ലെങ്കിൽ QR ഉള്ളടക്കം" else "Website URL or QR payload")
            },
            minLines = 2,
            modifier = Modifier.fillMaxWidth()
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = { result = UrlAnalyser.evaluateUrl(payloadInput, language) },
                colors = ButtonDefaults.buttonColors(containerColor = ElectricBlue),
                modifier = Modifier.weight(2f)
            ) {
                Text(
                    text = if (isMl) "ലിങ്ക് പരിശോധിക്കുക" else "Inspect Link Locally",
                    fontWeight = FontWeight.Bold
                )
            }
            if (payloadInput.isNotBlank()) {
                OutlinedButton(
                    onClick = {
                        payloadInput = ""
                        result = null
                        qrStatusError = null
                    },
                    modifier = Modifier.weight(1f)
                ) {
                    Text(if (isMl) "മായ്ക്കുക" else "Clear")
                }
            }
        }

        if (payloadInput.isNotBlank()) {
            OutlinedButton(
                onClick = { clipboard.setText(AnnotatedString(payloadInput)) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (isMl) "ലക്ഷ്യസ്ഥാനം കോപ്പി ചെയ്യുക" else "Copy Destination Preview")
            }
        }

        result?.let { res ->
            AssessmentResultCardView(
                result = res,
                displayLanguage = language,
                onToggleLanguage = onToggleLanguage,
                onOpenEmergency = onOpenEmergency,
                onSaveToVault = onSaveToVault,
                onOpenExplain = onOpenExplain,
                onOpenFollowUp = onOpenFollowUp
            )
        }
    }
}
