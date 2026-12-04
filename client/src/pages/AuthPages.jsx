import { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail, User, Phone, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authAPI } from '../services/api';
import { ArchithaLogo, TempleDivider } from '../components/common/HeritageMotifs';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
    .or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-[80vh] silk-weave-bg flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] p-7 sm:p-9">
        <div className="flex justify-center mb-4">
          <ArchithaLogo compact />
        </div>
        <TempleDivider />
        <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-center text-[#332C38]">
          {title}
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-center text-[#887F8E]">{subtitle}</p>
        <div className="mt-7">{children}</div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data) => {
    try {
      const res = await login(data);
      showToast(`Welcome back, ${res.user.name.split(' ')[0]}!`, 'success');
      navigate(res.user.role === 'ADMIN' && from === '/' ? '/admin' : from, { replace: true });
    } catch (err) {
      showToast(err.message || 'Invalid credentials', 'error');
    }
  };

  return (
    <AuthShell title="Welcome Back" subtitle="Sign in to your ARCHITHA silk bangle account">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#332C38] mb-1">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              {...register('email')}
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
            />
          </div>
          {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-[#332C38]">Password</label>
            <Link to="/forgot-password" className="text-xs text-[#9277B7] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              {...register('password')}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
            />
          </div>
          {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7A5DA0] transition-colors disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Helpful Demo Quick-Fill for Development/Evaluation */}
      <div className="mt-6 p-3.5 rounded-2xl bg-[#F8F3EA] border border-[#E7D8C5] text-[11px] space-y-2">
        <p className="font-semibold text-[#332C38]">Seeded Demo Accounts (Quick Fill):</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setValue('email', 'ananya.rao@example.com');
              setValue('password', 'Customer@123');
            }}
            className="px-3 py-1 rounded-full bg-[#FFFEFC] border border-[#E7D8C5] hover:border-[#9277B7] text-[#332C38]"
          >
            Customer Demo
          </button>
          <button
            type="button"
            onClick={() => {
              setValue('email', 'admin@archithabangles.in');
              setValue('password', 'Admin@Architha2026');
            }}
            className="px-3 py-1 rounded-full bg-[#332C38] text-[#FFFEFC] hover:bg-[#9277B7]"
          >
            Admin Demo
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-[#887F8E]">
        New to ARCHITHA?{' '}
        <Link to="/register" className="text-[#9277B7] font-semibold hover:underline">
          Create an Account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (data) => {
    try {
      await registerUser(data);
      showToast('Account created! Welcome to ARCHITHA.', 'success');
      navigate('/account', { replace: true });
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
    }
  };

  return (
    <AuthShell title="Join ARCHITHA" subtitle="Handcrafted South Indian silk thread bangles in Karnataka">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#332C38] mb-1">Full Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              {...register('name')}
              placeholder="e.g., Meera Krishnan"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
            />
          </div>
          {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#332C38] mb-1">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              {...register('email')}
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
            />
          </div>
          {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#332C38] mb-1">
            Mobile Number (India)
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              maxLength={10}
              {...register('phone')}
              placeholder="10-digit mobile number"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
            />
          </div>
          {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#332C38] mb-1">Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              {...register('password')}
              placeholder="Minimum 8 characters"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
            />
          </div>
          {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7A5DA0]"
        >
          {isSubmitting ? 'Creating account...' : 'Create Account'} <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#887F8E]">
        Already have an account?{' '}
        <Link to="/login" className="text-[#9277B7] font-semibold hover:underline">
          Sign In
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword(email);
      setSubmitted(true);
      if (res.devResetToken) setDevToken(res.devResetToken);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Forgot Password" subtitle="We'll send you a secure reset link">
      {submitted ? (
        <div className="text-center space-y-4 text-sm">
          <p className="text-[#332C38]">
            If an account matches <strong>{email}</strong>, password reset instructions have been prepared.
          </p>
          {devToken && (
            <Link
              to={`/reset-password?token=${devToken}`}
              className="inline-block px-5 py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium"
            >
              Open Dev Reset Link
            </Link>
          )}
          <div>
            <Link to="/login" className="text-xs text-[#9277B7] underline">
              Back to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your registered email"
            className="w-full px-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.resetPassword({ token, password });
      showToast(res.message, 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="Choose a fresh password for your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min 8 characters)"
          className="w-full px-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
        />
        <button
          type="submit"
          disabled={loading || !token}
          className="w-full py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium disabled:opacity-50"
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </AuthShell>
  );
}
