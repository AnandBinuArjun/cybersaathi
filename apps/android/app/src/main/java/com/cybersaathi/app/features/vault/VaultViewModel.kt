package com.cybersaathi.app.features.vault

import android.app.Application
import android.security.keystore.KeyPermanentlyInvalidatedException
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cybersaathi.app.data.repositories.AndroidVaultRepository
import com.cybersaathi.app.data.repositories.DecryptedVaultEntry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class VaultStatus {
    LOCKED,
    AUTHENTICATING,
    LOADING,
    UNLOCKED,
    EMPTY,
    STORAGE_ERROR,
    KEY_UNAVAILABLE,
    RECORD_ERROR
}

data class VaultUiState(
    val status: VaultStatus = VaultStatus.LOCKED,
    val entries: List<DecryptedVaultEntry> = emptyList(),
    val encryptedCount: Int = 0,
    val errorMessage: String? = null
)

/**
 * Manages encrypted vault loading, decryption, and state cleanup off the Compose rendering thread.
 */
class VaultViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = AndroidVaultRepository(application.applicationContext)
    private val _uiState = MutableStateFlow(VaultUiState(encryptedCount = repository.encryptedCount()))
    val uiState: StateFlow<VaultUiState> = _uiState.asStateFlow()

    private var loadJob: Job? = null

    fun refreshCount() {
        viewModelScope.launch(Dispatchers.IO) {
            val count = runCatching { repository.encryptedCount() }.getOrDefault(0)
            _uiState.update { it.copy(encryptedCount = count) }
        }
    }

    fun loadDecryptedVault() {
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            _uiState.update { it.copy(status = VaultStatus.LOADING, errorMessage = null) }
            val result = withContext(Dispatchers.IO) {
                repository.loadDecryptedEntries()
            }
            // Do not repopulate if locked while loading
            if (_uiState.value.status == VaultStatus.LOCKED) return@launch

            result.fold(
                onSuccess = { list ->
                    _uiState.update {
                        it.copy(
                            status = if (list.isEmpty()) VaultStatus.EMPTY else VaultStatus.UNLOCKED,
                            entries = list,
                            encryptedCount = list.size,
                            errorMessage = null
                        )
                    }
                },
                onFailure = { err ->
                    val status = when (err) {
                        is KeyPermanentlyInvalidatedException -> VaultStatus.KEY_UNAVAILABLE
                        is javax.crypto.AEADBadTagException -> VaultStatus.RECORD_ERROR
                        else -> VaultStatus.STORAGE_ERROR
                    }
                    val safeMsg = when (status) {
                        VaultStatus.KEY_UNAVAILABLE -> "Device security key is unavailable or invalidated."
                        VaultStatus.RECORD_ERROR -> "Encrypted record integrity check failed."
                        else -> "Unable to open encrypted vault storage."
                    }
                    _uiState.update {
                        it.copy(
                            status = status,
                            entries = emptyList(),
                            errorMessage = safeMsg
                        )
                    }
                }
            )
        }
    }

    fun lockNow() {
        loadJob?.cancel()
        _uiState.update {
            it.copy(
                status = VaultStatus.LOCKED,
                entries = emptyList(),
                errorMessage = null
            )
        }
    }

    fun toggleResolved(id: String, resolved: Boolean) {
        viewModelScope.launch(Dispatchers.IO) {
            repository.markResolved(id, resolved)
            loadDecryptedVault()
        }
    }

    fun deleteEntry(id: String) {
        viewModelScope.launch(Dispatchers.IO) {
            repository.deleteEntry(id)
            loadDecryptedVault()
        }
    }

    fun deleteAll() {
        viewModelScope.launch(Dispatchers.IO) {
            repository.deleteAll()
            _uiState.update {
                it.copy(
                    status = VaultStatus.EMPTY,
                    entries = emptyList(),
                    encryptedCount = 0,
                    errorMessage = null
                )
            }
        }
    }
}
