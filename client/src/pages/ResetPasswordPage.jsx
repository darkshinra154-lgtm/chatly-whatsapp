import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { Button, Field, inputCls } from '../components/common/ui';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { t } from '../i18n';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState } = useForm({ defaultValues: { password: '', confirmPassword: '' } });

  const onSubmit = async (values) => {
    setError('');
    try {
      const r = await authApi.resetPassword({ token, ...values });
      setUser(r.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout title={t('auth.resetTitle')} subtitle={t('auth.resetSubtitle')} footer={<Link to="/login" className="text-brand hover:underline">{t('auth.backToLogin')}</Link>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label={t('auth.newPassword')} error={formState.errors.password?.message}>
          <input
            type="password"
            className={inputCls}
            autoComplete="new-password"
            autoFocus
            {...register('password', {
              required: t('auth.passwordRequired'),
              minLength: { value: 8, message: t('auth.atLeast8') },
              validate: (v) => (/[A-Za-z]/.test(v) && /[0-9]/.test(v)) || t('auth.lettersAndNumbers'),
            })}
          />
        </Field>
        <Field label={t('auth.confirmPassword')} error={formState.errors.confirmPassword?.message}>
          <input type="password" className={inputCls} autoComplete="new-password" {...register('confirmPassword', { validate: (v) => v === watch('password') || t('auth.passwordsNoMatch') })} />
        </Field>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" className="w-full" loading={formState.isSubmitting}>
          {t('auth.resetButton')}
        </Button>
      </form>
    </AuthLayout>
  );
}
