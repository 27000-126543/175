import { create } from 'zustand'
import type { Violation } from '@/types'
import { violations } from '@/mock'

interface ViolationState {
  violations: Violation[]
  addViolation: (violation: Violation) => void
  getViolationsByApplicant: (applicantId: string) => Violation[]
}

export const useViolationStore = create<ViolationState>((set, get) => ({
  violations,
  addViolation: (violation: Violation) =>
    set((state) => ({ violations: [...state.violations, violation] })),
  getViolationsByApplicant: (applicantId: string) =>
    get().violations.filter((v) => v.applicantId === applicantId),
}))
