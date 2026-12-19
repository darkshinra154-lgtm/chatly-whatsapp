package com.chatly.android.data.remote

import android.content.ContentResolver
import android.net.Uri
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.RequestBody
import okio.BufferedSink
import okio.source
import java.io.IOException

class ContentUriRequestBody(
    private val resolver: ContentResolver,
    private val uri: Uri,
    private val mimeType: String?
) : RequestBody() {
    override fun contentType() = mimeType?.toMediaTypeOrNull()

    override fun writeTo(sink: BufferedSink) {
        val input = resolver.openInputStream(uri) ?: throw IOException("Cannot open selected file")
        input.use { sink.writeAll(it.source()) }
    }
}
