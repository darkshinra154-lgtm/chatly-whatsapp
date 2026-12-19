package com.chatly.android.data.realtime

import android.content.Context
import com.chatly.android.data.local.SessionStore
import com.chatly.android.util.NotificationHelper
import io.socket.client.IO
import io.socket.client.Socket
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import org.json.JSONObject

class ChatSocketManager(
    private val context: Context,
    private val session: SessionStore,
    private val serverUrl: String
) {
    data class SocketEvent(val name: String, val payload: JSONObject)

    private val _events = MutableSharedFlow<SocketEvent>(extraBufferCapacity = 64)
    val events: SharedFlow<SocketEvent> = _events

    private var socket: Socket? = null

    @Synchronized
    fun connect() {
        if (socket != null) return
        val token = session.token ?: return
        try {
            val options = IO.Options()
            options.auth = mapOf("token" to token)
            options.reconnection = true
            options.forceNew = true
            val newSocket = IO.socket(serverUrl, options)
            socket = newSocket

            EVENTS.forEach { event ->
                newSocket.on(event) { args ->
                    val payload = args.firstOrNull() as? JSONObject ?: JSONObject()
                    if (event == "notification:new") showNotification(payload)
                    _events.tryEmit(SocketEvent(event, payload))
                }
            }
            newSocket.connect()
        } catch (_: Exception) {
            socket = null
            _events.tryEmit(SocketEvent("socket:error", JSONObject()))
        }
    }

    @Synchronized
    fun disconnect() {
        socket?.off()
        socket?.disconnect()
        socket = null
    }

    @Synchronized
    fun reconnect() {
        disconnect()
        connect()
    }

    private fun showNotification(payload: JSONObject) {
        val type = payload.optString("type")
        val text = payload.optString("text")
        if (text.isBlank()) return
        val title = when (type) {
            "call_incoming", "call_missed" -> "المكالمات"
            "group_added" -> "دعوة إلى مجموعة"
            else -> payload.optJSONObject("sender")?.optString("name")?.ifBlank { "شاتلي" } ?: "شاتلي"
        }
        val conversationId = payload.optString("conversationId").takeIf { it.isNotBlank() }
        NotificationHelper.show(context, title, text, conversationId)
    }

    private companion object {
        val EVENTS = listOf(
            "message:new",
            "message:read",
            "message:delivered",
            "message:edit",
            "message:delete",
            "message:reaction",
            "conversation:updated",
            "conversation:removed",
            "notification:new",
            "notification:read"
        )
    }
}
