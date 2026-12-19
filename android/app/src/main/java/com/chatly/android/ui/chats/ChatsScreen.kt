package com.chatly.android.ui.chats

import androidx.compose.foundation.clickable
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.GroupAdd
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.chatly.android.data.remote.Conversation
import com.chatly.android.data.remote.User
import com.chatly.android.ui.components.ChatlyAvatar
import com.chatly.android.ui.components.LoadingBox
import com.chatly.android.util.displayName
import com.chatly.android.util.formatChatTime
import com.chatly.android.util.previewText

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatsScreen(
    onOpenChat: (String) -> Unit,
    onOpenCalls: () -> Unit,
    onOpenSettings: () -> Unit,
    viewModel: ChatsViewModel = viewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var query by rememberSaveable { mutableStateOf("") }
    var showNewChat by rememberSaveable { mutableStateOf(false) }
    var showNewGroup by rememberSaveable { mutableStateOf(false) }
    val filtered = state.conversations.filter {
        query.isBlank() || it.displayName().contains(query, ignoreCase = true)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("شاتلي") },
                actions = {
                    IconButton(onClick = { viewModel.loadConversations(manual = true) }) {
                        Icon(Icons.Default.Refresh, contentDescription = "تحديث")
                    }
                    IconButton(onClick = { showNewGroup = true }) {
                        Icon(Icons.Default.GroupAdd, contentDescription = "مجموعة جديدة")
                    }
                    IconButton(onClick = onOpenCalls) {
                        Icon(Icons.Default.Call, contentDescription = "سجل المكالمات")
                    }
                    IconButton(onClick = onOpenSettings) {
                        Icon(Icons.Default.Settings, contentDescription = "الإعدادات")
                    }
                }
            )
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { showNewChat = true },
                icon = { Icon(Icons.Default.Add, contentDescription = null) },
                text = { Text("محادثة جديدة") }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp)
        ) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                label = { Text("البحث في المحادثات") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                trailingIcon = {
                    if (query.isNotEmpty()) {
                        IconButton(onClick = { query = "" }) {
                            Icon(Icons.Default.Close, contentDescription = "مسح")
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
            state.error?.let {
                Text(
                    text = it,
                    color = MaterialTheme.colorScheme.error,
                    modifier = Modifier.padding(vertical = 8.dp)
                )
                TextButton(onClick = { viewModel.loadConversations(manual = true) }) {
                    Text("إعادة المحاولة")
                }
            }
            when {
                state.loading -> LoadingBox()
                filtered.isEmpty() -> {
                    Column(
                        modifier = Modifier.fillMaxSize().padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.padding(bottom = 12.dp))
                        Text("لا توجد محادثات بعد", style = MaterialTheme.typography.titleMedium)
                        Text("ابدأ محادثة جديدة أو أنشئ مجموعة", style = MaterialTheme.typography.bodyMedium)
                    }
                }
                else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    items(filtered, key = { it.id }) { conversation ->
                        ConversationRow(conversation) { onOpenChat(conversation.id) }
                    }
                }
            }
            if (state.refreshing) {
                CircularProgressIndicator(modifier = Modifier.align(Alignment.CenterHorizontally))
            }
        }
    }

    if (showNewChat) {
        NewChatDialog(
            state = state,
            onSearch = viewModel::searchUsers,
            onDismiss = {
                showNewChat = false
                viewModel.clearSearch()
            },
            onOpen = { userId ->
                showNewChat = false
                viewModel.openPrivate(userId) { onOpenChat(it) }
            }
        )
    }
    if (showNewGroup) {
        NewGroupDialog(
            state = state,
            onSearch = viewModel::searchUsers,
            onDismiss = {
                showNewGroup = false
                viewModel.clearSearch()
            },
            onCreate = { name, description, ids ->
                showNewGroup = false
                viewModel.createGroup(name, description, ids) { onOpenChat(it) }
            }
        )
    }
}

@Composable
private fun ConversationRow(conversation: Conversation, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        ChatlyAvatar(avatar = conversation.avatar, name = conversation.displayName())
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 12.dp)
        ) {
            Text(
                text = conversation.displayName(),
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = conversation.lastMessage?.previewText() ?: "لا توجد رسائل",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Column(horizontalAlignment = Alignment.End) {
            Text(text = formatChatTime(conversation.lastMessageAt), style = MaterialTheme.typography.bodySmall)
            if (conversation.unreadCount > 0) {
                Text(
                    text = conversation.unreadCount.toString(),
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}

@Composable
private fun NewChatDialog(
    state: ChatsUiState,
    onSearch: (String) -> Unit,
    onDismiss: () -> Unit,
    onOpen: (String) -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    LaunchedEffect(query) { onSearch(query) }
    Dialog(onDismissRequest = onDismiss) {
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("محادثة جديدة", style = MaterialTheme.typography.titleLarge)
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = { Text("ابحث بالاسم أو اسم المستخدم") },
                    modifier = Modifier.fillMaxWidth()
                )
                if (state.searching) {
                    CircularProgressIndicator(modifier = Modifier.align(Alignment.CenterHorizontally))
                } else {
                    LazyColumn(modifier = Modifier.fillMaxWidth().heightIn(max = 320.dp)) {
                        items(state.searchResults, key = { it.id }) { user ->
                            UserRow(user) { onOpen(user.id) }
                        }
                    }
                }
                state.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                TextButton(onClick = onDismiss, modifier = Modifier.align(Alignment.End)) { Text("إلغاء") }
            }
        }
    }
}

@Composable
private fun NewGroupDialog(
    state: ChatsUiState,
    onSearch: (String) -> Unit,
    onDismiss: () -> Unit,
    onCreate: (String, String, List<String>) -> Unit
) {
    var name by rememberSaveable { mutableStateOf("") }
    var description by rememberSaveable { mutableStateOf("") }
    var query by rememberSaveable { mutableStateOf("") }
    val selected = remember { mutableStateListOf<User>() }
    LaunchedEffect(query) { onSearch(query) }
    Dialog(onDismissRequest = onDismiss) {
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(20.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("مجموعة جديدة", style = MaterialTheme.typography.titleLarge)
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("اسم المجموعة") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("الوصف") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = { Text("إضافة أعضاء") },
                    modifier = Modifier.fillMaxWidth()
                )
                if (selected.isNotEmpty()) {
                    Text("المحدد: ${selected.joinToString { it.name }}")
                }
                LazyColumn(modifier = Modifier.fillMaxWidth().heightIn(max = 240.dp)) {
                    items(state.searchResults, key = { it.id }) { user ->
                        val isSelected = selected.any { it.id == user.id }
                        UserRow(
                            user = user,
                            trailing = {
                                Icon(
                                    imageVector = if (isSelected) Icons.Default.Check else Icons.Default.Add,
                                    contentDescription = if (isSelected) "محدد" else "إضافة"
                                )
                            },
                            onClick = {
                                if (isSelected) selected.removeAll { it.id == user.id }
                                else selected.add(user)
                            }
                        )
                    }
                }
                state.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                Row(horizontalArrangement = Arrangement.End, modifier = Modifier.fillMaxWidth()) {
                    TextButton(onClick = onDismiss) { Text("إلغاء") }
                    Button(
                        onClick = { onCreate(name, description, selected.map { it.id }) },
                        enabled = name.isNotBlank() && selected.isNotEmpty() && !state.actionLoading
                    ) {
                        if (state.actionLoading) CircularProgressIndicator(modifier = Modifier.padding(end = 8.dp))
                        Text("إنشاء المجموعة")
                    }
                }
            }
        }
    }
}

@Composable
private fun UserRow(
    user: User,
    trailing: (@Composable () -> Unit)? = null,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        ChatlyAvatar(avatar = user.avatar, name = user.name, size = 40.dp)
        Column(modifier = Modifier.weight(1f).padding(horizontal = 12.dp)) {
            Text(user.name, fontWeight = FontWeight.SemiBold)
            Text("@${user.username ?: ""}", style = MaterialTheme.typography.bodySmall)
        }
        trailing?.invoke()
    }
}
