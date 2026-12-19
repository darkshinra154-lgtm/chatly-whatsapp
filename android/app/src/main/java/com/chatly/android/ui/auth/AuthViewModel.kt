package com.chatly.android.ui.auth

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.chatly.android.ChatlyApp
import com.chatly.android.util.toUserMessage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AuthUiState(
    val isRegister: Boolean = false,
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val identifier: String = "",
    val password: String = "",
    val confirmPassword: String = "",
    val loading: Boolean = false,
    val error: String? = null
)

class AuthViewModel(application: Application) : AndroidViewModel(application) {
    private val container = (application as ChatlyApp).container
    private val _state = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = _state

    fun setMode(isRegister: Boolean) {
        _state.update { it.copy(isRegister = isRegister, error = null) }
    }

    fun update(field: (AuthUiState) -> AuthUiState) {
        _state.update(field)
    }

    fun submit(onSuccess: () -> Unit) {
        val current = _state.value
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = null) }
            try {
                if (current.isRegister) {
                    require(current.name.isNotBlank()) { "الاسم مطلوب" }
                    require(current.email.isNotBlank()) { "البريد الإلكتروني مطلوب" }
                    require(current.phone.isNotBlank()) { "رقم الهاتف مطلوب" }
                    require(current.password == current.confirmPassword) { "كلمات المرور غير متطابقة" }
                    container.repository.register(
                        current.name,
                        current.email,
                        current.phone,
                        current.password,
                        current.confirmPassword
                    )
                } else {
                    require(current.identifier.isNotBlank()) { "البريد أو الهاتف مطلوب" }
                    require(current.password.isNotBlank()) { "كلمة المرور مطلوبة" }
                    container.repository.login(current.identifier, current.password)
                }
                container.socket.reconnect()
                onSuccess()
            } catch (error: Throwable) {
                _state.update { it.copy(error = error.toUserMessage()) }
            } finally {
                _state.update { it.copy(loading = false) }
            }
        }
    }
}
