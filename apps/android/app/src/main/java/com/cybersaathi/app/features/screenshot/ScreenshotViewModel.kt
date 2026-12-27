package com.cybersaathi.app.features.screenshot

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cybersaathi.app.data.ocr.OcrDownloadState
import com.cybersaathi.app.data.ocr.OcrEngineFactory
import com.cybersaathi.app.data.ocr.OcrModelInstaller
import com.cybersaathi.app.data.ocr.OcrModelManager
import com.cybersaathi.app.data.ocr.OcrModelStatus
import com.cybersaathi.app.domain.detection.RedactionEngine
import com.cybersaathi.app.domain.detection.RiskEngine
import com.cybersaathi.app.domain.models.AssessmentResult
import com.cybersaathi.app.domain.models.LanguageCode
import com.cybersaathi.app.domain.ocr.OcrLanguage
import com.cybersaathi.app.domain.ocr.OcrResult
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class ScreenshotUiState(
    val selectedUri: Uri? = null,
    val rotationDegrees: Int = 0,
    val enhanceContrast: Boolean = false,
    val ocrLanguage: OcrLanguage = OcrLanguage.ENGLISH,
    val isProcessing: Boolean = false,
    val ocrResult: OcrResult? = null,
    val editableText: String = "",
    val errorMessage: String? = null,
    val assessmentResult: AssessmentResult? = null,
    val malayalamModelStatus: OcrModelStatus? = null,
    val downloadState: OcrDownloadState = OcrDownloadState.Idle
)

class ScreenshotViewModel(application: Application) : AndroidViewModel(application) {
    private val appContext = application.applicationContext
    private val modelManager = OcrModelManager(appContext)
    private val modelInstaller = OcrModelInstaller(appContext)
    private val _uiState = MutableStateFlow(
        ScreenshotUiState(malayalamModelStatus = modelManager.getMalayalamModelStatus())
    )
    val uiState: StateFlow<ScreenshotUiState> = _uiState.asStateFlow()

    private var activeOcrJob: Job? = null
    private var activeDownloadJob: Job? = null

    fun refreshModelStatus() {
        _uiState.update { it.copy(malayalamModelStatus = modelManager.getMalayalamModelStatus()) }
    }

    fun downloadMalayalamModel() {
        activeDownloadJob?.cancel()
        activeDownloadJob = viewModelScope.launch {
            modelInstaller.downloadMalayalamModel().collect { dl ->
                _uiState.update {
                    it.copy(
                        downloadState = dl,
                        malayalamModelStatus = modelManager.getMalayalamModelStatus()
                    )
                }
            }
        }
    }

    fun deleteMalayalamModel() {
        modelManager.deleteMalayalamModel()
        _uiState.update {
            it.copy(
                malayalamModelStatus = modelManager.getMalayalamModelStatus(),
                downloadState = OcrDownloadState.Idle
            )
        }
    }

    fun selectImage(uri: Uri?) {
        activeOcrJob?.cancel()
        _uiState.update {
            it.copy(
                selectedUri = uri,
                rotationDegrees = 0,
                isProcessing = false,
                ocrResult = null,
                editableText = "",
                errorMessage = null,
                assessmentResult = null
            )
        }
    }

    fun rotate90() {
        _uiState.update {
            it.copy(
                rotationDegrees = (it.rotationDegrees + 90) % 360,
                ocrResult = null,
                assessmentResult = null
            )
        }
    }

    fun toggleEnhanceContrast() {
        _uiState.update {
            it.copy(enhanceContrast = !it.enhanceContrast)
        }
    }

    fun setOcrLanguage(lang: OcrLanguage) {
        _uiState.update { it.copy(ocrLanguage = lang) }
    }

    fun updateEditableText(text: String) {
        _uiState.update {
            it.copy(
                editableText = text,
                assessmentResult = null
            )
        }
    }

    fun runOcr() {
        val current = _uiState.value
        val uri = current.selectedUri ?: return
        activeOcrJob?.cancel()
        activeOcrJob = viewModelScope.launch {
            _uiState.update {
                it.copy(isProcessing = true, errorMessage = null, assessmentResult = null)
            }
            val engine = OcrEngineFactory.forLanguage(appContext, current.ocrLanguage)
            val result = engine.recognize(
                imageUriString = uri.toString(),
                rotationDegrees = current.rotationDegrees,
                enhanceContrast = current.enhanceContrast,
                language = current.ocrLanguage
            )
            result.fold(
                onSuccess = { ocr ->
                    _uiState.update {
                        it.copy(
                            isProcessing = false,
                            ocrResult = ocr,
                            editableText = ocr.fullText,
                            errorMessage = null
                        )
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(
                            isProcessing = false,
                            errorMessage = err.message ?: "Failed to read screenshot."
                        )
                    }
                }
            )
        }
    }

    fun analyseExtractedText(uiLanguage: LanguageCode) {
        val text = _uiState.value.editableText.trim()
        if (text.isBlank()) return
        val assessment = RiskEngine.evaluateMessage(text, uiLanguage)
        _uiState.update { it.copy(assessmentResult = assessment) }
    }

    fun maskedPreview(): String {
        val text = _uiState.value.editableText
        if (text.isBlank()) return ""
        return RedactionEngine.redact(text).first
    }

    fun clearAll() {
        activeOcrJob?.cancel()
        _uiState.value = ScreenshotUiState()
    }
}
