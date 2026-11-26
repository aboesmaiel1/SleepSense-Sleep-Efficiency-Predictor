import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import OAuthModal from '../components/OAuthModal'
import { useAuth } from '../context/AuthContext'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" fill="#1A2426" />
    </svg>
  )
}

export default function LoginPage() {
  const { login, oauthLogin } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [oauthProvider, setOauthProvider] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await login({ email: email.trim(), password, remember_me: rememberMe })
      navigate('/')
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOAuth = async (payload) => {
    setSubmitting(true)
    try {
      await oauthLogin(payload)
      setOauthProvider(null)
      navigate('/')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
      <Navbar authMode="login" />

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
          {/* Left Dark Brand Card */}
          <section className="flex flex-col justify-between gap-7 rounded-[20px] bg-[#132226] p-8 text-[#F7F5EF] shadow-card sm:p-9 lg:col-span-5">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#1D3238] px-3.5 py-1.5 text-[12px] font-semibold text-[#5EC9A2]">
                <span className="h-2 w-2 rounded-full bg-[#5EC9A2]" />
                Random Forest ML · 370 Sleep Profiles
              </div>

              <div className="space-y-3">
                <h1 className="text-[28px] font-bold leading-[1.25] tracking-tight text-[#F7F5EF]">
                  Understand your sleep quality in 60 seconds.
                </h1>
                <p className="text-[14px] leading-relaxed text-[#B2C5CA]">
                  Sign in to access your guided 3-step sleep efficiency predictor,
                  stage breakdown insights, and saved predictions.
                </p>
              </div>

              {/* Sample Prediction Preview Card */}
              <div className="rounded-2xl bg-[#1D3238] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BB2B8]">
                      Sample Prediction
                    </p>
                    <p className="mt-1 text-[22px] font-bold text-[#F7F5EF]">
                      86% Efficiency
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#132226] px-2.5 py-1 text-[11px] font-semibold text-[#5EC9A2]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5EC9A2]" />
                    Optimal Sleep
                  </span>
                </div>

                <div className="mt-4 flex h-2 w-full gap-1 overflow-hidden rounded-full">
                  <div className="h-full rounded-full bg-[#1B5E63]" style={{ width: '58%' }} />
                  <div className="h-full rounded-full bg-[#C77B58]" style={{ width: '22%' }} />
                  <div className="h-full rounded-full bg-[#6E9EB0]" style={{ width: '20%' }} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] font-medium text-[#B2C5CA]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#1B5E63]" />
                    Deep 58%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#C77B58]" />
                    REM 22%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#6E9EB0]" />
                    Light 20%
                  </span>
                </div>
              </div>
            </div>

            {/* 3 Feature Checkmarks */}
            <div className="space-y-3.5 pt-2">
              {[
                {
                  title: '3-Step Guided Assessment',
                  desc: 'Dedicated screens for Profile, Sleep & Daily Habits.',
                },
                {
                  title: 'Explainable ML Drivers',
                  desc: 'See exactly which habits raise or lower your score.',
                },
                {
                  title: 'Private History & Progress',
                  desc: '±4.2% RMSE Random Forest estimation saved over time.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D3238] text-[#5EC9A2]">
                    <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-[#F7F5EF]">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-[#9BB2B8]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Crisp White Login Form Card */}
          <section className="flex flex-col justify-center rounded-[20px] border border-[#E2DFD7] bg-white p-8 shadow-card sm:p-10 lg:col-span-7">
            <div>
              <h2 className="text-[26px] font-bold tracking-tight text-[#1A2426]">
                Welcome back
              </h2>
              <p className="mt-1.5 text-[14px] text-[#556164]">
                Sign in to your SleepSense account to start a new prediction.
              </p>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-[#B93E32]/25 bg-[#FDECEB] px-4 py-3 text-[13px] font-medium text-[#B93E32]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7678]" />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-[46px] w-full rounded-xl border border-[#D5D0C5] bg-[#EFECE6] pl-10 pr-4 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:border-[#1B5E63] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7678]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-[46px] w-full rounded-xl border border-[#D5D0C5] bg-[#EFECE6] pl-10 pr-11 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:border-[#1B5E63] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#6B7678] hover:text-[#1A2426]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-[18px] w-[18px] rounded border-[#D5D0C5] accent-[#1B5E63]"
                  />
                  <span className="text-[13px] text-[#4B5659]">
                    Remember me for 30 days
                  </span>
                </label>
                <Link
                  to="/"
                  className="text-[13px] font-semibold text-[#1B5E63] hover:text-[#14494D]"
                >
                  Continue as guest
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-5 text-[15px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E2DFD7]" />
              <span className="text-[12px] font-medium text-[#6B7678]">
                or continue with
              </span>
              <div className="h-px flex-1 bg-[#E2DFD7]" />
            </div>

            {/* Social OAuth Buttons */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setOauthProvider('google')}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:bg-[#F5F3EE]"
              >
                <GoogleIcon />
                Continue with Google
              </button>
              <button
                type="button"
                onClick={() => setOauthProvider('apple')}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:bg-[#F5F3EE]"
              >
                <AppleIcon />
                Continue with Apple
              </button>
            </div>

            <p className="mt-6 text-center text-[13px] text-[#556164]">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#1B5E63] hover:text-[#14494D]"
              >
                Create one free
              </Link>
            </p>
          </section>
        </div>
      </main>

      <Footer maxWidthClass="max-w-[1040px]" />

      <OAuthModal
        provider={oauthProvider}
        onClose={() => setOauthProvider(null)}
        onSubmit={handleOAuth}
        loading={submitting}
      />
    </div>
  )
}
