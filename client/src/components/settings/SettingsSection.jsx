import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, Lock, Bell, Palette, KeyRound, LogOut, ChevronRight, Camera, Trash2, Shield, Info, Monitor, Sun, Moon, Check, Languages } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useUI } from '../../context/UIContext';
import { useNotifications } from '../../context/NotificationContext';
import { authApi, userApi } from '../../services/api';
import { Avatar, Button, Field, SectionHeader, Toggle, inputCls } from '../common/ui';
import { WALLPAPERS } from '../../config';
import { useLanguage, availableLanguages, languageNativeName, currentLocale, t } from '../../i18n';

function Row({ icon: Icon, title, subtitle, onClick, danger }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-5 px-6 py-4 text-left hover:bg-hover ${danger ? 'text-danger' : ''}`}>
      <Icon size={22} className={danger ? '' : 'text-icon'} />
      <div className="min-w-0 flex-1 border-b border-line pb-4 -mb-4">
        <div className="text-[16px]">{title}</div>
        {subtitle && <div className="truncate text-[13px] text-ink-2">{subtitle}</div>}
      </div>
      {!danger && <ChevronRight size={18} className="text-ink-2" />}
    </button>
  );
}

function useSave() {
  const { setUser } = useAuth();
  const ui = useUI();
  return async (fn, msg) => {
    try {
      const r = await fn();
      if (r?.user) setUser(r.user);
      if (msg) ui.success(msg);
      return true;
    } catch (err) {
      ui.error(err.message);
      return false;
    }
  };
}

function ProfileSettings() {
  const { user } = useAuth();
  const save = useSave();
  const { register, handleSubmit, formState } = useForm({
    defaultValues: { name: user.name, about: user.about, username: user.username, email: user.email, phone: user.phone },
  });
  const onSubmit = (values) => save(() => userApi.update(values), t('profile.saved'));

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col items-center gap-3">
        <label className="relative cursor-pointer" title={t("profile.changePhoto")}>
          <Avatar user={user} src={user.avatar?.url} size={170} />
          <span className="absolute right-3 bottom-3 grid h-11 w-11 place-items-center rounded-full bg-brand text-white shadow">
            <Camera size={20} />
          </span>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => e.target.files?.[0] && save(() => userApi.updateAvatar(e.target.files[0]), t('profile.photoUpdated'))} />
        </label>
        {user.avatar && (
          <button onClick={() => save(() => userApi.removeAvatar(), t('profile.photoRemoved'))} className="flex items-center gap-1 text-sm text-danger">
            <Trash2 size={14} /> {t('profile.removePhoto')}
          </button>
        )}
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label={t("profile.name")} error={formState.errors.name?.message}>
          <input className={inputCls} maxLength={50} {...register('name', { required: t('profile.nameRequired') })} />
        </Field>
        <Field label={t("profile.about")}>
          <input className={inputCls} maxLength={140} {...register('about')} />
        </Field>
        <Field label={t("profile.username")} error={formState.errors.username?.message}>
          <input className={inputCls} {...register('username', { pattern: { value: /^[a-z0-9_.]{3,24}$/, message: t('profile.usernamePattern') } })} />
        </Field>
        <Field label={t("profile.email")}>
          <input type="email" className={inputCls} {...register('email', { required: true })} />
        </Field>
        <Field label={t("profile.phone")}>
          <input type="tel" className={inputCls} {...register('phone', { required: true })} />
        </Field>
        <p className="text-xs text-ink-2">{t('profile.memberSince', { date: new Date(user.createdAt).toLocaleDateString(currentLocale()) })}</p>
        <Button type="submit" loading={formState.isSubmitting} className="w-full">
          {t('profile.saveProfile')}
        </Button>
      </form>
    </div>
  );
}

const VIS = () => [
  { value: 'everyone', label: t('privacy.everyone') },
  { value: 'contacts', label: t('privacy.myContacts') },
  { value: 'nobody', label: t('privacy.nobody') },
];

function Choice({ title, value, options, onChange }) {
  return (
    <div className="border-b border-line px-6 py-4">
      <div className="mb-2 text-[15px]">{title}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.value} onClick={() => onChange(o.value)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${value === o.value ? 'border-brand bg-brand/10 text-brand-dark dark:text-accent' : 'border-line text-ink-2 hover:bg-hover'}`}>
            {value === o.value && <Check size={14} />}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function BlockedContacts() {
  const { setUser } = useAuth();
  const ui = useUI();
  const [list, setList] = useState(null);
  useEffect(() => {
    userApi
      .blocked()
      .then((r) => setList(r.users))
      .catch(() => setList([]));
  }, []);
  const unblock = async (u) => {
    try {
      const r = await userApi.unblock(u.id);
      setUser(r.user);
      setList((l) => l.filter((x) => x.id !== u.id));
      ui.success(t('privacy.unblocked', { name: u.name }));
    } catch (err) {
      ui.error(err.message);
    }
  };
  return (
    <div className="border-b border-line px-6 py-4">
      <div className="mb-2 text-[15px]">{t("privacy.blockedContacts")}</div>
      {list === null ? (
        <p className="text-sm text-ink-2">{t("common.loading")}</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-ink-2">{t('privacy.noneBlocked')}</p>
      ) : (
        <div>
          {list.map((u) => (
            <div key={u.id} className="flex items-center gap-3 py-2">
              <Avatar user={u} size={36} />
              <span className="min-w-0 flex-1 truncate text-sm">{u.name}</span>
              <Button variant="secondary" onClick={() => unblock(u)}>
                {t('chat.unblockBtn')}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PrivacySettings() {
  const { user } = useAuth();
  const save = useSave();
  const p = user.privacy || {};
  const set = (patch) => save(() => userApi.privacy(patch));
  return (
    <div>
      <p className="px-6 py-4 text-sm text-ink-2">{t('privacy.contactsNote')}</p>
      <Choice title={t("privacy.lastSeen")} value={p.lastSeen} options={VIS()} onChange={(v) => set({ lastSeen: v })} />
      <Choice title={t("privacy.onlineStatus")} value={p.online} options={VIS()} onChange={(v) => set({ online: v })} />
      <Choice title={t("privacy.profilePhoto")} value={p.profilePhoto} options={VIS()} onChange={(v) => set({ profilePhoto: v })} />
      <Choice title={t("privacy.about")} value={p.about} options={VIS()} onChange={(v) => set({ about: v })} />
      <Choice
        title={t("privacy.statusAudience")}
        value={p.status}
        options={[
          { value: 'contacts', label: t('privacy.myContacts') },
          { value: 'everyone', label: t('privacy.everyoneIChat') },
        ]}
        onChange={(v) => set({ status: v })}
      />
      <Toggle label={t("privacy.readReceipts")} description={t("privacy.readReceiptsDesc")} checked={p.readReceipts !== false} onChange={(v) => set({ readReceipts: v })} />
      <BlockedContacts />
    </div>
  );
}

function NotificationSettings() {
  const { user } = useAuth();
  const save = useSave();
  const { requestBrowserPermission } = useNotifications();
  const s = user.notificationSettings || {};
  const set = (patch) => save(() => userApi.notificationSettings(patch));
  const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  return (
    <div>
      <Toggle label={t("notifSettings.messages")} description={t("notifSettings.messagesDesc")} checked={s.messages !== false} onChange={(v) => set({ messages: v })} />
      <Toggle label={t("notifSettings.groups")} description={t("notifSettings.groupsDesc")} checked={s.groups !== false} onChange={(v) => set({ groups: v })} />
      <Toggle label={t("notifSettings.calls")} description={t("notifSettings.callsDesc")} checked={s.calls !== false} onChange={(v) => set({ calls: v })} />
      <Toggle label={t("notifSettings.sounds")} description={t("notifSettings.soundsDesc")} checked={s.sound !== false} onChange={(v) => set({ sound: v })} />
      <Toggle label={t("notifSettings.preview")} description={t("notifSettings.previewDesc")} checked={s.showPreview !== false} onChange={(v) => set({ showPreview: v })} />
      <Toggle label={t("notifSettings.browser")} description={t("notifSettings.browserDesc")} checked={s.browser !== false} onChange={(v) => set({ browser: v })} />
      <div className="px-6 py-4 text-sm text-ink-2">
        {t('notifSettings.permission')} <b>{perm}</b>
        {perm === 'default' && (
          <Button variant="secondary" className="ml-3" onClick={requestBrowserPermission}>
            {t('notifSettings.allow')}
          </Button>
        )}
        {perm === 'denied' && <p className="mt-1">{t('notifSettings.blocked')}</p>}
      </div>
    </div>
  );
}

function ChatSettings() {
  const { theme, setTheme, wallpaper, fontSize, enterToSend, savePreference } = useTheme();
  return (
    <div>
      <div className="px-6 py-4">
        <div className="mb-3 text-[15px]">{t("chatSettings.theme")}</div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { v: 'light', label: t('chatSettings.light'), icon: Sun },
            { v: 'dark', label: t('chatSettings.dark'), icon: Moon },
            { v: 'system', label: t('chatSettings.system'), icon: Monitor },
          ].map((t) => (
            <button key={t.v} onClick={() => setTheme(t.v)} className={`flex flex-col items-center gap-1.5 rounded-xl border py-3 text-sm ${theme === t.v ? 'border-brand bg-brand/10' : 'border-line hover:bg-hover'}`}>
              <t.icon size={20} /> {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="px-6 py-4">
        <div className="mb-3 text-[15px]">{t("chatSettings.wallpaper")}</div>
        <div className="grid grid-cols-4 gap-2">
          {WALLPAPERS.map((w) => (
            <button key={w.id} onClick={() => savePreference({ wallpaper: w.id })} title={w.label} className={`wallpaper-${w.id} relative h-16 rounded-lg border-2 ${wallpaper === w.id ? 'border-brand' : 'border-line'}`}>
              {wallpaper === w.id && <Check size={18} className="absolute top-1 right-1 text-brand" />}
              <span className="absolute inset-x-0 bottom-1 text-center text-[11px] text-ink-2">{w.label}</span>
            </button>
          ))}
        </div>
      </div>
      <Choice
        title={t("chatSettings.fontSize")}
        value={fontSize}
        options={[
          { value: 'small', label: t('chatSettings.small') },
          { value: 'medium', label: t('chatSettings.medium') },
          { value: 'large', label: t('chatSettings.large') },
        ]}
        onChange={(v) => savePreference({ fontSize: v })}
      />
      <Toggle label={t("chatSettings.enterToSend")} description={t("chatSettings.enterToSendDesc")} checked={enterToSend} onChange={(v) => savePreference({ enterToSend: v })} />
    </div>
  );
}

function SecuritySettings() {
  const ui = useUI();
  const { logout } = useAuth();
  const { register, handleSubmit, reset, watch, formState } = useForm({ defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  const onSubmit = async (values) => {
    try {
      await authApi.changePassword(values);
      reset();
      ui.success(t('security.passwordChanged'));
    } catch (err) {
      ui.error(err.message);
    }
  };
  return (
    <div className="space-y-8 p-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <h3 className="font-medium">{t("security.changePassword")}</h3>
        <Field label={t("security.currentPassword")}>
          <input type="password" autoComplete="current-password" className={inputCls} {...register('currentPassword', { required: true })} />
        </Field>
        <Field label={t("security.newPassword")} error={formState.errors.newPassword?.message}>
          <input
            type="password"
            autoComplete="new-password"
            className={inputCls}
            {...register('newPassword', { required: true, minLength: { value: 8, message: t('security.minChars') }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || t('security.lettersNumbers') })}
          />
        </Field>
        <Field label={t("security.confirmNewPassword")} error={formState.errors.confirmPassword?.message}>
          <input type="password" autoComplete="new-password" className={inputCls} {...register('confirmPassword', { validate: (v) => v === watch('newPassword') || t('security.passwordsDontMatch') })} />
        </Field>
        <Button type="submit" loading={formState.isSubmitting}>
          {t('security.updatePassword')}
        </Button>
      </form>
      <div className="space-y-2 border-t border-line pt-6">
        <h3 className="font-medium">{t("security.sessions")}</h3>
        <p className="text-sm text-ink-2">{t("security.sessionsDesc")}</p>
        <Button
          variant="danger"
          onClick={async () => (await ui.confirm({ title: t('settings.logoutAllTitle'), confirmLabel: t('settings.logoutAllConfirm'), danger: true })) && logout(true)}
        >
          <LogOut size={16} /> {t('settings.logoutAllConfirm')}
        </Button>
      </div>
    </div>
  );
}

function About() {
  return (
    <div className="space-y-3 p-6 text-sm leading-relaxed text-ink-2">
      <p>{t('about.p1')}</p>
      <p>{t('about.p2')}</p>
    </div>
  );
}

function LanguageSettings() {
  const { lang, setLang } = useLanguage();
  const langs = availableLanguages();
  return (
    <div>
      {langs.map((code) => (
        <button
          key={code}
          onClick={() => setLang(code)}
          className={`flex w-full items-center gap-3 px-6 py-3.5 text-left hover:bg-hover ${code === lang ? 'text-brand' : ''}`}
        >
          <span className="flex-1 text-[15px]">{languageNativeName(code)}</span>
          <span className="text-[13px] text-ink-2">{code}</span>
          {code === lang && <Check size={18} />}
        </button>
      ))}
    </div>
  );
}

const PAGES = () => ({
  profile: { title: t('settings.profileTitle'), el: ProfileSettings },
  privacy: { title: t('settings.privacyTitle'), el: PrivacySettings },
  notifications: { title: t('settings.notificationsTitle'), el: NotificationSettings },
  chats: { title: t('settings.chatsTitle'), el: ChatSettings },
  language: { title: t('settings.languageTitle'), el: LanguageSettings },
  security: { title: t('settings.securityTitle'), el: SecuritySettings },
  about: { title: t('settings.aboutTitle'), el: About },
});

export default function SettingsSection({ initial, onBack }) {
  const [page, setPage] = useState(initial);
  const { user, logout } = useAuth();
  const ui = useUI();

  if (page && PAGES()[page]) {
    const P = PAGES()[page].el;
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <SectionHeader title={PAGES()[page].title} onBack={() => (initial === page ? onBack() : setPage(null))} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <P />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SectionHeader title={t("settings.title")} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <button onClick={() => setPage('profile')} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-hover">
          <Avatar user={user} size={64} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg">{user.name}</div>
            <div className="truncate text-sm text-ink-2">{user.about}</div>
          </div>
        </button>
        <div className="mt-2">
          <Row icon={User} title={t('settings.profileTitle')} subtitle={t('settings.profileSubtitle')} onClick={() => setPage('profile')} />
          <Row icon={Lock} title={t('settings.privacyTitle')} subtitle={t('settings.privacySubtitle')} onClick={() => setPage('privacy')} />
          <Row icon={Bell} title={t('settings.notificationsTitle')} subtitle={t('settings.notificationsSubtitle')} onClick={() => setPage('notifications')} />
          <Row icon={Palette} title={t('settings.chatsTitle')} subtitle={t('settings.chatsSubtitle')} onClick={() => setPage('chats')} />
          <Row icon={Languages} title={t('settings.languageTitle')} subtitle={t('settings.languageSubtitle')} onClick={() => setPage('language')} />
          <Row icon={KeyRound} title={t('settings.securityTitle')} subtitle={t('settings.securitySubtitle')} onClick={() => setPage('security')} />
          <Row icon={Info} title={t('settings.aboutTitle')} subtitle={t('settings.aboutSubtitle')} onClick={() => setPage('about')} />
          <Row
            icon={LogOut}
            title={t('settings.logoutConfirm')}
            danger
            onClick={async () => (await ui.confirm({ title: t('settings.logoutTitle'), confirmLabel: t('settings.logoutConfirm'), danger: true })) && logout()}
          />
        </div>
        <p className="flex items-center justify-center gap-1.5 py-6 text-xs text-ink-2">
          <Shield size={12} /> {t('settings.signedInAs', { email: user.email })}
        </p>
      </div>
    </div>
  );
}
