import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Compass, CheckCircle2, ArrowRight, ShieldCheck, BarChart3, CalendarClock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, getFieldErrors } from '../api/client.js';

const getSafeRedirectPath = (value) => {
  if (typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || /[\\\t\r\n]/.test(value)) {
    return '/';
  }
  return value;
};

export const AuthPage = ({ mode = 'login' }) => {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getSafeRedirectPath(location.state?.from?.pathname);

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (submitError) setSubmitError('');
  };

  const validate = () => {
    const next = {};
    if (isRegister && form.name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (isRegister ? form.password.length < 8 : !form.password) {
      next.password = isRegister
        ? 'Password must be at least 8 characters.'
        : 'Password is required.';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      if (isRegister) {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        toast.success('Account created! Welcome to ApplyFlow.');
      } else {
        await login({
          email: form.email.trim(),
          password: form.password,
        });
        toast.success('Welcome back!');
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err) }));
      setSubmitError(getErrorMessage(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasError) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 bg-white placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 grid lg:grid-cols-2">
      {/* Brand showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 text-white p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #6366f1 0%, transparent 45%), radial-gradient(circle at 80% 80%, #0ea5e9 0%, transparent 40%)',
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">ApplyFlow</p>
            <p className="text-xs text-slate-400">Job Application & Placement Tracker</p>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Every application, interview, and offer in one calm workspace.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Replace messy spreadsheets with structured pipeline tracking, interview prep notes, and real-time progress analytics powered by MongoDB.
          </p>
          <ul className="space-y-3 pt-2">
            {[
              { icon: BarChart3, text: 'Live status breakdowns and monthly trends from MongoDB' },
              { icon: CalendarClock, text: 'Upcoming interview countdowns and round outcomes' },
              { icon: ShieldCheck, text: 'Private, account-scoped data with httpOnly JWT sessions' },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-3 text-sm text-slate-200">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-indigo-300">
                  <item.icon className="h-4 w-4" />
                </div>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          Built with MongoDB, Express.js, React.js & Node.js
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900 leading-none">ApplyFlow</p>
              <p className="text-xs text-slate-500 mt-1">Placement Tracker</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-7 sm:p-8 shadow-sm">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {isRegister ? 'Create your account' : 'Sign in to ApplyFlow'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {isRegister
                ? 'Start organizing your job search in under a minute.'
                : 'Track your applications, interviews, and offers.'}
            </p>

            {submitError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {isRegister && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={handleChange('name')}
                    placeholder="Your full name"
                    className={inputClass(errors.name)}
                  />
                  {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="you@example.com"
                  className={inputClass(errors.email)}
                />
                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder={isRegister ? 'Minimum 8 characters' : 'Enter your password'}
                  className={inputClass(errors.password)}
                />
                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors mt-2"
              >
                {submitting
                  ? isRegister
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isRegister
                  ? 'Create account'
                  : 'Sign in'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              {isRegister ? 'Already have an account? ' : "Don't have an account? "}
              <Link
                to={isRegister ? '/login' : '/register'}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                {isRegister ? 'Sign in' : 'Create one'}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
