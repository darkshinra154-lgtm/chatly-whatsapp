package com.chatly.android.ui.chat

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.chatly.android.ChatlyApp
import com.chatly.android.data.remote.Conversation
import com.chatly.android.data.remote.Message
import com.chatly.android.data.remote.MessageReactionResponse
import com.chatly.android.data.remote.newClientId
import com.chatly.android.data.realtime.ChatSocketManager
import com.chatly.android.util.toUserMessage
import com.google.gson.Gson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.Instant

data class ChatUiState(
    val conversation: Conversation? = null,
    val messages: List<Message> = emptyList(),
    val loading: Boolean = true,
    val sending: Boolean = false,
    val uploading: Boolean = false,
    val hasMore: Boolean = false,
    val replyTo: Message? = null,
    val error: String? = null
)

class ChatViewModel(application: Application) : AndroidViewModel(application) {
    private val container = (application as ChatlyApp).container
    private val gson = Gson()
    private val _state = MutableStateFlow(ChatUiState())
    val state: StateFlow<ChatUiState> = _state
    private var conversationId: String? = null

    init {
        container.socket.connect()
        viewModelScope.launch {
            container.socket.events.collect { event -> handleSocketEvent(event) }
        }
    }

    fun setConversation(id: String) {
        if (conversationId == id) return
        conversationId = id
        _state.value = ChatUiState()
        loadConversation()
        loadMessages()
    }

    fun loadConversation() {
        val id = conversationId ?: return
        viewModelScope.launch {
            try {
                val conversation = container.repository.conversation(id)
                _state.update { it.copy(conversation = conversation, error = null) }
                container.repository.markRead(id)
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            }
        }
    }

    fun loadMessages() {
        val id = conversationId ?: return
        viewModelScope.launch {
            try {
                val response = container.repository.messages(id)
                _state.update {
                    it.copy(
                        messages = response.messages,
                        hasMore = response.hasMore,
                        loading = false,
                        error = null
                    )
                }
                container.repository.markRead(id)
            } catch (error: Throwable) {
                _state.update { it.copy(loading = false, error = error.toUserMessage()) }
            }
        }
    }

    fun loadMore() {
        val id = conversationId ?: return
        val before = _state.value.messages.firstOrNull { it.id.length == 24 }?.id ?: return
        if (!_state.value.hasMore) return
        viewModelScope.launch {
            try {
                val response = container.repository.messages(id, before)
                _state.update { state ->
                    state.copy(
                        messages = (response.messages + state.messages).distinctBy { it.id },
                        hasMore = response.hasMore
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            }
        }
    }

    fun sendText(text: String) {
        val id = conversationId ?: return
        val cleanText = text.trim()
        if (cleanText.isEmpty()) return
        val clientId = newClientId()
        val me = container.session.user()
        val optimistic = Message(
            id = clientId,
            conversationId = id,
            senderId = me?.id ?: "",
            senderName = me?.name,
            type = "text",
            text = cleanText,
            replyTo = _state.value.replyTo?.let {
                com.chatly.android.data.remote.ReplyTo(
                    id = it.id,
                    senderId = it.senderId,
                    senderName = it.senderName,
                    type = it.type,
                    text = it.text,
                    deleted = it.deleted
                )
            },
            createdAt = Instant.now().toString(),
            status = "sent"
        )
        _state.update {
            it.copy(
                messages = (it.messages + optimistic).sortedBy { message -> message.createdAt ?: "" },
                sending = true,
                replyTo = null,
                error = null
            )
        }
        viewModelScope.launch {
            try {
                val sent = container.repository.sendText(id, cleanText, clientId)
                upsertMessage(sent)
            } catch (error: Throwable) {
                _state.update { state ->
                    state.copy(
                        messages = state.messages.filterNot { it.id == clientId },
                        error = error.toUserMessage()
                    )
                }
            } finally {
                _state.update { it.copy(sending = false) }
            }
        }
    }

    fun sendMedia(uri: Uri) {
        val id = conversationId ?: return
        val clientId = newClientId()
        _state.update { it.copy(uploading = true, error = null) }
        viewModelScope.launch {
            try {
                val sent = container.repository.sendMedia(getApplication(), id, uri, clientId)
                upsertMessage(sent)
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            } finally {
                _state.update { it.copy(uploading = false) }
            }
        }
    }

    fun setReply(message: Message?) {
        _state.update { it.copy(replyTo = message) }
    }

    fun react(messageId: String, emoji: String) {
        viewModelScope.launch {
            try {
                val response = container.repository.react(messageId, emoji)
                _state.update { state ->
                    state.copy(
                        messages = state.messages.map {
                            if (it.id == messageId) it.copy(reactions = response.reactions) else it
                        }
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            }
        }
    }

    fun editMessage(messageId: String, text: String) {
        viewModelScope.launch {
            try {
                val response = container.repository.editMessage(messageId, text)
                _state.update { state ->
                    state.copy(
                        messages = state.messages.map {
                            if (it.id == messageId) it.copy(text = response.text, editedAt = response.editedAt) else it
                        }
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            }
        }
    }

    fun deleteMessage(messageId: String, scope: String) {
        viewModelScope.launch {
            try {
                container.repository.deleteMessage(messageId, scope)
                _state.update { state ->
                    state.copy(
                        messages = if (scope == "me") {
                            state.messages.filterNot { it.id == messageId }
                        } else {
                            state.messages.map {
                                if (it.id == messageId) it.copy(deleted = true, text = "", media = null) else it
                            }
                        }
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            }
        }
    }

    fun starMessage(messageId: String) {
        viewModelScope.launch {
            try {
                val response = container.repository.star(messageId)
                _state.update { state ->
                    state.copy(
                        messages = state.messages.map {
                            if (it.id == messageId) it.copy(starred = response.starred) else it
                        }
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            }
        }
    }

    private fun handleSocketEvent(event: ChatSocketManager.SocketEvent) {
        val id = conversationId ?: return
        when (event.name) {
            "message:new" -> {
                val message = gson.fromJson(event.payload.toString(), Message::class.java)
                if (message.conversationId == id) {
                    upsertMessage(message)
                    viewModelScope.launch { runCatching { container.repository.markRead(id) } }
                }
            }

            "conversation:updated" -> {
                val conversation = gson.fromJson(event.payload.toString(), Conversation::class.java)
                if (conversation.id == id) _state.update { it.copy(conversation = conversation) }
            }

            "message:read", "message:delivered" -> {
                val updates = event.payload.optJSONArray("updates") ?: return
                val statusById = buildMap {
                    for (index in 0 until updates.length()) {
                        val item = updates.getJSONObject(index)
                        put(item.getString("id"), item.getString("status"))
                    }
                }
                _state.update { state ->
                    state.copy(
                        messages = state.messages.map { message ->
                            val status = statusById[message.id]
                            if (status != null) message.copy(status = status) else message
                        }
                    )
                }
            }

            "message:edit" -> {
                val messageId = event.payload.optString("messageId")
                val text = event.payload.optString("text")
                val editedAt = event.payload.optString("editedAt").takeIf { it.isNotBlank() }
                _state.update { state ->
                    state.copy(
                        messages = state.messages.map {
                            if (it.id == messageId) it.copy(text = text, editedAt = editedAt) else it
                        }
                    )
                }
            }

            "message:delete" -> {
                val messageId = event.payload.optString("messageId")
                val scope = event.payload.optString("scope")
                _state.update { state ->
                    state.copy(
                        messages = if (scope == "me") {
                            state.messages.filterNot { it.id == messageId }
                        } else {
                            state.messages.map {
                                if (it.id == messageId) it.copy(deleted = true, text = "", media = null) else it
                            }
                        }
                    )
                }
            }

            "message:reaction" -> {
                val response = gson.fromJson(event.payload.toString(), MessageReactionResponse::class.java)
                _state.update { state ->
                    state.copy(
                        messages = state.messages.map {
                            if (it.id == response.messageId) it.copy(reactions = response.reactions) else it
                        }
                    )
                }
            }
        }
    }

    private fun upsertMessage(message: Message) {
        _state.update { state ->
            val index = state.messages.indexOfFirst {
                it.id == message.id || (message.clientId != null && it.id == message.clientId)
            }
            val messages = if (index >= 0) {
                state.messages.toMutableList().apply { set(index, message) }
            } else {
                state.messages + message
            }
            state.copy(messages = messages.sortedBy { it.createdAt ?: "" })
        }
    }
}
