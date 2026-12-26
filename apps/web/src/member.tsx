// Member session. The token lives in this browser only; the server checks it
// on every account request.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getMemberToken, memberApi, setMemberToken, type Member } from './api'

interface MemberCtx {
  member: Member | null
  ready: boolean
  signup: (input: { name: string; email: string; password: string; institution: string; country: string }) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  setMember: (m: Member) => void
}

const Ctx = createContext<MemberCtx | null>(null)

export function MemberProvider({ children }: { children: ReactNode }) {
  const [member, setMemberState] = useState<Member | null>(null)
  const [ready, setReady] = useState(!getMemberToken())

  useEffect(() => {
    if (!getMemberToken()) return
    memberApi
      .me()
      .then(setMemberState)
      .catch(() => setMemberToken(null))
      .finally(() => setReady(true))
  }, [])

  const signup: MemberCtx['signup'] = useCallback(async (input) => {
    const res = await memberApi.signup(input)
    setMemberToken(res.token)
    setMemberState(res.member)
  }, [])

  const login: MemberCtx['login'] = useCallback(async (email, password) => {
    const res = await memberApi.login({ email, password })
    setMemberToken(res.token)
    setMemberState(res.member)
  }, [])

  const logout = useCallback(() => {
    setMemberToken(null)
    setMemberState(null)
  }, [])

  const value = useMemo<MemberCtx>(
    () => ({ member, ready, signup, login, logout, setMember: setMemberState }),
    [member, ready, signup, login, logout]
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useMember(): MemberCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useMember must be used inside MemberProvider')
  return ctx
}
