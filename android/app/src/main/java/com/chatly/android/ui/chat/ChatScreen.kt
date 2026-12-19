package com.chatly.android.ui.chat

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Done
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import coil3.compose.AsyncImage
import com.chatly.android.ChatlyApp
import com.chatly.android.data.remote.Message
import com.chatly.android.data.remote.ReplyTo
import com.chatly.android.ui.components.ChatlyAvatar
import com.chatly.android.ui.components.LoadingBox
import com.chatly.android.util.displayName
import com.chatly.android.util.formatChatTime

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatScreen(
    conversationId: String,
    onBack: () -> Unit,
    viewModel: ChatViewModel = viewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val meId = remember {
        (context.applicationContext as ChatlyApp).container.session.user()?.id ?: ""
    }
    var draft by rememberSaveable { mutableStateOf("") }
    val mediaPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let(viewModel::sendMedia)
    }

    LaunchedEffect(conversationId) { viewModel.setConversation(conversationId) }

    Scaffold(
        topBar = {
            TopAppBar(
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "رجوع")
                    }
                },
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        ChatlyAvatar(
                            avatar = state.conversation?.avatar,
                            name = state.conversation?.displayName() ?: "محادثة",
                            size = 36.dp
                        )
                        Column(modifier = Modifier.padding(horizontal = 8.dp)) {
                            Text(
                                text = state.conversation?.displayName() ?: "محادثة",
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = when (state.conversation?.type) {
                                    "group" -> "${state.conversation?.participants?.size ?: 0} أعضاء"
                                    else -> if (state.conversation?.participants?.any { it.isOnline } == true) "متصل" else "غير متصل"
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            )
        },
        bottomBar = {
            Column(modifier = Modifier.fillMaxWidth().padding(8.dp)) {
                state.replyTo?.let { reply ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(8.dp))
                            .padding(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "الرد على ${reply.senderName ?: "رسالة"}: ${reply.text ?: reply.type ?: ""}",
                            modifier = Modifier.weight(1f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            style = MaterialTheme.typography.bodySmall
                        )
                        IconButton(onClick = { viewModel.setReply(null) }) {
                            Icon(Icons.Default.Close, contentDescription = "إلغاء الرد")
                        }
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        onClick = {
                            mediaPicker.launch(
                                arrayOf(
                                    "image/*",
                                    "video/*",
                                    "audio/*",
                                    "application/pdf",
                                    "text/*",
                                    "application/zip"
                                )
                            )
                        }
                    ) {
                        Icon(Icons.Default.AttachFile, contentDescription = "إرفاق ملف")
                    }
                    OutlinedTextField(
                        value = draft,
                        onValueChange = { draft = it },
                        placeholder = { Text("اكتب رسالة") },
                        modifier = Modifier.weight(1f),
                        maxLines = 4
                    )
                    IconButton(
                        onClick = {
                            if (draft.isNotBlank()) {
                                viewModel.sendText(draft)
                                draft = ""
                            }
                        },
                        enabled = draft.isNotBlank() && !state.sending && !state.uploading
                    ) {
                        if (state.sending || state.uploading) {
                            CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                        } else {
                            Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "إرسال")
                        }
                    }
                }
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            state.error?.let {
                Text(
                    text = it,
                    color = MaterialTheme.colorScheme.error,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                )
            }
            if (state.loading) {
                LoadingBox()
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxWidth().weight(1f),
                    reverseLayout = true,
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (state.hasMore) {
                        item(key = "load-more") {
                            TextButton(onClick = viewModel::loadMore, modifier = Modifier.fillMaxWidth()) {
                                Text("تحميل رسائل أقدم")
                            }
                        }
                    }
                    items(state.messages.asReversed(), key = { it.id }) { message ->
                        MessageBubble(
                            message = message,
                            isMine = message.senderId == meId,
                            onReply = { viewModel.setReply(message) },
                            onReact = { viewModel.react(message.id, it) },
                            onEdit = { viewModel.editMessage(message.id, it) },
                            onDelete = { viewModel.deleteMessage(message.id, it) },
                            onStar = { viewModel.starMessage(message.id) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun MessageBubble(
    message: Message,
    isMine: Boolean,
    onReply: () -> Unit,
    onReact: (String) -> Unit,
    onEdit: (String) -> Unit,
    onDelete: (String) -> Unit,
    onStar: () -> Unit
) {
    var menuExpanded by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    var editText by remember { mutableStateOf(message.text ?: "") }

    Box(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .combinedClickable(
                    onClick = {},
                    onLongClick = { menuExpanded = true }
                ),
            horizontalArrangement = if (isMine) Arrangement.End else Arrangement.Start
        ) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = if (isMine) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant,
                modifier = Modifier.widthIn(max = 320.dp)
            ) {
                Column(modifier = Modifier.padding(10.dp)) {
                    message.replyTo?.let { ReplyQuote(it) }
                    if (editing) {
                        OutlinedTextField(
                            value = editText,
                            onValueChange = { editText = it },
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row {
                            TextButton(onClick = {
                                onEdit(editText)
                                editing = false
                            }) { Text("حفظ") }
                            TextButton(onClick = { editing = false }) { Text("إلغاء") }
                        }
                    } else {
                        MessageContent(message)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = formatChatTime(message.createdAt),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        if (message.editedAt != null) {
                            Text(" · مُعدلة", style = MaterialTheme.typography.bodySmall)
                        }
                        if (isMine) {
                            Icon(
                                imageVector = if (message.status == "read") Icons.Default.DoneAll else Icons.Default.Done,
                                contentDescription = message.status,
                                modifier = Modifier.size(14.dp),
                                tint = if (message.status == "read") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    if (message.reactions.isNotEmpty()) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            message.reactions.groupBy { it.emoji }.forEach { (emoji, reactions) ->
                                Text("$emoji ${reactions.size}", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
        DropdownMenu(expanded = menuExpanded, onDismissRequest = { menuExpanded = false }) {
            DropdownMenuItem(text = { Text("الرد") }, onClick = {
                onReply()
                menuExpanded = false
            })
            DropdownMenuItem(text = { Text("❤️") }, onClick = {
                onReact("❤️")
                menuExpanded = false
            })
            DropdownMenuItem(text = { Text(if (message.starred) "إزالة النجمة" else "تمييز بنجمة") }, onClick = {
                onStar()
                menuExpanded = false
            })
            if (isMine && message.type == "text" && !message.deleted) {
                DropdownMenuItem(text = { Text("تعديل") }, onClick = {
                    editing = true
                    menuExpanded = false
                })
            }
            DropdownMenuItem(text = { Text("حذف بالنسبة لي") }, onClick = {
                onDelete("me")
                menuExpanded = false
            })
            if (isMine && !message.deleted) {
                DropdownMenuItem(text = { Text("حذف للجميع") }, onClick = {
                    onDelete("everyone")
                    menuExpanded = false
                })
            }
        }
    }
}

@Composable
private fun MessageContent(message: Message) {
    when {
        message.deleted -> Text("تم حذف الرسالة", fontStyle = FontStyle.Italic)
        message.type == "image" && !message.media?.url.isNullOrBlank() -> {
            AsyncImage(
                model = message.media?.url,
                contentDescription = message.media?.fileName ?: "صورة",
                modifier = Modifier
                    .fillMaxWidth()
                    .height(220.dp)
                    .clip(RoundedCornerShape(12.dp)),
                contentScale = ContentScale.Crop
            )
            if (!message.text.isNullOrBlank()) {
                Text(message.text, modifier = Modifier.padding(top = 6.dp))
            }
        }
        message.type in listOf("video", "audio", "voice", "document") -> {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.AttachFile, contentDescription = null)
                Column(modifier = Modifier.padding(horizontal = 8.dp)) {
                    Text(message.media?.fileName ?: message.type, fontWeight = FontWeight.SemiBold)
                    if (!message.text.isNullOrBlank()) Text(message.text)
                }
            }
        }
        message.type == "call" -> Text(message.call?.let { "مكالمة ${it.status ?: ""}" } ?: "مكالمة")
        else -> Text(message.text ?: "")
    }
}

@Composable
private fun ReplyQuote(reply: ReplyTo) {
    Text(
        text = "↩ ${reply.senderName ?: "رسالة"}: ${reply.text ?: reply.type ?: ""}",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.primary,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
        modifier = Modifier.padding(bottom = 6.dp)
    )
}
