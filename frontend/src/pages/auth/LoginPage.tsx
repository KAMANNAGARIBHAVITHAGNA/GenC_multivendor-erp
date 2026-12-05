import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Mail, Lock, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import { trackGAEvent } from '@/utils/analytics';

export const LoginPage: React.FC = () => {
  const { isAuthenticated, login } = useAuth();
  const { success, error: showError } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@genc.com');
  const [password, setPassword] = useState('Admin@123');
  const [isLoading, setIsLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showError('Please enter both email and password');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
      trackGAEvent('user_login', {
        email,
        timestamp: new Date().toISOString(),
      });
      success('Welcome back!', 'Successfully signed in to GenC Dashboard');
      navigate('/');
    } catch (err: any) {
      showError('Authentication Failed', err?.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  const fillAdminCredentials = () => {
    setEmail('admin@genc.com');
    setPassword('Admin@123');
  };

  const fillStoreCredentials = () => {
    setEmail('store@genc.com');
    setPassword('Store@123');
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative subtle background gradient blur */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-indigo-100/60 via-purple-50/40 to-amber-50/30 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Logo Badge */}
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white font-bold text-xl shadow-md mb-4">
          G
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
          Sign in to GenC
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-stone-600">
          Enterprise Distribution & Inventory Management Hub
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 sm:px-8 rounded-3xl shadow-card border border-stone-200/80">
          <form onSubmit={handleSubmit} className="space-y-4.5">
            <Input
              label="Work Email"
              type="email"
              placeholder="admin@genc.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
              autoComplete="email"
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="current-password"
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                className="w-full py-2.5"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign In to Dashboard
              </Button>
            </div>
          </form>

          {/* Quick Demo Credentials helper */}
          <div className="mt-6 pt-5 border-t border-stone-100 flex flex-col gap-2">
            <p className="text-[11px] text-center text-stone-500 font-medium">Quick Demo Autofill</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={fillAdminCredentials}
                className="text-xs text-indigo-700 hover:text-indigo-800 font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer bg-indigo-50/70 hover:bg-indigo-100/70 px-2.5 py-1.5 rounded-xl border border-indigo-200/60"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Admin Login</span>
              </button>
              <button
                type="button"
                onClick={fillStoreCredentials}
                className="text-xs text-emerald-700 hover:text-emerald-800 font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer bg-emerald-50/70 hover:bg-emerald-100/70 px-2.5 py-1.5 rounded-xl border border-emerald-200/60"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                <span>Store Login</span>
              </button>
            </div>
          </div>
        </div>

        {/* Security badge */}
        <div className="mt-6 flex items-center justify-center gap-2 text-stone-600 text-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Role-Based Access Control Enabled</span>
        </div>
      </div>
    </div>
  );
};
