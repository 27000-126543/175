import type { User } from '../types'

export const users: User[] = [
  {
    id: 'u1',
    name: '张明',
    phone: '13800138001',
    role: 'resident',
    communityId: 'c1',
    avatar: '',
  },
  {
    id: 'u2',
    name: '王管理',
    phone: '13900139002',
    role: 'community_admin',
    communityId: 'c3',
    avatar: '',
  },
  {
    id: 'u3',
    name: '李区长',
    phone: '13700137003',
    role: 'district_admin',
    communityId: '江北区',
    avatar: '',
  },
  {
    id: 'u4',
    name: '陈局长',
    phone: '13600136004',
    role: 'city_admin',
    communityId: '',
    avatar: '',
  },
]
