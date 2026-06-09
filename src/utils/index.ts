import type {
  ApplicationStatus,
  RepairType,
  RepairStatus,
  ViolationType,
  UserRole,
  HousingType,
} from '@/types'

export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatDate(date: string): string {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getRemainingHours(deadline: string): number {
  if (!deadline) return Infinity
  const now = new Date().getTime()
  const deadlineTime = new Date(deadline).getTime()
  return Math.max(0, (deadlineTime - now) / (1000 * 60 * 60))
}

export function getDeadlineColor(deadline: string): string {
  const hours = getRemainingHours(deadline)
  if (hours <= 24) return 'red'
  if (hours <= 48) return 'yellow'
  return 'green'
}

export function getStatusTagColor(status: string): string {
  const colorMap: Record<string, string> = {
    draft: 'default',
    submitted: 'blue',
    street_review: 'orange',
    district_review: 'orange',
    city_review: 'orange',
    approved: 'green',
    rejected: 'red',
    vacant: 'green',
    locked: 'blue',
    occupied: 'default',
    maintenance: 'orange',
    pending_sign: 'blue',
    active: 'green',
    terminated: 'red',
    unpaid: 'default',
    paid: 'green',
    overdue: 'red',
    assigned: 'orange',
    in_progress: 'processing',
    completed: 'green',
    rated: 'default',
  }
  return colorMap[status] || 'default'
}

export function getApplicationStatusLabel(status: ApplicationStatus): string {
  const labelMap: Record<ApplicationStatus, string> = {
    draft: '草稿',
    submitted: '已提交',
    street_review: '街道初审',
    district_review: '区级复审',
    city_review: '市级终审',
    approved: '审核通过',
    rejected: '已驳回',
  }
  return labelMap[status] || status
}

export function getRepairTypeLabel(type: RepairType): string {
  const labelMap: Record<RepairType, string> = {
    plumbing: '水管',
    electrical: '电路',
    door_window: '门窗',
    appliance: '家电',
    wall: '墙面',
    other: '其他',
  }
  return labelMap[type] || type
}

export function getRepairStatusLabel(status: RepairStatus): string {
  const labelMap: Record<RepairStatus, string> = {
    submitted: '已提交',
    assigned: '已派单',
    in_progress: '维修中',
    completed: '已完成',
    rated: '已评价',
  }
  return labelMap[status] || status
}

export function getViolationTypeLabel(type: ViolationType): string {
  const labelMap: Record<ViolationType, string> = {
    sublet: '违规转租',
    long_vacancy: '长期空置',
    other: '其他违规',
  }
  return labelMap[type] || type
}

export function getRoleLabel(role: UserRole): string {
  const labelMap: Record<UserRole, string> = {
    resident: '住户',
    community_admin: '小区管理员',
    district_admin: '区级管理员',
    city_admin: '市级管理员',
  }
  return labelMap[role] || role
}

export function getHousingTypeLabel(type: HousingType): string {
  const labelMap: Record<HousingType, string> = {
    single: '单间',
    one_bedroom: '一居室',
    two_bedroom: '两居室',
    three_bedroom: '三居室',
  }
  return labelMap[type] || type
}
