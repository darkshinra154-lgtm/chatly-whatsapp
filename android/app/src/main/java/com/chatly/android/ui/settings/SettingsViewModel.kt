package com.chatly.android.ui.settings

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.chatly.android.ChatlyApp
import com.chatly.android.data.remote.User
import com.chatly.android.util.toUserMessage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class SettingsUiState(
    val user: User? = null,
    val name: String = "",
    val about: String = "",
    val loading: Boolean = true,
    val saving: Boolean = false,
    val error: String? = null,
    val saved: Boolean = false
)

class SettingsViewModel(application: Application) : AndroidViewModel(application) {
    private val container = (application as ChatlyApp).container
    private val _state = MutableStateFlow(SettingsUiState())
    val state: StateFlow<SettingsUiState> = _state

    init {
        val cached = container.session.user()
        _state.update {
            it.copy(
                user = cached,
                name = cached?.name ?: "",
                about = cached?.about ?: "",
                loading = cached == null
            )
        }
        load()
    }

    fun load() {
        viewModelScope.launch {
            try {
                val user = container.repository.me()
                _state.update {
                    it.copy(
                        user = user,
                        name = user.name,
                        about = user.about ?: "",
                        loading = false,
                        error = null
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(loading = false, error = error.toUserMessage()) }
            }
        }
    }

    fun updateName(value: String) {
        _state.update { it.copy(name = value, saved = false) }
    }

    fun updateAbout(value: String) {
        _state.update { it.copy(about = value, saved = false) }
    }

    fun save() {
        viewModelScope.launch {
            _state.update { it.copy(saving = true, error = null, saved = false) }
            try {
                val user = container.repository.updateProfile(_state.value.name, _state.value.about)
                _state.update {
                    it.copy(
                        user = user,
                        name = user.name,
                        about = user.about ?: "",
                        saving = false,
                        saved = true
                    )
                }
            } catch (error: Throwable) {
                _state.update { it.copy(saving = false, error = error.toUserMessage()) }
            }
        }
    }

    fun logout(onLoggedOut: () -> Unit) {
        viewModelScope.launch {
            try {
                container.repository.logout()
            } catch (_: Throwable) {
                container.session.clear()
            } finally {
                container.socket.disconnect()
                onLoggedOut()
            }
        }
    }
}
