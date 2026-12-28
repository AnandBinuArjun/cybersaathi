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
    val ivB64: String,
    val migrationPending: Boolean = false
)

/**
 * Local SQLite store containing ONLY AES-256-GCM encrypted assessment payloads and minimal operational metadata
 * (id and created_at_ms). Sensitive risk_level, category, summaries, notes, and resolution status stay encrypted.
 *
 * v4 Migration: Preserves legacy `resolved` flags by flagging `migration_pending = 1` instead of wiping them,
 * completing encryption of legacy metadata only after authorised vault unlock.
 */
class CyberSaathiDatabase(context: Context) : SQLiteOpenHelper(
    context,
    "cybersaathi_encrypted_vault.db",
    null,
    4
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
                iv_b64 TEXT NOT NULL,
                migration_pending INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 4) {
            db.beginTransaction()
            try {
                val hasCol = db.rawQuery("PRAGMA table_info(encrypted_assessments)", null).use { c ->
                    var found = false
                    while (c.moveToNext()) {
                        if (c.getString(1) == "migration_pending") found = true
                    }
                    found
                }
                if (!hasCol) {
                    db.execSQL("ALTER TABLE encrypted_assessments ADD COLUMN migration_pending INTEGER NOT NULL DEFAULT 0")
                }
                // Preserve legacy resolved/risk_level/category until authorised unlock migrates them into ciphertext
                db.execSQL(
                    """
                    UPDATE encrypted_assessments
                    SET migration_pending = 1
                    WHERE risk_level != 'ENCRYPTED' OR category != 'ENCRYPTED' OR resolved != 0
                    """.trimIndent()
                )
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
            put("migration_pending", if (record.migrationPending) 1 else 0)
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
            "SELECT id, created_at_ms, risk_level, category, resolved, ciphertext_b64, iv_b64, migration_pending FROM encrypted_assessments ORDER BY created_at_ms DESC",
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
                        ivB64 = cursor.getString(6),
                        migrationPending = cursor.getInt(7) == 1
                    )
                )
            }
        }
        return out
    }

    fun getById(id: String): EncryptedAssessmentRecord? {
        readableDatabase.rawQuery(
            "SELECT id, created_at_ms, risk_level, category, resolved, ciphertext_b64, iv_b64, migration_pending FROM encrypted_assessments WHERE id = ? LIMIT 1",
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
                ivB64 = cursor.getString(6),
                migrationPending = cursor.getInt(7) == 1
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
