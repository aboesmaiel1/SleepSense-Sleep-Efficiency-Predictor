import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import OAuthModal from '../components/OAuthModal'
import { useAuth } from '../context/AuthContext'
import { evaluatePasswordStrength } from '../utils/sleepHelpers'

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

export default function RegisterPage() {
  const { register, oauthLogin } = useAuth()
  const navigate = useNavigate()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreedTerms, setAgreedTerms] = useState(true)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [oauthProvider, setOauthProvider] = useState(null)

  const strength = evaluatePasswordStrength(password)

  const validate = () => {
    const errs = {}
    if (!firstName.trim()) errs.firstName = 'First name is required.'
    if (!lastName.trim()) errs.lastName = 'Last name is required.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address.'
    }
    if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters.'
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.'
    }
    if (!agreedTerms) {
      errs.terms = 'Please accept the Terms of Service & Privacy Policy.'
    }
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    setFieldErrors(errs)
    if (Object.keys(errs).length > 0) return

    setServerError('')
    setSubmitting(true)
    try {
      await register({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
      })
      navigate('/')
    } catch (err) {
      setServerError(err.message || 'Could not create your account.')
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
      <Navbar authMode="register" />

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
          {/* Left Dark Onboarding Card */}
          <section className="flex flex-col justify-between gap-7 rounded-[20px] bg-[#132226] p-8 text-[#F7F5EF] shadow-card sm:p-9 lg:col-span-5">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#1D3238] px-3.5 py-1.5 text-[12px] font-semibold text-[#5EC9A2]">
                <span className="h-2 w-2 rounded-full bg-[#5EC9A2]" />
                Free Account · No Wearable Required
              </div>

              <div className="space-y-3">
                <h1 className="text-[28px] font-bold leading-[1.25] tracking-tight text-[#F7F5EF]">
                  Start forecasting your sleep efficiency.
                </h1>
                <p className="text-[14px] leading-relaxed text-[#B2C5CA]">
                  Create your account once, then glide through 3 clean steps to
                  get a personalized Random Forest prediction.
                </p>
              </div>

              {/* 3-Step Flow Preview */}
              <div className="rounded-2xl bg-[#1D3238] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BB2B8]">
                  What Happens Next
                </p>
                <div className="mt-4 space-y-4">
                  {[
                    {
                      num: '1',
                      title: 'Personal Profile',
                      desc: 'Age & biological sex · 2 quick fields',
                    },
                    {
                      num: '2',
                      title: 'Sleep Schedule & Stages',
                      desc: 'Bedtime, wake time, awakenings & stages',
                    },
                    {
                      num: '3',
                      title: 'Daily Lifestyle Habits',
                      desc: 'Caffeine, alcohol, exercise & smoking',
                    },
                  ].map((s) => (
                    <div key={s.num} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B5E63] text-[12px] font-bold text-white">
                        {s.num}
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-[#F7F5EF]">
                          {s.title}
                        </p>
                        <p className="text-[12px] text-[#9BB2B8]">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Privacy Note */}
            <div className="flex items-start gap-3 rounded-xl bg-[#1D3238]/75 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#5EC9A2]" />
              <p className="text-[12px] leading-relaxed text-[#B2C5CA]">
                Your sleep entries stay private and are used solely to compute
                your personal sleep efficiency estimate and progress history.
              </p>
            </div>
          </section>

          {/* Right Crisp White Register Card */}
          <section className="flex flex-col justify-center rounded-[20px] border border-[#E2DFD7] bg-white p-8 shadow-card sm:p-10 lg:col-span-7">
            <div>
              <h2 className="text-[26px] font-bold tracking-tight text-[#1A2426]">
                Create your account
              </h2>
              <p className="mt-1.5 text-[14px] text-[#556164]">
                Set up your profile to save predictions and track improvements.
              </p>
            </div>

            {serverError && (
              <div className="mt-5 rounded-xl border border-[#B93E32]/25 bg-[#FDECEB] px-4 py-3 text-[13px] font-medium text-[#B93E32]">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ahmed"
                    className={`h-[46px] w-full rounded-xl border px-3.5 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:bg-white ${
                      fieldErrors.firstName
                        ? 'border-[#B93E32] bg-[#FDECEB]/40'
                        : 'border-[#D5D0C5] bg-[#EFECE6] focus:border-[#1B5E63]'
                    }`}
                  />
                  {fieldErrors.firstName && (
                    <p className="mt-1 text-[12px] text-[#B93E32]">
                      {fieldErrors.firstName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Ayman"
                    className={`h-[46px] w-full rounded-xl border px-3.5 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:bg-white ${
                      fieldErrors.lastName
                        ? 'border-[#B93E32] bg-[#FDECEB]/40'
                        : 'border-[#D5D0C5] bg-[#EFECE6] focus:border-[#1B5E63]'
                    }`}
                  />
                  {fieldErrors.lastName && (
                    <p className="mt-1 text-[12px] text-[#B93E32]">
                      {fieldErrors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                  Email Address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ahmed.ayman@example.com"
                  className={`h-[46px] w-full rounded-xl border px-3.5 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:bg-white ${
                    fieldErrors.email
                      ? 'border-[#B93E32] bg-[#FDECEB]/40'
                      : 'border-[#D5D0C5] bg-[#EFECE6] focus:border-[#1B5E63]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-[12px] text-[#B93E32]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password (min. 8 chars)"
                    className={`h-[46px] w-full rounded-xl border pl-3.5 pr-11 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:bg-white ${
                      fieldErrors.password
                        ? 'border-[#B93E32] bg-[#FDECEB]/40'
                        : 'border-[#D5D0C5] bg-[#EFECE6] focus:border-[#1B5E63]'
                    }`}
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

                {/* Live 4-bar strength meter */}
                <div className="mt-2 flex items-center gap-2.5">
                  <div className="flex flex-1 gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          bar <= strength.score ? strength.color : 'bg-[#E2DFD7]'
                        }`}
                      />
                    ))}
                  </div>
                  {strength.label && (
                    <span className={`text-[11px] font-semibold ${strength.textColor}`}>
                      {strength.label}
                    </span>
                  )}
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-[12px] text-[#B93E32]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className={`h-[46px] w-full rounded-xl border px-3.5 text-[14px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none transition-colors focus:bg-white ${
                    fieldErrors.confirmPassword
                      ? 'border-[#B93E32] bg-[#FDECEB]/40'
                      : 'border-[#D5D0C5] bg-[#EFECE6] focus:border-[#1B5E63]'
                  }`}
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-[12px] text-[#B93E32]">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded border-[#D5D0C5] accent-[#1B5E63]"
                  />
                  <span className="text-[12.5px] leading-snug text-[#4B5659]">
                    I agree to the Terms of Service &amp; Privacy Policy (wellness
                    estimation tool only, not medical advice).
                  </span>
                </label>
                {fieldErrors.terms && (
                  <p className="mt-1 text-[12px] text-[#B93E32]">
                    {fieldErrors.terms}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-5 text-[15px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D] disabled:opacity-60"
              >
                {submitting ? 'Creating account...' : 'Create Account & Continue'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E2DFD7]" />
              <span className="text-[12px] font-medium text-[#6B7678]">
                or sign up with
              </span>
              <div className="h-px flex-1 bg-[#E2DFD7]" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setOauthProvider('google')}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:bg-[#F5F3EE]"
              >
                <GoogleIcon />
                Sign up with Google
              </button>
              <button
                type="button"
                onClick={() => setOauthProvider('apple')}
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:bg-[#F5F3EE]"
              >
                <AppleIcon />
                Sign up with Apple
              </button>
            </div>

            <p className="mt-5 text-center text-[13px] text-[#556164]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#1B5E63] hover:text-[#14494D]"
              >
                Sign in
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
