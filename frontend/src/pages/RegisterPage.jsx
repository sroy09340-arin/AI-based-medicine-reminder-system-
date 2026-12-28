import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { Button, Card } from '../components/common/UI';
import { ErrorBanner, FormField, inputClass } from '../components/common/Feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateRegisterForm } from '../utils/validation';
import { splitFullName } from '../utils/doseUtils';
import { extractApiError, extractFieldErrors } from '../api/client';

export function RegisterPage() {
  const { register, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedDisclaimer: true,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const { first_name, last_name } = splitFullName(values.fullName);
      await register({
        username: values.username.trim(),
        email: values.email.trim(),
        first_name,
        last_name,
        password: values.password,
      });

      // Automatically sign the new user in via JWT login endpoint
      try {
        await login({
          username: values.username.trim(),
          password: values.password,
        });
        toast.success('Account created! Welcome to MediRemind.');
        navigate('/dashboard', { replace: true });
      } catch {
        toast.success('Account created! Please log in with your credentials.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length) {
        setErrors((prev) => ({
          ...prev,
          fullName: fieldErrs.first_name || fieldErrs.last_name || prev.fullName,
          username: fieldErrs.username || prev.username,
          email: fieldErrs.email || prev.email,
          password: fieldErrs.password || prev.password,
        }));
      }
      setFormError(extractApiError(err, 'Could not create your account. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9]">
      <PublicHeader />

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <Card className="w-full max-w-[460px] p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#1B365D]">Create your account</h1>
            <p className="mt-1 text-sm text-[#5C6675]">
              Start getting smarter medicine reminders
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            <ErrorBanner message={formError} />

            <FormField
              label="Full name"
              htmlFor="register-full-name"
              error={errors.fullName}
              required
            >
              <input
                id="register-full-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Alex Rahman"
                value={values.fullName}
                onChange={handleChange('fullName')}
                className={inputClass(Boolean(errors.fullName))}
              />
            </FormField>

            <FormField
              label="Username"
              htmlFor="register-username"
              error={errors.username}
              hint="Used to log in with our Django JWT authentication API."
              required
            >
              <input
                id="register-username"
                type="text"
                autoComplete="username"
                placeholder="e.g. alex_rahman"
                value={values.username}
                onChange={handleChange('username')}
                className={inputClass(Boolean(errors.username))}
              />
            </FormField>

            <FormField
              label="Email address"
              htmlFor="register-email"
              error={errors.email}
              required
            >
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={values.email}
                onChange={handleChange('email')}
                className={inputClass(Boolean(errors.email))}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="register-password"
              error={errors.password}
              hint="At least 8 characters; cannot be only numbers."
              required
            >
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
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

            <FormField
              label="Confirm password"
              htmlFor="register-confirm-password"
              error={errors.confirmPassword}
              required
            >
              <input
                id="register-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={values.confirmPassword}
                onChange={handleChange('confirmPassword')}
                className={inputClass(Boolean(errors.confirmPassword))}
              />
            </FormField>

            <div className="pt-1">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#222222]">
                <input
                  type="checkbox"
                  checked={values.acceptedDisclaimer}
                  onChange={handleChange('acceptedDisclaimer')}
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#0F888D]"
                />
                <span>I understand this app does not give medical advice</span>
              </label>
              {errors.acceptedDisclaimer && (
                <p className="mt-1 text-xs font-medium text-[#C0392B]" role="alert">
                  {errors.acceptedDisclaimer}
                </p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="mt-2 w-full">
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>

            <p className="mt-2 text-center text-sm text-[#5C6675]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#0F888D] hover:underline">
                Log in
              </Link>
            </p>
          </form>
        </Card>
      </main>
    </div>
  );
}
