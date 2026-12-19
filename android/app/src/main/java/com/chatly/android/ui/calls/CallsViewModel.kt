package com.chatly.android.ui.calls

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.chatly.android.ChatlyApp
import com.chatly.android.data.remote.CallRecord
import com.chatly.android.util.toUserMessage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class CallsUiState(
    val calls: List<CallRecord> = emptyList(),
    val loading: Boolean = true,
    val error: String? = null
)

class CallsViewModel(application: Application) : AndroidViewModel(application) {
    private val container = (application as ChatlyApp).container
    private val _state = MutableStateFlow(CallsUiState())
    val state: StateFlow<CallsUiState> = _state

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = null) }
            try {
                val calls = container.repository.calls()
                _state.update { it.copy(calls = calls, loading = false) }
            } catch (error: Throwable) {
                _state.update { it.copy(loading = false, error = error.toUserMessage()) }
            }
        }
    }
}
