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
  Menu,
  Settings,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo, StatPill } from '@/components/common';
import { ThemeToggle } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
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
  const { dbError, clearDbError } = useLearnQuestStore();
  const { pathname } = useLocation();
  const pageTitle = getHeaderTitle(pathname);
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/login', { replace: true });
  };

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
                {user?.fullName ?? 'Learner'}
              </p>
              <p className="font-mono text-label-md text-on-surface-variant truncate">
                Lv {user?.level ?? 1} · {(user?.xp ?? 0).toLocaleString()} XP
              </p>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={() => void handleLogout()}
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
        <header className="sticky top-0 z-20 h-16 bg-surface/90 backdrop-blur-sm border-b border-outline-variant px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden h-10 w-10 rounded-DEFAULT border border-outline-variant bg-surface-container-low text-on-surface flex items-center justify-center shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            <h1 className="hidden lg:block font-display text-title-lg font-bold text-on-surface truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
              className="hidden sm:inline-flex"
            />
            <NavLink
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className={({ isActive }) =>
                cn(
                  'lg:hidden h-10 w-10 rounded-DEFAULT border flex items-center justify-center shrink-0 transition-colors',
                  isActive
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container',
                )
              }
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
            </NavLink>
            <ThemeToggle />
          </div>
        </header>

        {/* Mobile Slide-Over Menu Drawer */}
        {mobileMenuOpen ? (
          <div
            className="lg:hidden fixed inset-0 z-50 flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile menu"
          >
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[82vw] h-full bg-surface-container-low border-r border-outline-variant p-5 flex flex-col justify-between shadow-xl overflow-y-auto">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <BrandLogo />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="h-9 w-9 rounded-DEFAULT flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatPill
                    tone="amber"
                    icon={<Flame className="h-3.5 w-3.5" aria-hidden="true" />}
                    value={`${user?.streakDays ?? 0}d streak`}
                  />
                  <StatPill
                    tone="teal"
                    icon={<Zap className="h-3.5 w-3.5" aria-hidden="true" />}
                    value={`${(user?.xp ?? 0).toLocaleString()} XP`}
                  />
                </div>

                <nav className="flex flex-col gap-1">
                  <p className="px-3 pb-1 font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                    Tools &amp; Settings
                  </p>
                  {secondaryNav.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-DEFAULT font-label text-label-lg transition-colors',
                          isActive
                            ? 'bg-primary text-on-primary'
                            : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                        )
                      }
                    >
                      <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </nav>
              </div>

              <div className="pt-4 border-t border-outline-variant flex items-center justify-between gap-2">
                <NavLink
                  to="/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <span className="h-9 w-9 rounded-full bg-primary/15 border border-primary/25 text-primary font-display font-bold text-label-md flex items-center justify-center shrink-0">
                    {user?.initials ?? 'LQ'}
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-on-surface truncate">
                      {user?.fullName ?? 'Learner'}
                    </p>
                    <p className="font-mono text-[11px] text-on-surface-variant truncate">
                      Lv {user?.level ?? 1}
                    </p>
                  </div>
                </NavLink>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="h-9 w-9 rounded-DEFAULT flex items-center justify-center text-error hover:bg-surface-container"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-gutter-lg">
          {dbError ? (
            <div className="mb-4 rounded-md border border-error/40 bg-error-container/60 px-4 py-3 flex items-center justify-between gap-3 text-on-error-container">
              <p className="font-body text-label-md">Database sync error: {dbError}</p>
              <button
                type="button"
                onClick={clearDbError}
                className="font-label text-label-md underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          ) : null}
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
