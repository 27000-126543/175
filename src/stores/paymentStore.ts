import { create } from 'zustand'
import type { Payment } from '@/types'
import { payments } from '@/mock'

interface PaymentState {
  payments: Payment[]
  payPayment: (id: string) => void
  getOverduePayments: () => Payment[]
  getPaymentsByContract: (contractId: string) => Payment[]
}

export const usePaymentStore = create<PaymentState>((set, get) => ({
  payments,
  payPayment: (id: string) =>
    set((state) => ({
      payments: state.payments.map((payment) =>
        payment.id === id
          ? { ...payment, status: 'paid' as const, paidDate: new Date().toISOString().split('T')[0], lateFee: 0, overdueDays: 0 }
          : payment
      ),
    })),
  getOverduePayments: () => get().payments.filter((payment) => payment.status === 'overdue'),
  getPaymentsByContract: (contractId: string) =>
    get().payments.filter((payment) => payment.contractId === contractId),
}))
