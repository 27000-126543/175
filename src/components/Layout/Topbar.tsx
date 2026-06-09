import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogOut, ChevronRight } from 'lucide-react'
import { Badge, Dropdown } from 'antd'
import { useAuthStore } from '@/stores/authStore'
import { getRoleLabel } from '@/utils'

const routeTitleMap: Record<string, string> = {
  '/': '首页大屏',
  '/apply': '申请入住',
  '/review': '审核管理',
  '/queue': '配租选房',
  '/contract': '合同管理',
  '/payment': '缴费管理',
  '/repair': '报修管理',
  '/move-out': '退房管理',
  '/violation': '违规监管',
  '/profile': '个人中心',
  '/admin/housing': '房源管理',
  '/admin/rules': '规则配置',
  '/admin/users': '用户权限',
}

function getBreadcrumb(pathname: string) {
  const segments = pathname.split('/').filter(Boolean)
  const crumbs: { label: string; path: string }[] = [{ label: '首页', path: '/' }]

  let currentPath = ''
  for (const segment of segments) {
    currentPath += `/${segment}`
    const title = routeTitleMap[currentPath]
    if (title) {
      crumbs.push({ label: title, path: currentPath })
    }
  }

  return crumbs
}

function getPageTitle(pathname: string) {
  if (pathname.startsWith('/review/')) return '审核详情'
  if (pathname === '/select-room') return '选房'
  return routeTitleMap[pathname] || '公租房智慧管理平台'
}

export default function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, logout } = useAuthStore()
  const [notifications] = useState(3)

  const pageTitle = getPageTitle(location.pathname)
  const breadcrumbs = getBreadcrumb(location.pathname)

  const roleBadgeColor: Record<string, string> = {
    resident: 'bg-blue-100 text-blue-700',
    community_admin: 'bg-emerald-100 text-emerald-700',
    district_admin: 'bg-amber-100 text-amber-700',
    city_admin: 'bg-purple-100 text-purple-700',
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
      <div className="flex flex-col justify-center">
        <h1 className="text-lg font-semibold text-slate-800">{pageTitle}</h1>
        <nav className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
          {breadcrumbs.map((crumb, index) => (
            <span key={crumb.path} className="flex items-center gap-1">
              {index > 0 && <ChevronRight className="w-3 h-3" />}
              <span
                className={index === breadcrumbs.length - 1 ? 'text-slate-600' : 'hover:text-slate-600 cursor-pointer'}
                onClick={() => navigate(crumb.path)}
              >
                {crumb.label}
              </span>
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <Badge count={notifications} size="small">
          <button className="w-9 h-9 rounded-lg bg-slate-50 hover:bg-slate-100 flex items-center justify-center transition-colors">
            <Bell className="w-4.5 h-4.5 text-slate-500" />
          </button>
        </Badge>

        {currentUser && (
          <Dropdown
            menu={{
              items: [
                {
                  key: 'profile',
                  label: '个人中心',
                  onClick: () => navigate('/profile'),
                },
                {
                  key: 'logout',
                  label: '退出登录',
                  danger: true,
                  onClick: handleLogout,
                },
              ],
            }}
            trigger={['click']}
          >
            <div className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 rounded-lg px-3 py-1.5 transition-colors">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-600 text-sm font-medium">
                {currentUser.name[0]}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-slate-700">{currentUser.name}</span>
                <span
                  className={`text-xs px-1.5 py-0.5 rounded ${
                    roleBadgeColor[currentUser.role] || 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {getRoleLabel(currentUser.role)}
                </span>
              </div>
            </div>
          </Dropdown>
        )}

        <button
          onClick={handleLogout}
          className="w-9 h-9 rounded-lg bg-slate-50 hover:bg-red-50 hover:text-red-500 flex items-center justify-center text-slate-400 transition-colors"
          title="退出登录"
        >
          <LogOut className="w-4.5 h-4.5" />
        </button>
      </div>
    </header>
  )
}
