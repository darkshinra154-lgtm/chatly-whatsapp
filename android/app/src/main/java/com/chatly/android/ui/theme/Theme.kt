package com.chatly.android.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection

private val LightColors = lightColorScheme(
    primary = ChatlyTeal,
    onPrimary = androidx.compose.ui.graphics.Color.White,
    primaryContainer = ChatlyTealContainer,
    onPrimaryContainer = ChatlyOnTealContainer,
    secondary = ChatlyTealDark,
    onSecondary = androidx.compose.ui.graphics.Color.White,
    secondaryContainer = ChatlySurfaceContainer,
    onSecondaryContainer = ChatlyOnSurface,
    background = ChatlySurface,
    onBackground = ChatlyOnSurface,
    surface = ChatlySurface,
    onSurface = ChatlyOnSurface,
    surfaceVariant = ChatlySurfaceContainer,
    onSurfaceVariant = ChatlyOnSurface
)

private val DarkColors = darkColorScheme(
    primary = ChatlyTealContainer,
    onPrimary = ChatlyOnTealContainer,
    primaryContainer = ChatlyTealDark,
    onPrimaryContainer = ChatlyTealContainer,
    secondary = ChatlyTealContainer,
    onSecondary = ChatlyOnTealContainer,
    secondaryContainer = ChatlySurfaceContainerDark,
    onSecondaryContainer = ChatlyOnSurfaceDark,
    background = ChatlySurfaceDark,
    onBackground = ChatlyOnSurfaceDark,
    surface = ChatlySurfaceDark,
    onSurface = ChatlyOnSurfaceDark,
    surfaceVariant = ChatlySurfaceContainerDark,
    onSurfaceVariant = ChatlyOnSurfaceDark
)

@Composable
fun ChatlyTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        MaterialTheme(
            colorScheme = if (darkTheme) DarkColors else LightColors,
            typography = Typography(),
            content = content
        )
    }
}
