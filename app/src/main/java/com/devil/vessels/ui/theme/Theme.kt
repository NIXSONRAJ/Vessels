package com.devil.vessels.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import com.devil.vessels.AppTheme

// --- THE ELITE COLOR PALETTE ---
val NobleBlack = Color(0xFF0A0A0A)
val DeepBlack = Color(0xFF000000)
val BloodRed = Color(0xFF880000)
val GhostWhite = Color(0xFFF5F5F5)

// SEPIA (Eye Protection)
val SepiaBackground = Color(0xFFF1E7D0)
val SepiaText = Color(0xFF4B3621)

private val DarkColorScheme = darkColorScheme(
    primary = BloodRed,
    secondary = BloodRed,
    background = NobleBlack,
    surface = DeepBlack,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = GhostWhite,
    onSurface = GhostWhite
)

private val LightColorScheme = lightColorScheme(
    primary = BloodRed,
    secondary = BloodRed,
    background = GhostWhite,
    surface = Color.White,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = NobleBlack,
    onSurface = NobleBlack
)

private val SepiaColorScheme = lightColorScheme(
    primary = BloodRed,
    secondary = BloodRed,
    background = SepiaBackground,
    surface = Color(0xFFE8DECA), // Slightly darker sepia for menus
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = SepiaText,
    onSurface = SepiaText
)

// --- PREMIUM TYPOGRAPHY ---
val AppTypography = Typography(
    // Used for UI elements, Menus, Buttons (Clean Sans-Serif)
    labelLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp,
        fontSize = 14.sp
    ),
    // Used for Chapter Titles
    headlineLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Black,
        fontSize = 32.sp
    ),
    // Used for Story Text (Cinematic Serif)
    bodyLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Normal,
        fontSize = 18.sp,
        lineHeight = 32.sp // Spacious premium line height
    )
)

@Composable
fun VesselsTheme(
    appTheme: AppTheme = AppTheme.DARK,
    content: @Composable () -> Unit
) {
    val colorScheme = when (appTheme) {
        AppTheme.DARK -> DarkColorScheme
        AppTheme.LIGHT -> LightColorScheme
        AppTheme.EYE_PROTECTION -> SepiaColorScheme
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = Color.Transparent.toArgb()
            window.navigationBarColor = Color.Transparent.toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = appTheme != AppTheme.DARK
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = AppTypography,
        content = content
    )
}