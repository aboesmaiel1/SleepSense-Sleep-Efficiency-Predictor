import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  authApi,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => getStoredToken())
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    let active = true
    async function hydrate() {
      const saved = getStoredToken()
      if (!saved) {
        if (active) setLoading(false)
        return
      }
      try {
        const profile = await authApi.me(saved)
        if (active) {
          setUser(profile)
          setToken(saved)
        }
      } catch {
        clearStoredToken()
        if (active) {
          setUser(null)
          setToken(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    hydrate()
    return () => {
      active = false
    }
  }, [])

  const applyAuthSession = useCallback((authResponse, remember = true) => {
    setStoredToken(authResponse.access_token, remember)
    setToken(authResponse.access_token)
    setUser(authResponse.user)
    return authResponse.user
  }, [])

  const login = useCallback(
    async ({ email, password, remember_me }) => {
      const data = await authApi.login({ email, password, remember_me })
      return applyAuthSession(data, remember_me)
    },
    [applyAuthSession]
  )

  const register = useCallback(
    async ({ first_name, last_name, email, password, confirm_password }) => {
      const data = await authApi.register({
        first_name,
        last_name,
        email,
        password,
        confirm_password,
      })
      return applyAuthSession(data, true)
    },
    [applyAuthSession]
  )

  const oauthLogin = useCallback(
    async ({ provider, email, first_name, last_name }) => {
      const mockToken = `${provider}_oauth_token_${Date.now()}_${Math.random().toString(36).slice(2)}`
      const data = await authApi.oauth({
        provider,
        access_token: mockToken,
        email,
        first_name,
        last_name,
        remember_me: true,
      })
      return applyAuthSession(data, true)
    },
    [applyAuthSession]
  )

  const logout = useCallback(() => {
    clearStoredToken()
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        oauthLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
