import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { Button, Field, inputCls } from '../components/common/ui';
import { authApi } from '../services/api';
import { t } from '../i18n';

export default function ForgotPasswordPage() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState } = useForm({ defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    setError('');
    try {
      setResult(await authApi.forgotPassword(email.trim()));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')} footer={<Link to="/login" className="text-brand hover:underline">{t('auth.backToLogin')}</Link>}>
      {result ? (
        <div className="space-y-4">
          <p className="rounded-lg bg-brand/10 px-4 py-3 text-sm">{result.message}</p>
          {result.devResetUrl && (
            <div className="rounded-lg border border-dashed border-line p-4 text-sm">
              <p className="mb-2 font-medium">{t('auth.devMode')}</p>
              <p className="mb-3 text-ink-2">{t('auth.devLinkNote')}</p>
              <a href={result.devResetUrl} className="break-all text-brand underline">
                {t('auth.openResetLink')}
              </a>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field label={t('auth.emailAddress')} error={formState.errors.email?.message}>
            <input type="email" className={inputCls} autoFocus {...register('email', { required: t('auth.enterEmail') })} />
          </Field>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" loading={formState.isSubmitting}>
            {t('auth.sendResetLink')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
