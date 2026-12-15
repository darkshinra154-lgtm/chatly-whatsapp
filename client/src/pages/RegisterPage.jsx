import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { Avatar, Button, Field, inputCls } from '../components/common/ui';
import { useAuth } from '../context/AuthContext';
import { t } from '../i18n';

export default function RegisterPage() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(null);
  const { register, handleSubmit, watch, formState } = useForm({
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });
  const errors = formState.errors;

  useEffect(() => {
    if (!avatar) return setPreview(null);
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const onSubmit = async (values) => {
    setError('');
    try {
      await signUp(values, avatar);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout
      title={t('auth.createTitle')}
      subtitle={t('auth.createSubtitle')}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-medium text-brand hover:underline">
            {t('auth.logIn')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="flex justify-center">
          <label className="relative cursor-pointer" title={t('auth.addPhoto')}>
            <Avatar name={watch('name') || '?'} src={preview} size={84} />
            <span className="absolute right-0 bottom-0 grid h-8 w-8 place-items-center rounded-full bg-brand text-white shadow">
              <Camera size={16} />
            </span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => setAvatar(e.target.files?.[0] || null)} />
          </label>
        </div>
        <Field label={t('auth.fullName')} error={errors.name?.message}>
          <input className={inputCls} autoComplete="name" {...register('name', { required: t('auth.nameRequired'), maxLength: { value: 50, message: t('auth.max50') } })} />
        </Field>
        <Field label={t('auth.emailAddress')} error={errors.email?.message}>
          <input type="email" className={inputCls} autoComplete="email" {...register('email', { required: t('auth.emailRequired'), pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('auth.enterValidEmail') } })} />
        </Field>
        <Field label={t('auth.phoneNumber')} error={errors.phone?.message} hint={t('auth.phoneHint')}>
          <input
            type="tel"
            className={inputCls}
            autoComplete="tel"
            placeholder="+92 300 1234567"
            {...register('phone', {
              required: t('auth.phoneRequired'),
              validate: (v) => /^\+?[0-9]{10,15}$/.test(v.replace(/[\s\-()]/g, '')) || t('auth.enterDigits'),
            })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.password')} error={errors.password?.message}>
            <input
              type="password"
              className={inputCls}
              autoComplete="new-password"
              {...register('password', {
                required: t('auth.passwordRequired'),
                minLength: { value: 8, message: t('auth.atLeast8') },
                validate: (v) => (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || t('auth.lettersAndNumbers'),
              })}
            />
          </Field>
          <Field label={t('auth.confirmPassword')} error={errors.confirmPassword?.message}>
            <input type="password" className={inputCls} autoComplete="new-password" {...register('confirmPassword', { validate: (v) => v === watch('password') || t('auth.passwordsNoMatch') })} />
          </Field>
        </div>
        {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" className="w-full" loading={formState.isSubmitting}>
          {t('auth.createAccount')}
        </Button>
      </form>
    </AuthLayout>
  );
}
