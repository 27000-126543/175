import { create } from 'zustand'
import type { User } from '@/types'
import { users } from '@/mock'

interface AuthState {
  currentUser: User | null
  login: (user: User) => void
  logout: () => void
  hasRole: (role: string) => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: users[0],
  login: (user: User) => set({ currentUser: user }),
  logout: () => set({ currentUser: null }),
  hasRole: (role: string) => {
    const { currentUser } = get()
    return currentUser?.role === role
  },
}))
