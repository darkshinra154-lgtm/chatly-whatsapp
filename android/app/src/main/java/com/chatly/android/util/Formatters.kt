package com.chatly.android.util

import com.chatly.android.data.remote.Conversation
import com.chatly.android.data.remote.Message
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

fun formatChatTime(value: String?): String {
    if (value.isNullOrBlank()) return ""
    return runCatching {
        val instant = Instant.parse(value)
        val local = instant.atZone(ZoneId.systemDefault())
        val now = java.time.LocalDate.now()
        if (local.toLocalDate() == now) {
            local.format(DateTimeFormatter.ofPattern("HH:mm"))
        } else {
            local.format(DateTimeFormatter.ofPattern("dd/MM", Locale.getDefault()))
        }
    }.getOrDefault("")
}

fun formatDuration(seconds: Int?): String {
    val total = seconds ?: return ""
    val minutes = total / 60
    val remainder = total % 60
    return "%02d:%02d".format(minutes, remainder)
}

fun Conversation.displayName(): String = name ?: participants.firstOrNull { it.name.isNotBlank() }?.name ?: "محادثة"

fun Message.previewText(): String = when {
    deleted -> "تم حذف الرسالة"
    type == "image" -> "📷 صورة"
    type == "video" -> "🎥 فيديو"
    type == "audio" || type == "voice" -> "🎵 رسالة صوتية"
    type == "document" -> media?.fileName ?: "📎 مرفق"
    type == "call" -> "📞 مكالمة"
    type == "system" -> text ?: ""
    else -> text ?: ""
}
