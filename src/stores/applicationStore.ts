import { create } from 'zustand'
import type { Application, ApplicationStatus } from '@/types'
import { applications } from '@/mock'

interface ApplicationState {
  applications: Application[]
  addApplication: (app: Application) => void
  updateApplicationStatus: (id: string, status: ApplicationStatus, level?: string) => void
  getApplicationsByStatus: (status: ApplicationStatus) => Application[]
  getPendingReviews: (level: string) => Application[]
}

export const useApplicationStore = create<ApplicationState>((set, get) => ({
  applications,
  addApplication: (app: Application) =>
    set((state) => ({ applications: [...state.applications, app] })),
  updateApplicationStatus: (id: string, status: ApplicationStatus, level?: string) =>
    set((state) => ({
      applications: state.applications.map((app) =>
        app.id === id
          ? { ...app, status, ...(level ? { currentLevel: level as Application['currentLevel'] } : {}) }
          : app
      ),
    })),
  getApplicationsByStatus: (status: ApplicationStatus) =>
    get().applications.filter((app) => app.status === status),
  getPendingReviews: (level: string) =>
    get().applications.filter(
      (app) =>
        app.currentLevel === level &&
        (app.status === 'street_review' || app.status === 'district_review' || app.status === 'city_review')
    ),
}))
