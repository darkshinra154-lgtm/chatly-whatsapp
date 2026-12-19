package com.chatly.android.data.remote

import android.content.ContentResolver
import android.content.Context
import android.database.Cursor
import android.net.Uri
import android.provider.OpenableColumns
import com.chatly.android.data.local.SessionStore
import okhttp3.MultipartBody
import java.util.UUID

class ChatlyRepository(
    private val api: ChatlyApi,
    private val session: SessionStore
) {
    suspend fun login(identifier: String, password: String): User {
        val response = api.login(
            mapOf("identifier" to identifier.trim(), "password" to password)
        )
        val token = response.token ?: error("Missing authentication token")
        session.saveSession(token, response.user)
        return response.user
    }

    suspend fun register(
        name: String,
        email: String,
        phone: String,
        password: String,
        confirmPassword: String
    ): User {
        val response = api.register(
            mapOf(
                "name" to name.trim(),
                "email" to email.trim(),
                "phone" to phone.trim(),
                "password" to password,
                "confirmPassword" to confirmPassword
            )
        )
        val token = response.token ?: error("Missing authentication token")
        session.saveSession(token, response.user)
        return response.user
    }

    suspend fun logout() {
        try {
            api.logout()
        } finally {
            session.clear()
        }
    }

    suspend fun me(): User = api.me().user.also(session::saveUser)

    suspend fun updateProfile(name: String, about: String): User =
        api.updateMe(mapOf("name" to name.trim(), "about" to about.trim())).user.also(session::saveUser)

    suspend fun updatePreferences(theme: String): User =
        api.updatePreferences(mapOf("theme" to theme)).user.also(session::saveUser)

    suspend fun searchUsers(query: String): List<User> = api.searchUsers(query.trim()).users

    suspend fun conversations(): List<Conversation> = api.conversations().conversations

    suspend fun conversation(id: String): Conversation = api.conversation(id).conversation

    suspend fun openPrivate(userId: String): Conversation = api.openPrivate(mapOf("userId" to userId)).conversation

    suspend fun createGroup(
        name: String,
        description: String,
        participantIds: List<String>
    ): Conversation = api.createGroup(
        mapOf(
            "name" to name.trim(),
            "description" to description.trim(),
            "participantIds" to participantIds
        )
    ).conversation

    suspend fun leaveGroup(id: String) {
        api.leaveGroup(id)
    }

    suspend fun messages(conversationId: String, before: String? = null): MessagesResponse =
        api.messages(conversationId, before = before)

    suspend fun sendText(conversationId: String, text: String, clientId: String): Message {
        val cleanText = text.trim()
        require(cleanText.isNotEmpty()) { "Message cannot be empty" }
        return api.sendMessage(
            mapOf(
                "conversationId" to conversationId,
                "type" to "text",
                "text" to cleanText,
                "clientId" to clientId
            )
        ).message
    }

    suspend fun sendMedia(
        context: Context,
        conversationId: String,
        uri: Uri,
        clientId: String
    ): Message {
        val resolver = context.contentResolver
        val mimeType = resolver.getType(uri) ?: "application/octet-stream"
        val fileName = resolver.displayName(uri)
        val type = when {
            mimeType.startsWith("image/") -> "image"
            mimeType.startsWith("video/") -> "video"
            mimeType.startsWith("audio/") -> "audio"
            else -> "document"
        }
        val body = ContentUriRequestBody(resolver, uri, mimeType)
        val part = MultipartBody.Part.createFormData("file", fileName, body)
        val upload = api.upload(part)
        return api.sendMessage(
            mapOf(
                "conversationId" to conversationId,
                "type" to type,
                "mediaToken" to upload.mediaToken,
                "clientId" to clientId
            )
        ).message
    }

    suspend fun editMessage(id: String, text: String) = api.editMessage(id, mapOf("text" to text.trim()))

    suspend fun deleteMessage(id: String, scope: String) = api.deleteMessage(id, scope)

    suspend fun react(id: String, emoji: String) = api.react(id, mapOf("emoji" to emoji))

    suspend fun star(id: String) = api.star(id)

    suspend fun markRead(conversationId: String) {
        api.markConversationRead(conversationId)
    }

    suspend fun calls() = api.calls().calls

    suspend fun notifications() = api.notifications()

    suspend fun readAllNotifications() {
        api.readAllNotifications()
    }

    private fun ContentResolver.displayName(uri: Uri): String {
        val cursor: Cursor? = query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
        val name = cursor?.use {
            if (it.moveToFirst()) it.getString(it.getColumnIndexOrThrow(OpenableColumns.DISPLAY_NAME)) else null
        }
        return name ?: "attachment"
    }
}

fun newClientId(): String = UUID.randomUUID().toString()
