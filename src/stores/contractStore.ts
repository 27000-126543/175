import { create } from 'zustand'
import type { Contract, ContractStatus } from '@/types'
import { contracts } from '@/mock'
import dayjs from 'dayjs'

export interface RenewalRecord {
  id: string
  contractId: string
  applicantName: string
  unitName: string
  years: number
  remark: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  reviewComment: string
}

interface ContractState {
  contracts: Contract[]
  renewals: RenewalRecord[]
  addContract: (contract: Contract) => void
  updateContractStatus: (id: string, status: ContractStatus) => void
  activateDoorAccess: (id: string) => void
  addRenewal: (renewal: RenewalRecord) => void
  approveRenewal: (id: string) => void
  rejectRenewal: (id: string, comment: string) => void
}

export const useContractStore = create<ContractState>((set) => ({
  contracts,
  renewals: [],
  addContract: (contract: Contract) =>
    set((state) => ({ contracts: [...state.contracts, contract] })),
  updateContractStatus: (id: string, status: ContractStatus) =>
    set((state) => ({
      contracts: state.contracts.map((contract) =>
        contract.id === id ? { ...contract, status } : contract
      ),
    })),
  activateDoorAccess: (id: string) =>
    set((state) => ({
      contracts: state.contracts.map((contract) =>
        contract.id === id ? { ...contract, doorAccessActivated: true } : contract
      ),
    })),
  addRenewal: (renewal: RenewalRecord) =>
    set((state) => ({ renewals: [...state.renewals, renewal] })),
  approveRenewal: (id: string) =>
    set((state) => {
      const renewal = state.renewals.find((r) => r.id === id)
      if (!renewal) return state
      const updatedRenewals = state.renewals.map((r) =>
        r.id === id ? { ...r, status: 'approved' as const } : r
      )
      const updatedContracts = state.contracts.map((contract) => {
        if (contract.id === renewal.contractId) {
          const newEndDate = dayjs(contract.endDate).add(renewal.years, 'year').format('YYYY-MM-DD')
          return { ...contract, endDate: newEndDate }
        }
        return contract
      })
      return { renewals: updatedRenewals, contracts: updatedContracts }
    }),
  rejectRenewal: (id: string, comment: string) =>
    set((state) => ({
      renewals: state.renewals.map((r) =>
        r.id === id ? { ...r, status: 'rejected' as const, reviewComment: comment } : r
      ),
    })),
}))
