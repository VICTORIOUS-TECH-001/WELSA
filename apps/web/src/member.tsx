// Member session. Firebase handles sign-in (email and password, or Google).
// The server checks the Firebase token and returns a WALSA session token,
// which is stored in this browser.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User
} from 'firebase/auth'
import { auth, googleProvider } from './firebase'
import { getMemberToken, memberApi, setMemberToken, type Member } from './api'

export interface MemberDetails {
  name: string
  institution?: string
  country?: string
}

interface MemberCtx {
  member: Member | null
  ready: boolean
  signup: (email: string, password: string, details: MemberDetails) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  setMember: (m: Member) => void
}

const Ctx = createContext<MemberCtx | null>(null)

/** Friendly messages for the Firebase errors people actually see. */
export function authMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? ''
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email address does not look right.',
    'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
    'auth/weak-password': 'Your password needs at least 8 characters.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'Incorrect email or password.',
    'auth/missing-password': 'Please enter your password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'We could not reach the sign-in service. Check your connection and try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before finishing.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.',
    'auth/requires-recent-login': 'For your security, please log out and log in again before changing your password.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled yet.'
  }
  return map[code] ?? (err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.')
}

export function MemberProvider({ children }: { children: ReactNode }) {
  const [member, setMemberState] = useState<Member | null>(null)
  const [ready, setReady] = useState(false)
  // Sign-in flows exchange the token themselves (so they can pass details),
  // which stops the listener below from doing it a second time.
  const busy = useRef(false)

  const exchange = useCallback(async (user: User, details: Partial<MemberDetails> = {}) => {
    const idToken = await user.getIdToken()
    const res = await memberApi.exchange(idToken, details)
    setMemberToken(res.token)
    setMemberState(res.member)
    return res.member
  }, [])

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (busy.current) return
      if (!user) {
        setMemberToken(null)
        setMemberState(null)
        setReady(true)
        return
      }
      try {
        if (getMemberToken()) {
          const existing = await memberApi.me().catch(() => null)
          if (existing) {
            setMemberState(existing)
            return
          }
        }
        await exchange(user)
      } catch {
        setMemberToken(null)
        setMemberState(null)
      } finally {
        setReady(true)
      }
    })
  }, [exchange])

  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    busy.current = true
    try {
      return await fn()
    } finally {
      busy.current = false
    }
  }, [])

  const signup: MemberCtx['signup'] = useCallback(
    (email, password, details) =>
      run(async () => {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(cred.user, { displayName: details.name })
        await exchange(cred.user, details)
      }),
    [exchange, run]
  )

  const login: MemberCtx['login'] = useCallback(
    (email, password) =>
      run(async () => {
        const cred = await signInWithEmailAndPassword(auth, email, password)
        await exchange(cred.user)
      }),
    [exchange, run]
  )

  const loginWithGoogle: MemberCtx['loginWithGoogle'] = useCallback(
    () =>
      run(async () => {
        const cred = await signInWithPopup(auth, googleProvider)
        await exchange(cred.user)
      }),
    [exchange, run]
  )

  const logout: MemberCtx['logout'] = useCallback(async () => {
    setMemberToken(null)
    setMemberState(null)
    await signOut(auth)
  }, [])

  const changePassword: MemberCtx['changePassword'] = useCallback(async (currentPassword, newPassword) => {
    const user = auth.currentUser
    if (!user || !user.email) throw Object.assign(new Error('Please log in again.'), { code: 'auth/requires-recent-login' })
    const hasPassword = user.providerData.some((p) => p.providerId === 'password')
    if (!hasPassword) {
      throw Object.assign(new Error('This account uses Google sign-in. Change your password in your Google account.'), { code: 'custom' })
    }
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword))
    await updatePassword(user, newPassword)
  }, [])

  const value = useMemo<MemberCtx>(
    () => ({ member, ready, signup, login, loginWithGoogle, logout, changePassword, setMember: setMemberState }),
    [member, ready, signup, login, loginWithGoogle, logout, changePassword]
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useMember(): MemberCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useMember must be used inside MemberProvider')
  return ctx
}
