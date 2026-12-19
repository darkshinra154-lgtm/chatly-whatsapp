package com.chatly.android.data.remote

import com.chatly.android.util.formatDuration
import com.chatly.android.util.previewText
import org.junit.Assert.assertEquals
import org.junit.Test

class FormattersTest {
    @Test
    fun `formats call duration`() {
        assertEquals("01:05", formatDuration(65))
        assertEquals("00:00", formatDuration(0))
        assertEquals("", formatDuration(null))
    }

    @Test
    fun `previews different message types`() {
        assertEquals("📷 صورة", Message(type = "image").previewText())
        assertEquals("🎥 فيديو", Message(type = "video").previewText())
        assertEquals("تم حذف الرسالة", Message(deleted = true, text = "hidden").previewText())
        assertEquals("مرحبا", Message(type = "text", text = "مرحبا").previewText())
    }
}
