import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { Button, Field, inputCls } from '../components/common/ui';
import { useAuth } from '../context/AuthContext';
import { t } from '../i18n';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const { register, handleSubmit, formState } = useForm({ defaultValues: { identifier: '', password: '' } });

  const onSubmit = async ({ identifier, password }) => {
    setError('');
    try {
      await login(identifier.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout
      title={t('auth.welcomeBack')}
      subtitle={t('auth.loginSubtitle')}
      footer={
        <>
          {t('auth.newToChatly')}{' '}
          <Link to="/register" className="font-medium text-brand hover:underline">
            {t('auth.createAccount')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label={t('auth.emailOrPhone')} error={formState.errors.identifier?.message}>
          <input className={inputCls} autoComplete="username" autoFocus {...register('identifier', { required: t('auth.enterIdentifier') })} />
        </Field>
        <Field label={t('auth.password')} error={formState.errors.password?.message}>
          <div className="relative">
            <input type={show ? 'text' : 'password'} className={`${inputCls} pr-11`} autoComplete="current-password" {...register('password', { required: t('auth.enterPassword') })} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-3 text-icon" aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-brand hover:underline">
            {t('auth.forgotPassword')}
          </Link>
        </div>
        {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" className="w-full" loading={formState.isSubmitting}>
          {t('auth.logIn')}
        </Button>
      </form>
    </AuthLayout>
  );
}
