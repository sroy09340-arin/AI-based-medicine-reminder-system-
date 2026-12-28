import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { Button, Card } from '../components/common/UI';
import { ErrorBanner, FormField, inputClass } from '../components/common/Feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateLoginForm } from '../utils/validation';
import { extractApiError } from '../api/client';

export function LoginPage() {
  const { login, isAuthenticated, isAdmin, authNotice, clearAuthNotice } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fromPath = location.state?.from?.pathname;
  const wasUnauthorized = Boolean(location.state?.unauthorized);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin/users' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (authNotice) {
      setFormError(authNotice);
      clearAuthNotice();
    } else if (wasUnauthorized) {
      setFormError('Please log in to access that page.');
    }
  }, [authNotice, clearAuthNotice, wasUnauthorized]);

  const handleChange = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const me = await login({
        username: values.username.trim(),
        password: values.password,
      });
      const adminUser =
        me.role === 'admin' || me.is_staff === true || me.is_superuser === true;
      toast.success(`Welcome back, ${me.first_name || me.username}!`);
      if (adminUser) {
        navigate('/admin/users', { replace: true });
      } else {
        navigate(fromPath && !fromPath.startsWith('/admin') ? fromPath : '/dashboard', {
          replace: true,
        });
      }
    } catch (err) {
      setFormError(extractApiError(err, 'Invalid username or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9]">
      <PublicHeader />

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <Card className="w-full max-w-[440px] p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#1B365D]">Welcome back</h1>
            <p className="mt-1 text-sm text-[#5C6675]">Log in to see today&apos;s doses</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            <ErrorBanner message={formError} />

            <FormField
              label="Username"
              htmlFor="login-username"
              error={errors.username}
              required
            >
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                placeholder="Enter your username"
                value={values.username}
                onChange={handleChange('username')}
                className={inputClass(Boolean(errors.username))}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="login-password"
              error={errors.password}
              required
            >
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={values.password}
                  onChange={handleChange('password')}
                  className={`${inputClass(Boolean(errors.password))} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center text-[#5C6675] hover:text-[#1B365D]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="mt-2 w-full">
              {submitting ? 'Logging in...' : 'Log in'}
            </Button>

            <p className="mt-2 text-center text-sm text-[#5C6675]">
              New here?{' '}
              <Link to="/register" className="font-semibold text-[#0F888D] hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </Card>
      </main>
    </div>
  );
}
