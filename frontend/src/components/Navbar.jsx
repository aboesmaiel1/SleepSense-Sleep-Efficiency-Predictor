import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  History,
  LogOut,
  Menu,
  MoonStar,
  RotateCcw,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getUserInitials } from '../utils/sleepHelpers'

export default function Navbar({
  authMode = null,
  showResetButton = false,
  onReset = null,
}) {
  const { user, isAuthenticated, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
    setDropdownOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    setDropdownOpen(false)
    navigate('/login')
  }

  const navItems = [
    { label: 'Predictor', to: '/' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Dataset', to: '/dataset' },
    ...(isAuthenticated ? [{ label: 'My History', to: '/history' }] : []),
  ]

  const isActive = (to) => {
    if (to === '/') {
      return location.pathname === '/' || location.pathname === '/predictor'
    }
    return location.pathname === to
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E2DFD7] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B5E63] text-white shadow-sm transition-transform group-hover:scale-[1.03]">
            <MoonStar className="h-5 w-5" />
          </div>
          <span className="text-[18px] font-bold tracking-tight text-[#1A2426]">
            SleepSense
          </span>
          <span className="hidden rounded-full bg-[#E6F1F1] px-2.5 py-1 text-[11px] font-semibold text-[#1B5E63] sm:inline-flex">
            Random Forest ML
          </span>
        </Link>

        {/* Auth page right CTA */}
        {authMode ? (
          <div className="flex items-center gap-3">
            <span className="hidden text-[13px] font-medium text-[#6B7678] sm:inline">
              {authMode === 'login'
                ? 'New to SleepSense?'
                : 'Already have an account?'}
            </span>
            <Link
              to={authMode === 'login' ? '/register' : '/login'}
              className="inline-flex h-[38px] items-center justify-center rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
            >
              {authMode === 'login' ? 'Create Account' : 'Sign In'}
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Nav */}
            <nav className="hidden items-center gap-6 md:flex">
              {navItems.map((item) => {
                const active = isActive(item.to)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`relative py-1 text-[14px] transition-colors ${
                      active
                        ? 'font-semibold text-[#1B5E63]'
                        : 'font-medium text-[#4B5659] hover:text-[#1A2426]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-[#1B5E63]" />
                    )}
                  </Link>
                )
              })}

              {showResetButton && onReset && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D5D0C5] bg-white px-3.5 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}

              <div className="h-5 w-px bg-[#E2DFD7]" />

              {isAuthenticated ? (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="flex items-center gap-2 rounded-full border border-[#E2DFD7] bg-[#EFECE6]/70 py-1 pl-1.5 pr-3 transition-colors hover:border-[#1B5E63]/50 hover:bg-[#EFECE6]"
                  >
                    <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1B5E63] text-[11px] font-bold text-white">
                      {getUserInitials(user)}
                    </span>
                    <span className="max-w-[110px] truncate text-[13px] font-semibold text-[#1A2426]">
                      {user.first_name}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#6B7678] transition-transform ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E2DFD7] bg-white p-1.5 shadow-card">
                      <div className="border-b border-[#E2DFD7] px-3 py-2.5">
                        <p className="truncate text-[13px] font-semibold text-[#1A2426]">
                          {user.first_name} {user.last_name}
                        </p>
                        <p className="truncate text-[12px] text-[#6B7678]">
                          {user.email}
                        </p>
                      </div>
                      <Link
                        to="/history"
                        className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#1A2426] transition-colors hover:bg-[#F5F3EE]"
                      >
                        <History className="h-4 w-4 text-[#1B5E63]" />
                        Saved Predictions
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#B93E32] transition-colors hover:bg-[#FDECEB]"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/login"
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex h-9 items-center justify-center rounded-xl bg-[#1B5E63] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#14494D]"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </nav>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DFD7] text-[#1A2426] md:hidden"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </>
        )}
      </div>

      {/* Mobile Dropdown Menu */}
      {!authMode && mobileMenuOpen && (
        <div className="border-t border-[#E2DFD7] bg-white px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-xl px-3 py-2.5 text-[14px] ${
                  isActive(item.to)
                    ? 'bg-[#E6F1F1] font-semibold text-[#1B5E63]'
                    : 'font-medium text-[#4B5659] hover:bg-[#F5F3EE]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 border-t border-[#E2DFD7] pt-3">
            {isAuthenticated ? (
              <div className="flex items-center justify-between gap-3 px-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1B5E63] text-[12px] font-bold text-white">
                    {getUserInitials(user)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#1A2426]">
                      {user.first_name} {user.last_name}
                    </p>
                    <p className="truncate text-[11px] text-[#6B7678]">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDECEB] px-3 py-1.5 text-[12px] font-semibold text-[#B93E32]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#D5D0C5] bg-white text-[13px] font-semibold text-[#1A2426]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#1B5E63] text-[13px] font-semibold text-white"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
