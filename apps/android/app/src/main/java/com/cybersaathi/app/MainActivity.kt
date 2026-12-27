package com.cybersaathi.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.cybersaathi.app.core.designsystem.CyberSaathiTheme
import com.cybersaathi.app.features.home.CyberSaathiAppRoot

class MainActivity : ComponentActivity() {
    private var sharedTextState by mutableStateOf<String?>(null)
    private var sharedImageUriState by mutableStateOf<Uri?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleIncomingIntent(intent)
        setContent {
            CyberSaathiTheme {
                CyberSaathiAppRoot(
                    sharedText = sharedTextState,
                    sharedImageUri = sharedImageUriState,
                    onClearShared = {
                        sharedTextState = null
                        sharedImageUriState = null
                    }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun handleIncomingIntent(intent: Intent?) {
        if (intent?.action != Intent.ACTION_SEND) return
        val type = intent.type ?: return
        if (type == "text/plain") {
            val text = intent.getStringExtra(Intent.EXTRA_TEXT)?.take(10_000)
            if (!text.isNullOrBlank()) {
                sharedTextState = text
                sharedImageUriState = null
            }
        } else if (type.startsWith("image/")) {
            @Suppress("DEPRECATION")
            val uri = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            if (uri != null) {
                sharedImageUriState = uri
            }
        }
    }
}
