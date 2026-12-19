package com.chatly.android

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.chatly.android.ui.auth.AuthScreen
import com.chatly.android.ui.calls.CallsScreen
import com.chatly.android.ui.chat.ChatScreen
import com.chatly.android.ui.chats.ChatsScreen
import com.chatly.android.ui.settings.SettingsScreen

@Composable
fun ChatlyNavHost(initialConversationId: String?) {
    val navController = rememberNavController()
    val context = LocalContext.current
    val session = remember {
        (context.applicationContext as ChatlyApp).container.session
    }
    val loggedIn = session.token != null
    val startDestination = when {
        loggedIn && !initialConversationId.isNullOrBlank() -> "chat/$initialConversationId"
        loggedIn -> "chats"
        else -> "auth"
    }
    val clearAndNavigate: (String) -> Unit = { route ->
        navController.navigate(route) {
            popUpTo(navController.graph.startDestinationId) { inclusive = true }
            launchSingleTop = true
        }
    }

    NavHost(navController = navController, startDestination = startDestination) {
        composable("auth") {
            AuthScreen(onAuthenticated = { clearAndNavigate("chats") })
        }
        composable("chats") {
            ChatsScreen(
                onOpenChat = { navController.navigate("chat/$it") },
                onOpenCalls = { navController.navigate("calls") },
                onOpenSettings = { navController.navigate("settings") }
            )
        }
        composable(
            route = "chat/{conversationId}",
            arguments = listOf(navArgument("conversationId") { type = NavType.StringType })
        ) { entry ->
            ChatScreen(
                conversationId = entry.arguments?.getString("conversationId") ?: "",
                onBack = { navController.popBackStack() }
            )
        }
        composable("calls") {
            CallsScreen(onBack = { navController.popBackStack() })
        }
        composable("settings") {
            SettingsScreen(
                onBack = { navController.popBackStack() },
                onLoggedOut = { clearAndNavigate("auth") }
            )
        }
    }
}
