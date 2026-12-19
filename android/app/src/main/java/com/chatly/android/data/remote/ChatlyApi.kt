package com.chatly.android.data.remote

import com.google.gson.JsonObject
import okhttp3.MultipartBody
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Multipart
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query

interface ChatlyApi {
    @POST("auth/login")
    suspend fun login(@Body body: Map<String, String>): AuthResponse

    @POST("auth/register")
    suspend fun register(@Body body: Map<String, String>): AuthResponse

    @POST("auth/logout")
    suspend fun logout(): EmptyResponse

    @GET("users/me")
    suspend fun me(): UserResponse

    @PUT("users/me")
    suspend fun updateMe(@Body body: Map<String, String>): UserResponse

    @PUT("users/preferences")
    suspend fun updatePreferences(@Body body: Map<String, Any>): UserResponse

    @GET("users/search")
    suspend fun searchUsers(@Query("q") query: String): UsersResponse

    @GET("conversations")
    suspend fun conversations(): ConversationsResponse

    @GET("conversations/{id}")
    suspend fun conversation(@Path("id") id: String): ConversationResponse

    @POST("conversations")
    suspend fun openPrivate(@Body body: Map<String, String>): ConversationResponse

    @PUT("conversations/{id}")
    suspend fun conversationAction(
        @Path("id") id: String,
        @Body body: Map<String, Any>
    ): ConversationResponse

    @DELETE("conversations/{id}")
    suspend fun deleteConversation(@Path("id") id: String): EmptyResponse

    @POST("conversations/{id}/read")
    suspend fun markConversationRead(@Path("id") id: String): JsonObject

    @GET("messages/{conversationId}")
    suspend fun messages(
        @Path("conversationId") conversationId: String,
        @Query("limit") limit: Int = 40,
        @Query("before") before: String? = null
    ): MessagesResponse

    @POST("messages")
    suspend fun sendMessage(@Body body: Map<String, Any?>): SendMessageResponse

    @PUT("messages/{id}")
    suspend fun editMessage(
        @Path("id") id: String,
        @Body body: Map<String, String>
    ): MessageEditResponse

    @DELETE("messages/{id}")
    suspend fun deleteMessage(
        @Path("id") id: String,
        @Query("scope") scope: String
    ): MessageDeleteResponse

    @POST("messages/{id}/reactions")
    suspend fun react(
        @Path("id") id: String,
        @Body body: Map<String, String>
    ): MessageReactionResponse

    @POST("messages/{id}/star")
    suspend fun star(@Path("id") id: String): StarResponse

    @POST("groups")
    suspend fun createGroup(@Body body: Map<String, Any?>): ConversationResponse

    @POST("groups/{id}/leave")
    suspend fun leaveGroup(@Path("id") id: String): EmptyResponse

    @Multipart
    @POST("uploads")
    suspend fun upload(@Part file: MultipartBody.Part): UploadResponse

    @GET("calls")
    suspend fun calls(): CallHistoryResponse

    @GET("calls/config")
    suspend fun callConfig(): IceConfigResponse

    @GET("notifications")
    suspend fun notifications(): NotificationsResponse

    @PUT("notifications/read-all")
    suspend fun readAllNotifications(): EmptyResponse
}
