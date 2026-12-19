package com.chatly.android.data.remote

import com.google.gson.Gson
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ModelsTest {
    private val gson = Gson()

    @Test
    fun `parses conversation with last message`() {
        val json = """
            {
              "conversation": {
                "id": "conv1",
                "type": "private",
                "name": "Ali",
                "participants": [{"id": "u1", "name": "Ali", "isOnline": true}],
                "lastMessage": {
                  "id": "m1",
                  "conversationId": "conv1",
                  "senderId": "u1",
                  "type": "text",
                  "text": "مرحبا",
                  "status": "read",
                  "createdAt": "2025-01-01T10:00:00.000Z"
                },
                "unreadCount": 2
              }
            }
        """.trimIndent()

        val response = gson.fromJson(json, ConversationResponse::class.java)

        assertEquals("conv1", response.conversation.id)
        assertEquals("Ali", response.conversation.displayNameForTest())
        assertEquals(2, response.conversation.unreadCount)
        assertEquals("مرحبا", response.conversation.lastMessage?.text)
        assertEquals("read", response.conversation.lastMessage?.status)
    }

    @Test
    fun `parses media message and reactions`() {
        val json = """
            {
              "id": "m2",
              "conversationId": "conv1",
              "senderId": "u2",
              "type": "image",
              "media": {"url": "https://example.com/image.jpg", "kind": "image", "mimeType": "image/jpeg"},
              "reactions": [{"userId": "u1", "emoji": "❤️"}],
              "deleted": false
            }
        """.trimIndent()

        val message = gson.fromJson(json, Message::class.java)

        assertEquals("image", message.type)
        assertEquals("https://example.com/image.jpg", message.media?.url)
        assertEquals("image/jpeg", message.media?.mimeType)
        assertEquals("❤️", message.reactions.single().emoji)
        assertNull(message.replyTo)
    }

    private fun Conversation.displayNameForTest(): String = name ?: participants.first().name
}
