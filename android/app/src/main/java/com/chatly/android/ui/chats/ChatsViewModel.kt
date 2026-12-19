package com.chatly.android.ui.chats

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.chatly.android.ChatlyApp
import com.chatly.android.data.remote.Conversation
import com.chatly.android.data.remote.User
import com.chatly.android.util.toUserMessage
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class ChatsUiState(
    val conversations: List<Conversation> = emptyList(),
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val searching: Boolean = false,
    val actionLoading: Boolean = false,
    val searchResults: List<User> = emptyList(),
    val error: String? = null
)

class ChatsViewModel(application: Application) : AndroidViewModel(application) {
    private val container = (application as ChatlyApp).container
    private val _state = MutableStateFlow(ChatsUiState())
    val state: StateFlow<ChatsUiState> = _state
    private var searchJob: Job? = null

    init {
        container.socket.connect()
        loadConversations()
        viewModelScope.launch {
            container.socket.events.collect { event ->
                when (event.name) {
                    "message:new",
                    "conversation:updated",
                    "conversation:removed",
                    "notification:read" -> loadConversations()
                }
            }
        }
    }

    fun loadConversations(manual: Boolean = false) {
        viewModelScope.launch {
            val current = _state.value
            _state.update {
                it.copy(
                    loading = !manual && current.conversations.isEmpty(),
                    refreshing = manual,
                    error = null
                )
            }
            try {
                val conversations = container.repository.conversations()
                _state.update {
                    it.copy(
                        conversations = conversations,
                        loading = false,
                        refreshing = false,
                        error = null
                    )
                }
            } catch (error: Throwable) {
                _state.update {
                    it.copy(
                        loading = false,
                        refreshing = false,
                        error = error.toUserMessage()
                    )
                }
            }
        }
    }

    fun searchUsers(query: String) {
        searchJob?.cancel()
        if (query.isBlank()) {
            _state.update { it.copy(searchResults = emptyList(), searching = false) }
            return
        }
        _state.update { it.copy(searching = true) }
        searchJob = viewModelScope.launch {
            delay(300)
            try {
                val users = container.repository.searchUsers(query)
                _state.update { it.copy(searchResults = users, searching = false) }
            } catch (error: Throwable) {
                _state.update { it.copy(searching = false, error = error.toUserMessage()) }
            }
        }
    }

    fun clearSearch() {
        searchJob?.cancel()
        _state.update { it.copy(searchResults = emptyList(), searching = false, error = null) }
    }

    fun openPrivate(userId: String, onOpen: (String) -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(actionLoading = true, error = null) }
            try {
                val conversation = container.repository.openPrivate(userId)
                clearSearch()
                onOpen(conversation.id)
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            } finally {
                _state.update { it.copy(actionLoading = false) }
            }
        }
    }

    fun createGroup(
        name: String,
        description: String,
        participantIds: List<String>,
        onCreated: (String) -> Unit
    ) {
        viewModelScope.launch {
            _state.update { it.copy(actionLoading = true, error = null) }
            try {
                val conversation = container.repository.createGroup(name, description, participantIds)
                clearSearch()
                loadConversations(manual = true)
                onCreated(conversation.id)
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            } finally {
                _state.update { it.copy(actionLoading = false) }
            }
        }
    }
}
