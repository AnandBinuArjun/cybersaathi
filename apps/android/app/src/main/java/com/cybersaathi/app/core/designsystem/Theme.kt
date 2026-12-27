package com.cybersaathi.app.core.designsystem

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val ElectricBlue = Color(0xFF0757FF)
val AquaMint = Color(0xFF24EACB)
val KingfisherOrange = Color(0xFFFF8800)
val MidnightNavy = Color(0xFF050D20)
val DeepOcean = Color(0xFF0C1830)
val ElevatedSurface = Color(0xFF142442)
val ArcticWhite = Color(0xFFF8FAFF)
val SilverMist = Color(0xFFA5B4CC)
val CriticalWarning = Color(0xFFFF5263)

val LightBackground = Color(0xFFF7F9FE)
val LightSurface = Color(0xFFFFFFFF)
val LightTextPrimary = Color(0xFF08152D)
val LightTextSecondary = Color(0xFF485C78)

private val DarkColorScheme = darkColorScheme(
    primary = ElectricBlue,
    onPrimary = ArcticWhite,
    secondary = AquaMint,
    onSecondary = MidnightNavy,
    tertiary = KingfisherOrange,
    onTertiary = MidnightNavy,
    background = MidnightNavy,
    onBackground = ArcticWhite,
    surface = DeepOcean,
    onSurface = ArcticWhite,
    surfaceVariant = ElevatedSurface,
    onSurfaceVariant = SilverMist,
    error = CriticalWarning,
    onError = ArcticWhite,
)

private val LightColorScheme = lightColorScheme(
    primary = ElectricBlue,
    onPrimary = ArcticWhite,
    secondary = AquaMint,
    onSecondary = MidnightNavy,
    tertiary = KingfisherOrange,
    onTertiary = MidnightNavy,
    background = LightBackground,
    onBackground = LightTextPrimary,
    surface = LightSurface,
    onSurface = LightTextPrimary,
    surfaceVariant = Color(0xFFEDF3FF),
    onSurfaceVariant = LightTextSecondary,
    error = Color(0xFFB91C3B),
    onError = ArcticWhite,
)

@Composable
fun CyberSaathiTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    val colors = if (darkTheme) DarkColorScheme else LightColorScheme
    MaterialTheme(
        colorScheme = colors,
        content = content,
    )
}
