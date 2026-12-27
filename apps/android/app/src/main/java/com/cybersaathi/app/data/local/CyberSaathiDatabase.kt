package com.cybersaathi.app.data.local

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

data class EncryptedAssessmentRecord(
    val id: String,
    val createdAtEpochMs: Long,
    val riskLevel: String,
    val category: String,
    val resolved: Boolean,
    val ciphertextB64: String,
    val ivB64: String
)

/**
 * Local SQLite store containing ONLY AES-256-GCM encrypted assessment payloads and minimal operational metadata
 * (id and created_at_ms). Sensitive risk_level, category, summaries, notes, and resolution status stay encrypted.
 */
class CyberSaathiDatabase(context: Context) : SQLiteOpenHelper(
    context,
    "cybersaathi_encrypted_vault.db",
    null,
    3
) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS encrypted_assessments (
                id TEXT PRIMARY KEY,
                created_at_ms INTEGER NOT NULL,
                risk_level TEXT NOT NULL DEFAULT 'ENCRYPTED',
                category TEXT NOT NULL DEFAULT 'ENCRYPTED',
                resolved INTEGER NOT NULL DEFAULT 0,
                ciphertext_b64 TEXT NOT NULL,
                iv_b64 TEXT NOT NULL
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 3) {
            // Safely scrub legacy plaintext metadata columns while preserving encrypted ciphertext/iv rows
            db.beginTransaction()
            try {
                db.execSQL("UPDATE encrypted_assessments SET risk_level = 'ENCRYPTED', category = 'ENCRYPTED', resolved = 0")
                db.setTransactionSuccessful()
            } finally {
                db.endTransaction()
            }
        }
    }

    fun insertOrReplace(record: EncryptedAssessmentRecord) {
        val values = ContentValues().apply {
            put("id", record.id)
            put("created_at_ms", record.createdAtEpochMs)
            put("risk_level", record.riskLevel)
            put("category", record.category)
            put("resolved", if (record.resolved) 1 else 0)
            put("ciphertext_b64", record.ciphertextB64)
            put("iv_b64", record.ivB64)
        }
        writableDatabase.insertWithOnConflict(
            "encrypted_assessments",
            null,
            values,
            SQLiteDatabase.CONFLICT_REPLACE
        )
    }

    fun listAll(): List<EncryptedAssessmentRecord> {
        val out = mutableListOf<EncryptedAssessmentRecord>()
        readableDatabase.rawQuery(
            "SELECT id, created_at_ms, risk_level, category, resolved, ciphertext_b64, iv_b64 FROM encrypted_assessments ORDER BY created_at_ms DESC",
            null
        ).use { cursor ->
            while (cursor.moveToNext()) {
                out.add(
                    EncryptedAssessmentRecord(
                        id = cursor.getString(0),
                        createdAtEpochMs = cursor.getLong(1),
                        riskLevel = cursor.getString(2),
                        category = cursor.getString(3),
                        resolved = cursor.getInt(4) == 1,
                        ciphertextB64 = cursor.getString(5),
                        ivB64 = cursor.getString(6)
                    )
                )
            }
        }
        return out
    }

    fun markResolved(id: String, resolved: Boolean) {
        val values = ContentValues().apply { put("resolved", if (resolved) 1 else 0) }
        writableDatabase.update("encrypted_assessments", values, "id = ?", arrayOf(id))
    }

    fun getById(id: String): EncryptedAssessmentRecord? {
        readableDatabase.rawQuery(
            "SELECT id, created_at_ms, risk_level, category, resolved, ciphertext_b64, iv_b64 FROM encrypted_assessments WHERE id = ? LIMIT 1",
            arrayOf(id)
        ).use { cursor ->
            if (!cursor.moveToFirst()) return null
            return EncryptedAssessmentRecord(
                id = cursor.getString(0),
                createdAtEpochMs = cursor.getLong(1),
                riskLevel = cursor.getString(2),
                category = cursor.getString(3),
                resolved = cursor.getInt(4) == 1,
                ciphertextB64 = cursor.getString(5),
                ivB64 = cursor.getString(6)
            )
        }
    }

    fun deleteById(id: String) {
        writableDatabase.delete("encrypted_assessments", "id = ?", arrayOf(id))
    }

    fun deleteAll() {
        writableDatabase.delete("encrypted_assessments", null, null)
    }

    fun count(): Int {
        readableDatabase.rawQuery("SELECT COUNT(*) FROM encrypted_assessments", null).use { c ->
            return if (c.moveToFirst()) c.getInt(0) else 0
        }
    }
}
