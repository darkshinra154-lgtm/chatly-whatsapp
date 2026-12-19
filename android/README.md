# Chatly Android

تطبيق أندرويد أصلي باسم **شاتلي**، بواجهة Material 3 عربية RTL، متصلاً بخادم Chatly الموجود في الجذر. لا يستخدم شعار أو أصول أو كود واتساب.

## التقنيات

- Kotlin + Jetpack Compose + Material 3
- Navigation Compose وViewModel وStateFlow
- Retrofit + OkHttp + Gson
- Socket.IO للرسائل والتحديثات الفورية
- Coil 3 مع OkHttp لتحميل الصور بالمصادقة
- EncryptedSharedPreferences لتخزين جلسة الدخول

## المميزات الموجودة

- إنشاء حساب وتسجيل دخول وتسجيل خروج.
- قائمة محادثات مع بحث وتحديث فوري.
- محادثات فردية ومجموعات مع بحث عن المستخدمين وإضافة الأعضاء.
- رسائل نصية ووسائط (صور/فيديو/صوت/مستندات).
- رد على الرسالة، تفاعل، تمييز بنجمة، تعديل وحذف.
- علامات الإرسال/الوصل/القراءة وتحميل الرسائل الأقدم.
- إشعارات نظام أثناء اتصال Socket.IO.
- سجل المكالمات وتعديل الملف الشخصي.

## المتطلبات

- JDK 17
- Android SDK Platform 35 وBuild Tools
- خادم Chatly يعمل من جذر المستودع:

```bash
npm run install:all
npm run dev
```

## إعداد عنوان الخادم

الافتراضي لمحاكي Android هو:

```text
http://10.0.2.2:5000/api/
```

لجهاز حقيقي أو خادم بعيد، مرّر العنوان عند البناء:

```bash
./gradlew :app:assembleDebug -PCHATLY_BASE_URL=https://your-domain/api/
```

أو أضف السطر إلى `android/gradle.properties`:

```properties
CHATLY_BASE_URL=https://your-domain/api/
```

نسخة debug تسمح بـ HTTP للتطوير المحلي. استخدم HTTPS للإصدار العام.

## البناء والاختبار

```bash
cd android
./gradlew :app:testDebugUnitTest :app:lintDebug :app:assembleDebug
```

ملف APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## حدود معروفة

- المكالمات الصوتية/Fيديو عبر WebRTC native غير مفعّلة بعد؛ الموجود حاليًا هو سجل المكالمات.
- إشعارات النظام تعمل أثناء اتصال Socket.IO. إشعارات Push cuando يكون التطبيق مغلقًا تحتاج خدمة Push منفصلة.
- الرسائل غير مشفرة طرف-إلى-طرف، كما هو الحال في خادم Chatly الحالي.
