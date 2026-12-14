import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Mail, Lock, User, Phone, Flame, CheckCircle2 } from 'lucide-react';
import {
  loginUser,
  registerUser,
  googleSignInUser,
  clearAuthError,
} from '../../store/slices/authSlice';
import { fetchCart } from '../../store/slices/cartSlice';
import { fetchWishlist } from '../../store/slices/wishlistSlice';
import { addToast } from '../../store/slices/uiSlice';
import api from '../../lib/api';

function GoogleButton({ onClick, loading }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
    >
      <svg className="h-5 w-5" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      Continue with Google
    </button>
  );
}

export function LoginPage({ initialMode = 'customer' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, error } = useSelector((state) => state.auth);
  const [mode, setMode] = useState(
    location.pathname === '/admin/login' || location.state?.from?.startsWith('/admin')
      ? 'admin'
      : initialMode
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (location.pathname === '/admin/login') setMode('admin');
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      dispatch(fetchCart());
      dispatch(fetchWishlist());
      if (mode === 'admin' && user.role !== 'admin') {
        return;
      }
      const dest =
        mode === 'admin' && user.role === 'admin'
          ? location.state?.from?.startsWith('/admin')
            ? location.state.from
            : '/admin/dashboard'
          : location.state?.from && !location.state.from.startsWith('/admin')
            ? location.state.from
            : '/';
      navigate(dest, { replace: true });
    }
  }, [user, mode, navigate, dispatch, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password, portal: mode }));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: `Welcome back, ${res.payload.user.name}!` }));
    }
  };

  const handleGoogle = async () => {
    const res = await dispatch(googleSignInUser());
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: 'Signed in with Google!' }));
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <div className="card p-8">
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-orange-50 p-1">
          <button
            type="button"
            onClick={() => setMode('customer')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === 'customer' ? 'bg-white text-orange-700 shadow-sm' : 'text-gray-600'
            }`}
          >
            Customer Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('admin')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === 'admin' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-600'
            }`}
          >
            Admin Dashboard Login
          </button>
        </div>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Flame className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-gray-900">
            {mode === 'admin' ? 'Admin Portal Sign In' : 'Sign In'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {mode === 'admin'
              ? 'Sign in with an administrator account to manage products, inventory, UPI orders & reports'
              : 'Access your Cotton Wicks Store account'}
          </p>
        </div>

        {mode === 'admin' && user && user.role !== 'admin' && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            Currently signed in as customer ({user.email}). Enter administrator credentials below to
            open the Admin Dashboard.
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {mode === 'customer' && (
          <>
            <GoogleButton onClick={handleGoogle} loading={loading} />

            <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
              <div className="h-px flex-1 bg-gray-200" />
              OR SIGN IN WITH EMAIL
              <div className="h-px flex-1 bg-gray-200" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'admin' ? 'Enter admin email' : 'you@example.com'}
                className="input-field !pl-10"
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold text-gray-700">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-orange-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field !pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Signing in...' : mode === 'admin' ? 'Sign In to Admin Dashboard' : 'Sign In'}
          </button>
        </form>

        {mode === 'customer' && (
          <p className="mt-6 text-center text-sm text-gray-600">
            New to Cotton Wicks Store?{' '}
            <Link to="/register" className="font-bold text-orange-600 hover:underline">
              Create an account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, error } = useSelector((state) => state.auth);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(registerUser(form));
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: 'Account created! Welcome to Cotton Wicks Store.' }));
    }
  };

  const handleGoogle = async () => {
    const res = await dispatch(googleSignInUser());
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(addToast({ message: 'Registered with Google!' }));
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <div className="card p-8">
        <div className="mb-6 text-center">
          <h1 className="font-display text-2xl font-bold text-gray-900">Create Customer Account</h1>
          <p className="mt-1 text-sm text-gray-500">Pure Cotton Wicks for Every Sacred Moment</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <GoogleButton onClick={handleGoogle} loading={loading} />

        <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
          <div className="h-px flex-1 bg-gray-200" />
          OR REGISTER WITH EMAIL
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ananya Sharma"
                className="input-field !pl-10"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="input-field !pl-10"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Mobile Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="input-field !pl-10"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="input-field !pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-orange-600 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8">
        <h1 className="font-display text-2xl font-bold text-gray-900">Forgot Password</h1>
        <p className="mt-1 text-sm text-gray-500">
          Enter your registered email to receive a password reset link.
        </p>
        {sent ? (
          <div className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            If an account exists with {email}, a reset link has been sent to your inbox.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        token: searchParams.get('token'),
        password,
      });
      dispatch(addToast({ message: 'Password reset! Please sign in.' }));
      navigate('/login');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8">
        <h1 className="font-display text-2xl font-bold text-gray-900">Set New Password</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="input-field"
          />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="card p-8">
        {status === 'verifying' && <p className="text-sm text-gray-600">Verifying your email...</p>}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-600" />
            <h1 className="text-xl font-bold text-gray-900">Email Verified!</h1>
            <Link to="/customer/dashboard" className="btn-primary mt-4">
              Go to Dashboard
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 className="text-xl font-bold text-red-600">Verification Link Expired or Invalid</h1>
            <Link to="/login" className="btn-outline mt-4">
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
