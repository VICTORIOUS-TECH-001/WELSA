// Registry of every page on the website, used for routing (web), the admin
// page list, and nav link resolution.

export interface PageInfo {
  id: string
  path: string
  title: string
  shortTitle: string
  icon: string
}

export const PAGES: PageInfo[] = [
  { id: 'home', path: '/', title: 'Home', shortTitle: 'Home', icon: 'home' },
  { id: 'about', path: '/about', title: 'About Us', shortTitle: 'About', icon: 'info' },
  { id: 'what-we-do', path: '/what-we-do', title: 'What We Do', shortTitle: 'What We Do', icon: 'work' },
  { id: 'news', path: '/news', title: 'News and Updates', shortTitle: 'News', icon: 'news' },
  { id: 'events', path: '/events', title: 'Events and Programmes', shortTitle: 'Events', icon: 'calendar' },
  { id: 'executive-committee', path: '/team/executive-committee', title: 'International Executive Committee', shortTitle: 'Executive Committee', icon: 'team' },
  { id: 'country-directors', path: '/team/country-directors', title: 'Country Directors and Deputy Country Directors', shortTitle: 'Country Directors', icon: 'flag' },
  { id: 'campus-ambassadors', path: '/team/campus-ambassadors', title: 'Campus Ambassadors Programme', shortTitle: 'Campus Ambassadors', icon: 'ambassador' },
  { id: 'presidential-taskforce', path: '/team/presidential-taskforce', title: 'Presidential Taskforce', shortTitle: 'Presidential Taskforce', icon: 'taskforce' },
  { id: 'awards', path: '/awards', title: 'Awards and Recognition', shortTitle: 'Awards', icon: 'award' },
  { id: 'membership', path: '/membership', title: 'Membership and Get Involved', shortTitle: 'Membership', icon: 'members' },
  { id: 'resources', path: '/resources', title: 'Resources', shortTitle: 'Resources', icon: 'book' },
  { id: 'research-unit', path: '/team/research-unit', title: 'Research Unit', shortTitle: 'Research Unit', icon: 'book' },
  { id: 'communications-unit', path: '/team/communications-unit', title: 'Communications Unit', shortTitle: 'Communications Unit', icon: 'megaphone' },
  { id: 'subscribe', path: '/subscribe', title: 'Subscribe', shortTitle: 'Subscribe', icon: 'send' },
  { id: 'contact', path: '/contact', title: 'Contact Us', shortTitle: 'Contact', icon: 'contact' }
]

export const PAGE_MAP: Record<string, PageInfo> = Object.fromEntries(PAGES.map((p) => [p.id, p]))

export function pathForPage(id: string): string {
  return PAGE_MAP[id]?.path ?? '/'
}

export function titleForPage(id: string): string {
  return PAGE_MAP[id]?.title ?? 'Home'
}
