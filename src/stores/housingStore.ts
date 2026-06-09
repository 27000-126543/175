import { create } from 'zustand'
import type { Community, HousingUnit, HousingUnitStatus } from '@/types'
import { communities, housingUnits } from '@/mock'

interface HousingState {
  communities: Community[]
  housingUnits: HousingUnit[]
  updateUnitStatus: (id: string, status: HousingUnitStatus) => void
  addHousingUnit: (unit: HousingUnit) => void
  updateHousingUnit: (id: string, updates: Partial<HousingUnit>) => void
  deleteHousingUnits: (ids: string[]) => void
  batchUpdateStatus: (ids: string[], status: HousingUnitStatus) => void
  getVacantUnits: () => HousingUnit[]
  getUnitsByCommunity: (communityId: string) => HousingUnit[]
}

export const useHousingStore = create<HousingState>((set, get) => ({
  communities,
  housingUnits,
  updateUnitStatus: (id: string, status: HousingUnitStatus) =>
    set((state) => ({
      housingUnits: state.housingUnits.map((unit) =>
        unit.id === id ? { ...unit, status } : unit
      ),
    })),
  addHousingUnit: (unit: HousingUnit) =>
    set((state) => ({
      housingUnits: [...state.housingUnits, unit],
    })),
  updateHousingUnit: (id: string, updates: Partial<HousingUnit>) =>
    set((state) => ({
      housingUnits: state.housingUnits.map((unit) =>
        unit.id === id ? { ...unit, ...updates } : unit
      ),
    })),
  deleteHousingUnits: (ids: string[]) =>
    set((state) => ({
      housingUnits: state.housingUnits.filter((unit) => !ids.includes(unit.id)),
    })),
  batchUpdateStatus: (ids: string[], status: HousingUnitStatus) =>
    set((state) => ({
      housingUnits: state.housingUnits.map((unit) =>
        ids.includes(unit.id) ? { ...unit, status } : unit
      ),
    })),
  getVacantUnits: () => get().housingUnits.filter((unit) => unit.status === 'vacant'),
  getUnitsByCommunity: (communityId: string) =>
    get().housingUnits.filter((unit) => unit.communityId === communityId),
}))
