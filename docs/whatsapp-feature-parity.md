# WhatsApp Feature Parity Map (Chatly vs WhatsApp)

A complete inventory of WhatsApp's features, mapped against what Chatly already
has. Use this as the roadmap source of truth for closing the gap with WhatsApp.

Legend: ✅ done · 🟡 partial / different · ❌ missing

## 1. Account & Registration

| WhatsApp feature | Chatly |
|---|---|
| Phone-number registration with SMS/OTP verification | 🟡 email/phone registration, no real OTP |
| Two-step verification (PIN) | ❌ |
| Passkey / biometric login | ❌ |
| Multiple accounts in one app | ❌ |
| Change number, keeping chats | ❌ |
| Account transfer between phones via QR | ❌ |
| Usernames (@handles) + personal PIN | 🟡 username exists, no username lookup |
| Linked devices (up to 4 + phone) | 🟡 JWT sessions + logout-all |

## 2. Core Chatting

| WhatsApp feature | Chatly |
|---|---|
| Text, emoji, timestamps, ✓/✓✓/blue ✓✓ | ✅ |
| Typing & voice-recording indicators | ✅ |
| Unread counters, date separators, infinite-scroll history | ✅ |
| Per-chat drafts, jump-to-message | ✅ |
| Reply (quoted) · forward · edit (15 min) · delete for me/everyone · copy | ✅ |
| Star + starred list · emoji reactions · message info | ✅ |
| Pinned messages inside a chat | ❌ |
| Message translation | ❌ |
| Disappearing messages (24 h / 7 d / 90 d, per-chat + default) | ❌ |
| View once (photos/videos) + screenshot blocking | ❌ |
| Keep in chat | ❌ |
| Chat filters (All / Unread / Favorites / Groups) | 🟡 All/Unread/Groups |
| Archive · pin (3) · mute 8 h/1 week/always · clear · delete | ✅ |
| Mark as unread · export/e-mail chat | ❌ |
| Message yourself | ❌ |
| Chat wallpaper per chat · font size · Enter-to-send | ✅ |

## 3. Media & Sending

| WhatsApp feature | Chatly |
|---|---|
| Photos / videos / documents / audio with previews & captions | ✅ |
| Upload progress · compression · thumbnails | ✅ |
| Sticker packs (built-in + custom) · avatars | ❌ |
| In-chat camera | 🟡 mobile camera capture input |
| Original-quality (HD) photos | ❌ |
| Contact (vCard) sharing | ❌ |
| Live location (15 min – 8 h) + static location | ❌ |
| Polls (single/multiple answers) | ❌ |
| Video notes (round) | ❌ |
| Voice messages: waveform, out-of-chat playback, transcription | 🟡 player with speeds; no waveform/transcription |
| Per-chat media gallery | ❌ |
| Auto-download settings (Wi-Fi / data) | ❌ |

## 4. Calls

| WhatsApp feature | Chatly |
|---|---|
| 1-to-1 voice & video calls (WebRTC) · accept/reject/end · mute · camera | ✅ |
| Call history · missed-call notifications · call messages | ✅ |
| Group calls (up to 32) + group call links | ❌ |
| Screen sharing | ❌ |
| Video backgrounds/effects · noise suppression | ❌ |
| Dedicated Calls tab | 🟡 history only |
| Silence unknown callers · IP-protected calls | ❌ |

## 5. Status

| WhatsApp feature | Chatly |
|---|---|
| Text/image/video status · 24 h expiry · viewer list · reply · audience | ✅ |
| Voice status · music on status · edit after posting | ❌ |

## 6. Groups

| WhatsApp feature | Chatly |
|---|---|
| Create (name/picture/description) · manage members · admins · settings | ✅ |
| System messages · group delivery/read ticks | ✅ |
| Invite links + QR join | ❌ |
| @-mentions with special notification | ❌ |
| Polls & events in groups | ❌ |
| Group media gallery · search members | ❌ |
| Link to a Community | ❌ |

## 7. Channels & Communities

| WhatsApp feature | Chatly |
|---|---|
| Channels (one-way broadcast, reactions, directory) | ✅ (unlimited followers, reactions, discover list) |
| Communities (group of groups + announcement group) | ❌ |
| Broadcast lists | ❌ |

## 8. Privacy & Security

| WhatsApp feature | Chatly |
|---|---|
| Last seen / photo / about audience (Everyone/Contacts/Nobody) | ✅ |
| "My contacts except…" option | ❌ |
| Who can add me to groups | ❌ |
| Block contacts + report spam | ❌ |
| App lock (biometric) + locked chats w/ secret code | ❌ |
| Security-code verification (QR) + change notifications | ❌ |
| End-to-end encrypted backups (password / 64-digit key) | ❌ (no backups) |
| IP protection in calls · silence unknown callers | ❌ |

## 9. Notifications

| WhatsApp feature | Chatly |
|---|---|
| In-app list, badge, toasts, sounds, browser notifications | ✅ |
| Custom tones per chat · reply from notification · AI summaries | ❌ |

## 10. Web / Desktop

| WhatsApp feature | Chatly |
|---|---|
| Browser client, light/dark, responsive | ✅ |
| Multi-device sync + remote logout | 🟡 sessions only |
| Keyboard shortcuts · screen lock | ❌ |

## 11. WhatsApp Business

| WhatsApp feature | Chatly |
|---|---|
| Business profile (category, hours, location, e-mail, website) | ❌ |
| Product catalog + collections | ❌ |
| Quick replies (/shortcuts) · labels · greeting/away messages | ❌ |
| Broadcast lists for customers · message statistics | 🟡 receipts only |
| Meta Verified · Business AI | ❌ |

## 12. Payments & Meta AI

| WhatsApp feature | Chatly |
|---|---|
| WhatsApp Pay (P2P payments in chat) | ❌ |
| Meta AI (chat, image generation, summaries, in-group) | ❌ |

## Suggested development order

1. Block & report + locked chats (small effort, core safety)
2. Channels (biggest visible gap; broadcast model on existing stack)
3. Disappearing messages + view once + polls
4. Group invite links/QR + @-mentions
5. Group calls (extend WebRTC; mesh first, SFU later)
6. Stickers + live location + per-chat media gallery
7. Business profile + catalog + quick replies
8. Real OTP (e.g. Twilio) + encrypted backups
