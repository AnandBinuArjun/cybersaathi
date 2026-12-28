package com.cybersaathi.app

import android.database.sqlite.SQLiteDatabase
import androidx.test.platform.app.InstrumentationRegistry
import com.cybersaathi.app.data.local.CyberSaathiDatabase
import com.cybersaathi.app.features.safety.FamilyPacket
import org.junit.Assert.*
import org.junit.Test

class ReleaseChecksTest {
    @Test fun familyInterop() {
        val key = "BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc"
        val packet = "CwsLCwsLCwsLCwsL.VorGE91NR0EPAhlBeteRdx1sVuUDTmtTSsU4L-1a-qyeBqEqU97zTyl_dBDIdQ2GECZNMw1sXSAY9p2SO2V5Nylfh4fN_-eKy-077hk"
        val now = 1859999999999L
        assertEquals("Example മലയാളം", FamilyPacket.open(packet, key, now))
        assertTrue(runCatching { FamilyPacket.open(packet, key, now + 1) }.isFailure)
        val (message, secret) = FamilyPacket.seal("request")
        assertEquals("request", FamilyPacket.open(message, secret))
        assertTrue(runCatching { FamilyPacket.open(message, key) }.isFailure)
    }

    @Test fun preservesPendingLegacyState() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        CyberSaathiDatabase(context).use { helper ->
            for (version in 1..3) SQLiteDatabase.create(null as SQLiteDatabase.CursorFactory?).use { db ->
                db.execSQL("CREATE TABLE encrypted_assessments (id TEXT PRIMARY KEY, created_at_ms INTEGER, risk_level TEXT, category TEXT, resolved INTEGER, ciphertext_b64 TEXT, iv_b64 TEXT)")
                db.execSQL("INSERT INTO encrypted_assessments VALUES ('a',1,'HIGH','test',1,'fixture','iv')")
                db.execSQL("INSERT INTO encrypted_assessments VALUES ('b',2,'ENCRYPTED','ENCRYPTED',0,'fixture2','iv2')")
                repeat(2) { helper.onUpgrade(db, version, 4) }
                db.rawQuery("SELECT resolved, migration_pending, ciphertext_b64 FROM encrypted_assessments ORDER BY id", null).use { rows ->
                    assertTrue(rows.moveToFirst())
                    assertEquals(1, rows.getInt(0))
                    assertEquals(1, rows.getInt(1))
                    assertEquals("fixture", rows.getString(2))
                    assertTrue(rows.moveToNext())
                    assertEquals(0, rows.getInt(1))
                    assertEquals("fixture2", rows.getString(2))
                }
            }
        }
    }
}
