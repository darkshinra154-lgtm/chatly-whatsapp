package com.chatly.android.data.remote

import com.google.gson.annotations.SerializedName

data class Media(
    val url: String? = null,
    @SerializedName("thumbnailUrl") val thumbnailUrl: String? = null,
    val kind: String? = null,
    @SerializedName("mimeType") val mimeType: String? = null,
    @SerializedName("fileName") val fileName: String? = null,
    val size: Long? = null,
    val width: Int? = null,
    val height: Int? = null,
    val duration: Int? = null
)

data class User(
    val id: String = "",
    val name: String = "",
    val username: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val avatar: Media? = null,
    val about: String? = null,
    @SerializedName("isOnline") val isOnline: Boolean = false,
    @SerializedName("lastSeen") val lastSeen: String? = null,
    @SerializedName("isContact") val isContact: Boolean = false
)

data class Reaction(
    val userId: String = "",
    val emoji: String = ""
)

data class ReplyTo(
    val id: String = "",
    @SerializedName("senderId") val senderId: String? = null,
    @SerializedName("senderName") val senderName: String? = null,
    val type: String? = null,
    val text: String? = null,
    val deleted: Boolean = false
)

data class CallInfo(
    @SerializedName("callId") val callId: String? = null,
    @SerializedName("callType") val callType: String? = null,
    val status: String? = null,
    val duration: Int? = null
)

data class Message(
    val id: String = "",
    @SerializedName("conversationId") val conversationId: String = "",
    @SerializedName("senderId") val senderId: String = "",
    @SerializedName("senderName") val senderName: String? = null,
    val type: String = "text",
    val text: String? = null,
    val media: Media? = null,
    @SerializedName("replyTo") val replyTo: ReplyTo? = null,
    val forwarded: Boolean = false,
    val reactions: List<Reaction> = emptyList(),
    @SerializedName("editedAt") val editedAt: String? = null,
    val deleted: Boolean = false,
    val starred: Boolean = false,
    val status: String? = null,
    val call: CallInfo? = null,
    @SerializedName("createdAt") val createdAt: String? = null,
    @SerializedName("clientId") val clientId: String? = null
)

data class Conversation(
    val id: String = "",
    val type: String = "private",
    val participants: List<User> = emptyList(),
    val admins: List<String> = emptyList(),
    val description: String? = null,
    val name: String? = null,
    val avatar: Media? = null,
    @SerializedName("otherUserId") val otherUserId: String? = null,
    @SerializedName("lastMessage") val lastMessage: Message? = null,
    @SerializedName("lastMessageAt") val lastMessageAt: String? = null,
    @SerializedName("unreadCount") val unreadCount: Int = 0,
    val pinned: Boolean = false,
    val archived: Boolean = false,
    val muted: Boolean = false,
    @SerializedName("createdAt") val createdAt: String? = null
)

data class AuthResponse(
    val user: User = User(),
    val token: String? = null
)

data class UserResponse(val user: User = User())
data class ConversationResponse(val conversation: Conversation = Conversation())
data class ConversationsResponse(val conversations: List<Conversation> = emptyList())
data class MessagesResponse(
    val messages: List<Message> = emptyList(),
    @SerializedName("hasMore") val hasMore: Boolean = false
)
data class SendMessageResponse(val message: Message = Message())
data class UsersResponse(val users: List<User> = emptyList())
data class UploadResponse(
    val media: Media = Media(),
    @SerializedName("mediaToken") val mediaToken: String = ""
)
data class EmptyResponse(val ok: Boolean = false)
data class MessageEditResponse(
    @SerializedName("messageId") val messageId: String = "",
    val text: String = "",
    @SerializedName("editedAt") val editedAt: String? = null
)
data class MessageDeleteResponse(
    @SerializedName("messageId") val messageId: String = "",
    val scope: String = "me"
)
data class MessageReactionResponse(
    @SerializedName("messageId") val messageId: String = "",
    val reactions: List<Reaction> = emptyList()
)
data class StarResponse(
    @SerializedName("messageId") val messageId: String = "",
    val starred: Boolean = false
)

data class CallRecord(
    val id: String = "",
    val type: String = "voice",
    val status: String = "",
    val direction: String = "",
    val peer: User? = null,
    @SerializedName("conversationId") val conversationId: String = "",
    @SerializedName("startedAt") val startedAt: String? = null,
    val duration: Int? = null
)
data class CallHistoryResponse(val calls: List<CallRecord> = emptyList())
data class IceServer(
    val urls: List<String> = emptyList(),
    val username: String? = null,
    val credential: String? = null
)
data class IceConfigResponse(
    @SerializedName("iceServers") val iceServers: List<IceServer> = emptyList(),
    @SerializedName("turnConfigured") val turnConfigured: Boolean = false
)

data class NotificationItem(
    val id: String = "",
    val type: String = "",
    val text: String? = null,
    val count: Int? = null,
    @SerializedName("isRead") val isRead: Boolean = false,
    @SerializedName("createdAt") val createdAt: String? = null,
    val sender: User? = null,
    @SerializedName("conversationId") val conversationId: String? = null,
    @SerializedName("conversationName") val conversationName: String? = null,
    @SerializedName("messageId") val messageId: String? = null,
    @SerializedName("callId") val callId: String? = null
)
data class NotificationsResponse(
    val notifications: List<NotificationItem> = emptyList(),
    @SerializedName("unreadCount") val unreadCount: Int = 0
)
