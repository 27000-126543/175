import { createBrowserRouter } from 'react-router-dom'
import AppLayout from '@/components/Layout/AppLayout'
import Dashboard from '@/pages/Dashboard'
import Apply from '@/pages/Apply'
import Review from '@/pages/Review'
import Queue from '@/pages/Queue'
import SelectRoom from '@/pages/SelectRoom'
import Contract from '@/pages/Contract'
import Payment from '@/pages/Payment'
import Repair from '@/pages/Repair'
import MoveOut from '@/pages/MoveOut'
import Violation from '@/pages/Violation'
import Profile from '@/pages/Profile'
import AdminHousing from '@/pages/Admin/Housing'
import AdminRules from '@/pages/Admin/Rules'
import AdminUsers from '@/pages/Admin/Users'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'apply', element: <Apply /> },
      { path: 'review', element: <Review /> },
      { path: 'review/:id', element: <Review /> },
      { path: 'queue', element: <Queue /> },
      { path: 'select-room', element: <SelectRoom /> },
      { path: 'contract', element: <Contract /> },
      { path: 'payment', element: <Payment /> },
      { path: 'repair', element: <Repair /> },
      { path: 'move-out', element: <MoveOut /> },
      { path: 'violation', element: <Violation /> },
      { path: 'profile', element: <Profile /> },
      { path: 'admin/housing', element: <AdminHousing /> },
      { path: 'admin/rules', element: <AdminRules /> },
      { path: 'admin/users', element: <AdminUsers /> },
    ],
  },
])
