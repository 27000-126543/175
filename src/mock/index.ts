import type { DashboardStats } from '../types'
import { communities } from './communities'
import { applications } from './applications'
import { housingUnits } from './housingUnits'
import { contracts } from './contracts'
import { payments } from './payments'
import { repairs } from './repairs'
import { violations } from './violations'
import { users } from './users'

const totalUnits = communities.reduce((sum, c) => sum + c.totalUnits, 0)
const occupiedUnits = housingUnits.filter(h => h.status === 'occupied').length
const paidPayments = payments.filter(p => p.status === 'paid')
const allPayments = payments.filter(p => p.status !== 'unpaid' || p.dueDate <= new Date().toISOString().split('T')[0])
const completedRepairs = repairs.filter(r => r.status === 'completed' || r.status === 'rated')

export const dashboardStats: DashboardStats = {
  totalUnits,
  occupiedUnits,
  occupancyRate: Number(((occupiedUnits / housingUnits.length) * 100).toFixed(1)),
  rentCollectionRate: allPayments.length > 0
    ? Number(((paidPayments.length / (paidPayments.length + payments.filter(p => p.status === 'overdue').length)) * 100).toFixed(1))
    : 0,
  avgRepairHours: completedRepairs.length > 0 ? 18.5 : 0,
  violationCases: violations.length,
  communities,
}

export {
  communities,
  applications,
  housingUnits,
  contracts,
  payments,
  repairs,
  violations,
  users,
}
