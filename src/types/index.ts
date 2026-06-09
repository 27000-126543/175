export interface FamilyMember {
  name: string
  relationship: string
  age: number
  employmentStatus: string
}

export type HousingType = 'single' | 'one_bedroom' | 'two_bedroom' | 'three_bedroom'

export type ApplicationStatus = 'draft' | 'submitted' | 'street_review' | 'district_review' | 'city_review' | 'approved' | 'rejected'

export interface Application {
  id: string
  applicantName: string
  idCard: string
  phone: string
  employer: string
  familyMembers: FamilyMember[]
  monthlyIncome: number
  recommendTypes: HousingType[]
  recommendAreas: string[]
  estimatedWaitDays: number
  status: ApplicationStatus
  currentLevel: 'street' | 'district' | 'city'
  reviewDeadline: string
  reviewComments: string
  createdAt: string
}

export type HousingUnitStatus = 'vacant' | 'locked' | 'occupied' | 'maintenance'

export interface HousingUnit {
  id: string
  communityId: string
  communityName: string
  building: string
  unit: string
  room: string
  floor: number
  orientation: string
  area: number
  type: HousingType
  monthlyRent: number
  status: HousingUnitStatus
  floorPlanImage: string
}

export interface Community {
  id: string
  name: string
  district: string
  address: string
  totalUnits: number
  vacantUnits: number
  occupancyRate: number
  latitude: number
  longitude: number
}

export type ContractStatus = 'pending_sign' | 'active' | 'terminated'

export interface Contract {
  id: string
  applicantId: string
  applicantName: string
  housingUnitId: string
  unitName: string
  startDate: string
  endDate: string
  monthlyRent: number
  deposit: number
  status: ContractStatus
  doorAccessActivated: boolean
}

export type PaymentStatus = 'unpaid' | 'paid' | 'overdue'

export interface Payment {
  id: string
  contractId: string
  month: string
  amount: number
  lateFee: number
  status: PaymentStatus
  dueDate: string
  paidDate: string
  overdueDays: number
}

export type RepairType = 'plumbing' | 'electrical' | 'door_window' | 'appliance' | 'wall' | 'other'

export type RepairStatus = 'submitted' | 'assigned' | 'in_progress' | 'completed' | 'rated'

export interface RepairOrder {
  id: string
  applicantId: string
  applicantName: string
  housingUnitId: string
  unitName: string
  type: RepairType
  description: string
  images: string[]
  status: RepairStatus
  assignedTeam: string
  assignedAt: string
  escalated: boolean
  rating: number
  ratingComment: string
  createdAt: string
}

export type ViolationType = 'sublet' | 'long_vacancy' | 'other'

export interface Violation {
  id: string
  applicantId: string
  applicantName: string
  housingUnitId: string
  unitName: string
  type: ViolationType
  description: string
  detectedAt: string
  evictionTriggered: boolean
  violationCount: number
}

export type UserRole = 'resident' | 'community_admin' | 'district_admin' | 'city_admin'

export interface User {
  id: string
  name: string
  phone: string
  role: UserRole
  communityId: string
  avatar: string
}

export interface DashboardStats {
  totalUnits: number
  occupiedUnits: number
  occupancyRate: number
  rentCollectionRate: number
  avgRepairHours: number
  violationCases: number
  communities: Community[]
}
