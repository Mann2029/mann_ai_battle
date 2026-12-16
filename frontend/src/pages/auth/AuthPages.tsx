import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from '../../schemas/forms';
import { PageMeta } from '../../components/common/PageMeta';
import { Brand } from '../../components/common/Brand';
import { Button } from '../../components/ui/Button';

function AuthFrame({ children }: { children: React.ReactNode }) {
  return <div className="auth-page"><PageMeta title="Sign in or register — CampusOne AI" description="Access campus issue reporting and services." privatePage /><div className="auth-aside"><Brand light /><div className="auth-aside__copy"><span className="auth-aside__glyph"><LockKeyhole size={21} /></span><p className="eyebrow eyebrow--light">CampusOne workspace</p><h1>Less chasing.<br />More clarity.</h1><p>Keep campus reports, updates and useful services in one place.</p><div className="auth-aside__line"><span /><span /><span /></div><small>Accessible by design · English · हिन्दी · ગુજરાતી</small></div><span className="auth-aside__footer">Your campus platform, with clear role boundaries.</span></div><div className="auth-form-side"><div className="auth-form-wrap">{children}<p className="auth-legal-note">By continuing, you acknowledge that the campus service—not this interface—controls account access and record handling.</p></div></div></div>;
}

function FieldError({ children }: { children?: string }) {
  return children ? <span className="field-error" role="alert">{children}</span> : null;
}

export function LoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [serverError, setServerError] = useState('');
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { identity: '', password: '' } });
  async function submit(values: LoginInput) {
    setServerError('');
    try {
      const profile = await signIn(values.identity, values.password);
      const target = (location.state as { from?: string } | null)?.from || (profile.role === 'ADMIN' ? '/admin' : '/app');
      navigate(target, { replace: true });
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : t('auth.invalid'));
    }
  }
  return <AuthFrame><div className="auth-card-head"><span className="auth-symbol"><UserRound size={20} /></span><p className="eyebrow">Welcome back</p><h2>{t('auth.loginTitle')}</h2><p>Use your campus email or username.</p></div>
    {serverError && <div className="alert alert--error" role="alert">{serverError}</div>}
    <form className="form-stack" onSubmit={form.handleSubmit(submit)} noValidate>
      <label className="field"><span>{t('auth.identity')}</span><span className="field__input-wrap"><Mail size={17} aria-hidden="true" /><input autoComplete="username" inputMode="email" {...form.register('identity')} aria-invalid={!!form.formState.errors.identity} /></span><FieldError>{form.formState.errors.identity?.message}</FieldError></label>
      <label className="field"><span>{t('auth.password')}</span><span className="field__input-wrap"><LockKeyhole size={17} aria-hidden="true" /><input type={visible ? 'text' : 'password'} autoComplete="current-password" {...form.register('password')} aria-invalid={!!form.formState.errors.password} /><button className="field-eye" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></span><FieldError>{form.formState.errors.password?.message}</FieldError></label>
      <Button type="submit" fullWidth disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Signing in…' : t('nav.login')}</Button>
    </form><p className="auth-switch">{t('auth.noAccount')} <Link to="/register">{t('nav.getStarted')}</Link></p>
  </AuthFrame>;
}

export function RegisterPage() {
  const { t } = useTranslation();
  const { register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [serverError, setServerError] = useState('');
  const form = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { username: '', email: '', password: '', confirmPassword: '' } });
  async function submit(values: RegisterInput) {
    setServerError('');
    try {
      await createAccount({ username: values.username, email: values.email, password: values.password });
      navigate('/app', { replace: true });
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : 'We could not create your account. Please check your details.');
    }
  }
  return <AuthFrame><div className="auth-card-head"><span className="auth-symbol"><UserRound size={20} /></span><p className="eyebrow">Student access</p><h2>{t('auth.registerTitle')}</h2><p>Use the details associated with your student account.</p></div>
    <div className="notice notice--quiet">{t('auth.studentOnly')}</div>{serverError && <div className="alert alert--error" role="alert">{serverError}</div>}
    <form className="form-stack" onSubmit={form.handleSubmit(submit)} noValidate>
      <label className="field"><span>{t('auth.username')}</span><span className="field__input-wrap"><UserRound size={17} aria-hidden="true" /><input autoComplete="username" {...form.register('username')} aria-invalid={!!form.formState.errors.username} /></span><FieldError>{form.formState.errors.username?.message}</FieldError></label>
      <label className="field"><span>{t('auth.email')}</span><span className="field__input-wrap"><Mail size={17} aria-hidden="true" /><input type="email" autoComplete="email" {...form.register('email')} aria-invalid={!!form.formState.errors.email} /></span><FieldError>{form.formState.errors.email?.message}</FieldError></label>
      <label className="field"><span>{t('auth.password')} <small>At least 12 characters</small></span><span className="field__input-wrap"><LockKeyhole size={17} aria-hidden="true" /><input type={visible ? 'text' : 'password'} autoComplete="new-password" {...form.register('password')} aria-invalid={!!form.formState.errors.password} /><button className="field-eye" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></span><FieldError>{form.formState.errors.password?.message}</FieldError></label>
      <label className="field"><span>{t('auth.confirmPassword')}</span><span className="field__input-wrap"><LockKeyhole size={17} aria-hidden="true" /><input type={visible ? 'text' : 'password'} autoComplete="new-password" {...form.register('confirmPassword')} aria-invalid={!!form.formState.errors.confirmPassword} /></span><FieldError>{form.formState.errors.confirmPassword?.message}</FieldError></label>
      <Button type="submit" fullWidth disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Creating account…' : 'Create student account'}</Button>
    </form><p className="auth-switch">{t('auth.haveAccount')} <Link to="/login">{t('nav.login')}</Link></p>
  </AuthFrame>;
}
