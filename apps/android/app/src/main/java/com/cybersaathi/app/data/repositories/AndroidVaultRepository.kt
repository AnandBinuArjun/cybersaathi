package com.cybersaathi.app.data.repositories

import android.content.Context
import com.cybersaathi.app.core.security.AndroidVaultManager
import com.cybersaathi.app.data.local.CyberSaathiDatabase
import com.cybersaathi.app.data.local.EncryptedAssessmentRecord
import com.cybersaathi.app.domain.models.AssessmentResult
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

@Serializable
data class VaultEntryPayload(
    val assessment: AssessmentResult,
    val note: String = "",
    val resolved: Boolean = false,
    val savedAtEpochMs: Long = System.currentTimeMillis()
)

data class DecryptedVaultEntry(
    val id: String,
    val createdAtEpochMs: Long,
    val resolved: Boolean,
    val payload: VaultEntryPayload
)

/**
 * Encrypts AssessmentResult + optional private note with Android Keystore AES-256-GCM before storing in SQLite.
 */
class AndroidVaultRepository(context: Context) {
    private val db = CyberSaathiDatabase(context.applicationContext)
    private val json = Json { ignoreUnknownKeys = true }

    fun saveAssessment(assessment: AssessmentResult, note: String = ""): Result<Unit> = runCatching {
        val now = System.currentTimeMillis()
        val payload = VaultEntryPayload(
            assessment = assessment,
            note = note,
            savedAtEpochMs = now
        )
        val plaintext = json.encodeToString(payload)
        val (ciphertext, iv) = AndroidVaultManager.encrypt(plaintext)
        db.insertOrReplace(
            EncryptedAssessmentRecord(
                id = assessment.id,
                createdAtEpochMs = now,
                riskLevel = "ENCRYPTED",
                category = "ENCRYPTED",
                resolved = false,
                ciphertextB64 = ciphertext,
                ivB64 = iv
            )
        )
    }

    fun loadDecryptedEntries(): Result<List<DecryptedVaultEntry>> = runCatching {
        db.listAll().map { rec ->
            val plaintext = AndroidVaultManager.decrypt(rec.ciphertextB64, rec.ivB64)
            val rawPayload = json.decodeFromString<VaultEntryPayload>(plaintext)
            val effectiveResolved = rawPayload.resolved || rec.resolved

            // Complete pending legacy v1-v3 metadata migration after authorised vault unlock
            if (rec.migrationPending || rec.resolved || rec.riskLevel != "ENCRYPTED" || rec.category != "ENCRYPTED") {
                val migratedPayload = rawPayload.copy(resolved = effectiveResolved)
                val (newCiphertext, newIv) = AndroidVaultManager.encrypt(json.encodeToString(migratedPayload))
                db.insertOrReplace(
                    rec.copy(
                        riskLevel = "ENCRYPTED",
                        category = "ENCRYPTED",
                        resolved = false,
                        ciphertextB64 = newCiphertext,
                        ivB64 = newIv,
                        migrationPending = false
                    )
                )
            }

            DecryptedVaultEntry(
                id = rec.id,
                createdAtEpochMs = rec.createdAtEpochMs,
                resolved = effectiveResolved,
                payload = rawPayload.copy(resolved = effectiveResolved)
            )
        }
    }

    fun markResolved(id: String, resolved: Boolean): Result<Unit> = runCatching {
        val existing = db.getById(id) ?: throw IllegalStateException("Vault record not found.")
        val plaintext = AndroidVaultManager.decrypt(existing.ciphertextB64, existing.ivB64)
        val updatedPayload = json.decodeFromString<VaultEntryPayload>(plaintext).copy(resolved = resolved)
        val (newCiphertext, newIv) = AndroidVaultManager.encrypt(json.encodeToString(updatedPayload))
        db.insertOrReplace(
            existing.copy(
                riskLevel = "ENCRYPTED",
                category = "ENCRYPTED",
                resolved = false,
                ciphertextB64 = newCiphertext,
                ivB64 = newIv
            )
        )
    }

    fun deleteEntry(id: String) = db.deleteById(id)

    fun deleteAll() = db.deleteAll()

    fun encryptedCount(): Int = db.count()
}
