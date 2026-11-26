import { useState } from 'react'
import { X } from 'lucide-react'

export default function OAuthModal({ provider, onClose, onSubmit, loading }) {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState('')

  if (!provider) return null

  const label = provider === 'google' ? 'Google' : 'Apple'

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    try {
      await onSubmit({
        provider,
        email: email.trim(),
        first_name: firstName.trim() || undefined,
        last_name: lastName.trim() || undefined,
      })
    } catch (err) {
      setError(err.message || `Could not sign in with ${label}.`)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#132226]/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[18px] font-bold text-[#1A2426]">
              Continue with {label}
            </h3>
            <p className="mt-0.5 text-[13px] text-[#6B7678]">
              Connect your {label} identity via SleepSense OAuth
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B7678] hover:bg-[#EFECE6] hover:text-[#1A2426]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#B93E32]/25 bg-[#FDECEB] px-3.5 py-2.5 text-[13px] font-medium text-[#B93E32]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
              {label} Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`you@${provider === 'google' ? 'gmail.com' : 'icloud.com'}`}
              className="h-11 w-full rounded-xl border border-[#D5D0C5] bg-[#EFECE6] px-3.5 text-[14px] text-[#1A2426] outline-none transition-colors focus:border-[#1B5E63] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
                First Name
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ahmed"
                className="h-11 w-full rounded-xl border border-[#D5D0C5] bg-[#EFECE6] px-3.5 text-[14px] text-[#1A2426] outline-none transition-colors focus:border-[#1B5E63] focus:bg-white"
              />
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
                className="h-11 w-full rounded-xl border border-[#D5D0C5] bg-[#EFECE6] px-3.5 text-[14px] text-[#1A2426] outline-none transition-colors focus:border-[#1B5E63] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-[#D5D0C5] bg-white px-4 text-[13px] font-semibold text-[#1A2426] hover:bg-[#F5F3EE]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="h-11 rounded-xl bg-[#1B5E63] px-5 text-[13px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D] disabled:opacity-60"
            >
              {loading ? 'Connecting...' : `Continue with ${label}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
