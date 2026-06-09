import { create } from 'zustand'
import type { Contract, ContractStatus } from '@/types'
import { contracts } from '@/mock'

interface ContractState {
  contracts: Contract[]
  addContract: (contract: Contract) => void
  updateContractStatus: (id: string, status: ContractStatus) => void
  activateDoorAccess: (id: string) => void
}

export const useContractStore = create<ContractState>((set) => ({
  contracts,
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
}))
