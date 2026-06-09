import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  ClipboardCheck,
  Home,
  FileSignature,
  CreditCard,
  Wrench,
  LogOut,
  ShieldAlert,
  User,
  Building,
  Settings,
  Users,
  ChevronLeft,
  ChevronRight,
  Building2,
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { getRoleLabel } from '@/utils'

interface NavItem {
  label: string
  icon: React.ElementType
  path: string
  adminOnly?: boolean
}

const navItems: NavItem[] = [
  { label: '首页大屏', icon: LayoutDashboard, path: '/' },
  { label: '申请入住', icon: FileText, path: '/apply' },
  { label: '审核管理', icon: ClipboardCheck, path: '/review' },
  { label: '配租选房', icon: Home, path: '/queue' },
  { label: '合同管理', icon: FileSignature, path: '/contract' },
  { label: '缴费管理', icon: CreditCard, path: '/payment' },
  { label: '报修管理', icon: Wrench, path: '/repair' },
  { label: '退房管理', icon: LogOut, path: '/move-out' },
  { label: '违规监管', icon: ShieldAlert, path: '/violation' },
  { label: '个人中心', icon: User, path: '/profile' },
]

const adminItems: NavItem[] = [
  { label: '房源管理', icon: Building, path: '/admin/housing', adminOnly: true },
  { label: '规则配置', icon: Settings, path: '/admin/rules', adminOnly: true },
  { label: '用户权限', icon: Users, path: '/admin/users', adminOnly: true },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { currentUser, hasRole } = useAuthStore()
  const isAdmin = hasRole('community_admin') || hasRole('district_admin') || hasRole('city_admin')

  return (
    <aside
      className={`${
        collapsed ? 'w-20' : 'w-64'
      } h-screen bg-slate-900 text-white flex flex-col transition-all duration-300 ease-in-out relative`}
    >
      <div className="h-16 flex items-center px-4 border-b border-slate-700/50">
        <Building2 className="w-8 h-8 text-emerald-400 shrink-0" />
        {!collapsed && (
          <span className="ml-3 text-base font-bold tracking-wide whitespace-nowrap">
            公租房智慧管理平台
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-3 sidebar-scroll">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-200 group ${
                isActive
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <div className="pt-4 pb-2 px-3">
              {!collapsed && (
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  管理员
                </span>
              )}
              {collapsed && <div className="border-t border-slate-700/50" />}
            </div>
            {adminItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-200 group ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {!collapsed && currentUser && (
        <div className="px-4 py-3 border-t border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/30 flex items-center justify-center text-emerald-400 text-sm font-medium">
              {currentUser.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{currentUser.name}</p>
              <p className="text-xs text-slate-400">{getRoleLabel(currentUser.role)}</p>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-slate-700 border border-slate-600 rounded-full flex items-center justify-center text-slate-300 hover:bg-slate-600 hover:text-white transition-colors z-10"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>
    </aside>
  )
}
