package com.chatly.android.util

import com.google.gson.JsonParser
import retrofit2.HttpException
import java.io.IOException

fun Throwable.toUserMessage(): String = when (this) {
    is HttpException -> {
        val serverMessage = runCatching {
            val body = response()?.errorBody()?.string()
            if (body.isNullOrBlank()) {
                null
            } else {
                val element = JsonParser.parseString(body).asJsonObject.get("error")
                if (element != null && element.isJsonPrimitive) element.asString else null
            }
        }.getOrNull()
        when (code()) {
            401 -> "انتهت الجلسة. سجّل الدخول مرة أخرى."
            403 -> serverMessage ?: "لا تملك صلاحية لتنفيذ هذا الإجراء."
            404 -> serverMessage ?: "العنصر غير موجود."
            409 -> serverMessage ?: "هذه البيانات مستخدمة بالفعل."
            413 -> "الملف كبير جدًا."
            429 -> "حاول مرة أخرى بعد قليل."
            else -> serverMessage ?: "تعذر إكمال الطلب."
        }
    }

    is IOException -> "تعذر الاتصال بالخادم. تحقق من الشبكة وعنوان الخادم."
    is IllegalArgumentException -> message ?: "البيانات غير صالحة."
    else -> "حدث خطأ غير متوقع. حاول مرة أخرى."
}
