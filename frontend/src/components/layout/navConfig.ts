import {
  Archive,
  BarChart3,
  Bell,
  Calendar,
  CheckSquare,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  Settings,
  Tag,
  Target,
  User,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard },
      { label: 'My Inbox', to: '/inbox', icon: Inbox },
      { label: 'My Tasks', to: '/tasks', icon: CheckSquare },
      { label: 'Projects', to: '/projects', icon: FolderKanban },
      { label: 'Categories', to: '/categories', icon: Tag },
      { label: 'Calendar', to: '/calendar', icon: Calendar },
      { label: 'Ideas & Notes', to: '/ideas', icon: Lightbulb },
      { label: 'Goals & Milestones', to: '/goals', icon: Target },
    ],
  },
  {
    title: 'Management',
    items: [
      { label: 'Notifications', to: '/notifications', icon: Bell },
      { label: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
      { label: 'Archive', to: '/archive', icon: Archive },
    ],
  },
  {
    title: 'Preferences',
    items: [
      { label: 'Settings', to: '/settings', icon: Settings },
      { label: 'My Profile', to: '/profile', icon: User },
    ],
  },
]
