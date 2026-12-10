import SidebarLayout from './SidebarLayout'
import { 
  HomeIcon, 
  UserGroupIcon,
  VideoCameraIcon,
  ChartBarIcon,
  UserIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import {
  ChartBarIcon as ChartBarSolidIcon,
  HomeIcon as HomeSolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
  UserIcon as UserSolidIcon,
  UsersIcon as UsersSolidIcon,
  VideoCameraIcon as VideoCameraSolidIcon,
} from '@heroicons/react/24/solid'

const MentorSidebar = () => {
  const menuItems = [
    { icon: HomeIcon, activeIcon: HomeSolidIcon, label: 'Home', path: '/mentor/dashboard' },
    { icon: UserIcon, activeIcon: UserSolidIcon, label: 'Profile', path: '/profile' },
    {
      icon: UserGroupIcon,
      activeIcon: UserGroupSolidIcon,
      label: 'Mentees',
      path: '/mentees',
      children: [
        { label: 'Connection Requests', path: '/mentor/requests' },
        { label: 'My Mentees', path: '/mentees' },
      ],
    },
    {
      icon: UsersIcon,
      activeIcon: UsersSolidIcon,
      label: 'Groups',
      path: '/mentor/my-groups',
      children: [
        { label: 'Create Group', path: '/mentor/create-group' },
        { label: 'My Groups', path: '/mentor/my-groups' },
      ],
    },
    {
      icon: VideoCameraIcon,
      activeIcon: VideoCameraSolidIcon,
      label: 'Mentoring',
      path: '/group-sessions',
      children: [
        { label: 'Group Mentoring', path: '/group-sessions' },
        { label: 'Schedule', path: '/schedule' },
      ],
    },
    { icon: ChartBarIcon, activeIcon: ChartBarSolidIcon, label: 'Analytics', path: '/analytics' },
    // { icon: Cog6ToothIcon, label: 'Settings', path: '/settings' },
  ]

  return <SidebarLayout menuItems={menuItems} />
}

export default MentorSidebar
