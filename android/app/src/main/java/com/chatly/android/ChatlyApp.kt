package com.chatly.android

import android.app.Application
import android.content.Context
import coil3.ImageLoader
import coil3.SingletonImageLoader
import com.chatly.android.data.local.SessionStore
import com.chatly.android.data.remote.ChatlyApi
import com.chatly.android.data.remote.ChatlyRepository
import com.chatly.android.data.realtime.ChatSocketManager
import com.chatly.android.util.NotificationHelper
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

class ChatlyApp : Application() {
    lateinit var container: AppContainer
        private set

    @OptIn(coil3.annotation.DelicateCoilApi::class)
    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        NotificationHelper.createChannel(this)
        SingletonImageLoader.setUnsafe(container.imageLoader)
        container.socket.connect()
    }
}

class AppContainer(context: Context) {
    val session = SessionStore(context)

    private val baseUrl = BuildConfig.CHATLY_BASE_URL.trim().let {
        if (it.endsWith("/")) it else "$it/"
    }

    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor { chain ->
            val request = chain.request()
            val token = session.token
            val authenticated = if (token != null && !request.url.encodedPath.contains("/auth/")) {
                request.newBuilder().header("Authorization", "Bearer $token").build()
            } else {
                request
            }
            chain.proceed(authenticated)
        }
        .addInterceptor(
            HttpLoggingInterceptor().setLevel(
                if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BASIC else HttpLoggingInterceptor.Level.NONE
            )
        )
        .build()

    private val api: ChatlyApi = Retrofit.Builder()
        .baseUrl(baseUrl)
        .client(okHttpClient)
        .addConverterFactory(GsonConverterFactory.create())
        .build()
        .create(ChatlyApi::class.java)

    val repository = ChatlyRepository(api, session)

    val imageLoader: ImageLoader = ImageLoader.Builder(context)
        .components {
            add(CoilOkHttp.factory(okHttpClient))
        }
        .build()

    val socket = ChatSocketManager(
        context = context.applicationContext,
        session = session,
        serverUrl = baseUrl.removeSuffix("/").removeSuffix("/api")
    )
}
