import {
  BarChart3,
  BookOpen,
  FileText,
  Flame,
  HardDrive,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  Settings,
  Trophy,
  Zap,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BrandLogo, StatPill } from '@/components/common';
import { ThemeToggle } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/cn';

const primaryNav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/practice', label: 'MCQ Practice', icon: HelpCircle },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/storage', label: 'Storage', icon: HardDrive },
];

const secondaryNav = [
  { to: '/syllabus-import', label: 'Syllabus Import', icon: Layers },
  { to: '/content', label: 'Content Studio', icon: FileText },
  { to: '/tests/setup', label: 'Test Setup', icon: HelpCircle },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/rewards', label: 'Rewards', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function getHeaderTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard';
  if (pathname.startsWith('/subjects')) return 'Subjects';
  if (pathname.startsWith('/content')) return 'Content Studio';
  if (pathname.startsWith('/topics')) return 'Topic Learning';
  if (pathname.startsWith('/tests')) return 'Tests';
  if (pathname.startsWith('/storage')) return 'Storage Management';
  if (pathname.startsWith('/analytics')) return 'Analytics & Progress';
  if (pathname.startsWith('/rewards')) return 'Rewards & Milestones';
  if (pathname.startsWith('/settings')) return 'Settings';
  return 'LearnQuest';
}

export function AppShell() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const pageTitle = getHeaderTitle(pathname);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface-container-low border-r border-outline-variant p-gutter-lg justify-between">
        <div className="flex flex-col gap-gutter-lg overflow-y-auto">
          <BrandLogo />

          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            {primaryNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change',
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                  )
                }
              >
                <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-outline-variant pt-gutter-md">
            <nav aria-label="Secondary navigation" className="flex flex-col gap-1">
              {secondaryNav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-3.5 py-2 min-h-[40px] rounded-DEFAULT font-label text-label-md transition-colors duration-state-change',
                      isActive
                        ? 'bg-surface-variant text-primary'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                    )
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-2">
          <NavLink
            to="/settings"
            className="flex items-center gap-3 min-w-0 rounded-DEFAULT hover:opacity-90 transition-opacity"
          >
            <span className="h-10 w-10 rounded-full bg-primary/15 border border-primary/25 text-primary font-display font-bold text-label-lg flex items-center justify-center shrink-0">
              {user?.initials ?? 'LQ'}
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-on-surface truncate">
                {user?.fullName ?? 'Guest Learner'}
              </p>
              <p className="font-mono text-label-md text-on-surface-variant truncate">
                Lv {user?.level ?? 1} · {(user?.xp ?? 0).toLocaleString()} XP
              </p>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={() => void signOut()}
            title="Sign out"
            aria-label="Sign out"
            className="h-9 w-9 shrink-0 rounded-DEFAULT flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-error transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col pb-[76px] lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur-sm border-b border-outline-variant px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            <h1 className="hidden lg:block font-display text-title-lg font-bold text-on-surface truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <StatPill
              tone="amber"
              icon={<Flame className="h-3.5 w-3.5" aria-hidden="true" />}
              value={`${user?.streakDays ?? 0}d streak`}
              className="hidden sm:inline-flex"
            />
            <StatPill
              tone="teal"
              icon={<Zap className="h-3.5 w-3.5" aria-hidden="true" />}
              value={`${(user?.xp ?? 0).toLocaleString()} XP`}
            />
            <ThemeToggle />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-gutter-lg">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[68px] bg-surface-container-low/95 backdrop-blur-sm border-t border-outline-variant px-2 grid grid-cols-5"
      >
        {primaryNav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-1 rounded-DEFAULT font-label text-[11px] transition-colors',
                isActive ? 'text-primary' : 'text-on-surface-variant',
              )
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="truncate max-w-full px-1">
              {label.replace('MCQ ', '').replace('AI ', '')}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
