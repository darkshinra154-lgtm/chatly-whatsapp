package com.chatly.android.data.local

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.chatly.android.data.remote.User
import com.google.gson.Gson

class SessionStore(context: Context) {
    private val gson = Gson()
    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()
    private val preferences = EncryptedSharedPreferences.create(
        context,
        "chatly_session",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    var token: String?
        get() = preferences.getString(KEY_TOKEN, null)
        set(value) {
            if (value == null) preferences.edit().remove(KEY_TOKEN).apply()
            else preferences.edit().putString(KEY_TOKEN, value).apply()
        }

    fun saveSession(token: String, user: User) {
        preferences.edit()
            .putString(KEY_TOKEN, token)
            .putString(KEY_USER, gson.toJson(user))
            .apply()
    }

    fun saveUser(user: User) {
        preferences.edit().putString(KEY_USER, gson.toJson(user)).apply()
    }

    fun user(): User? = preferences.getString(KEY_USER, null)?.let {
        runCatching { gson.fromJson(it, User::class.java) }.getOrNull()
    }

    fun clear() = preferences.edit().clear().apply()

    private companion object {
        const val KEY_TOKEN = "token"
        const val KEY_USER = "user"
    }
}
