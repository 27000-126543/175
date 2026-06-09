import { create } from 'zustand'
import type { RepairOrder, RepairStatus } from '@/types'
import { repairs } from '@/mock'

interface RepairState {
  repairs: RepairOrder[]
  addRepair: (repair: RepairOrder) => void
  updateRepairStatus: (id: string, status: RepairStatus) => void
  rateRepair: (id: string, rating: number, comment: string) => void
  escalateRepair: (id: string) => void
}

export const useRepairStore = create<RepairState>((set) => ({
  repairs,
  addRepair: (repair: RepairOrder) =>
    set((state) => ({ repairs: [...state.repairs, repair] })),
  updateRepairStatus: (id: string, status: RepairStatus) =>
    set((state) => ({
      repairs: state.repairs.map((repair) =>
        repair.id === id ? { ...repair, status } : repair
      ),
    })),
  rateRepair: (id: string, rating: number, comment: string) =>
    set((state) => ({
      repairs: state.repairs.map((repair) =>
        repair.id === id
          ? { ...repair, status: 'rated' as const, rating, ratingComment: comment }
          : repair
      ),
    })),
  escalateRepair: (id: string) =>
    set((state) => ({
      repairs: state.repairs.map((repair) =>
        repair.id === id ? { ...repair, escalated: true } : repair
      ),
    })),
}))
