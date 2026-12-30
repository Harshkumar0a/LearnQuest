import { Database, HardDrive, ShieldCheck, Volume2 } from 'lucide-react';
import { Badge, Button, Card, ThemeToggle } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useGoogleDrive } from '@/context/GoogleDriveContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getSupabaseStatus } from '@/lib/supabase';

export function SettingsPage() {
  useDocumentTitle('Settings');
  const { user } = useAuth();
  const { state, updateSoundSettings, playUiSound } = useLearnQuestStore();
  const drive = useGoogleDrive();
  const { soundSettings } = state;
  const supabaseStatus = getSupabaseStatus();

  const integrations = [
    {
      name: 'Supabase Auth & PostgreSQL',
      icon: Database,
      status: supabaseStatus.configured ? 'Configured' : 'Needs credentials',
      detail: 'VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (public only — RLS enforced)',
    },
    {
      name: 'Google Drive Personal Storage',
      icon: HardDrive,
      status: drive.status === 'connected' ? 'Connected' : drive.configured ? 'Ready to connect' : 'Needs client ID',
      detail: 'VITE_GOOGLE_CLIENT_ID · scope: drive.file · in-memory access tokens only',
    },
    {
      name: 'Private Media Access',
      icon: ShieldCheck,
      status: 'Private Blob URLs',
      detail: 'Stores Drive file IDs in public.media_files — zero public links or binary DB blobs',
    },
  ];

  return (
    <div className="space-y-gutter-lg max-w-4xl">
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="h-12 w-12 rounded-full bg-primary/15 border border-primary/25 text-primary font-display font-bold text-title-md flex items-center justify-center">
            {user?.initials ?? 'LQ'}
          </span>
          <div>
            <h2 className="font-display text-title-lg text-on-surface">
              {user?.fullName ?? 'Guest Learner'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {user?.email ?? 'Not signed in'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="font-label text-label-md text-on-surface-variant">Theme</span>
          <ThemeToggle />
        </div>
      </Card>

      {/* Google Drive Personal Storage */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="h-10 w-10 rounded-DEFAULT bg-surface-variant/70 text-primary flex items-center justify-center shrink-0">
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-title-lg text-on-surface">Google Drive Storage</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Stores your Notes Images and Practice Images in your own Google Drive under{' '}
                <code className="font-mono text-primary">LearnQuest / Subject / Module / Topic</code>.
              </p>
            </div>
          </div>

          <Badge
            variant={
              drive.status === 'connected'
                ? 'success'
                : drive.status === 'error'
                  ? 'error'
                  : drive.status === 'connecting'
                    ? 'amber'
                    : 'neutral'
            }
          >
            {drive.status === 'connected'
              ? 'Connected'
              : drive.status === 'connecting'
                ? 'Connecting...'
                : drive.status === 'error'
                  ? 'Error'
                  : 'Disconnected'}
          </Badge>
        </div>

        <div className="rounded-md bg-surface-container-low border border-outline-variant p-3.5 text-label-md text-on-surface-variant space-y-1">
          <p>
            <strong className="text-on-surface">Scope:</strong>{' '}
            <code className="font-mono">drive.file</code> (least-privilege — accesses only files created by LearnQuest).
          </p>
          <p>
            <strong className="text-on-surface">Token security:</strong> Kept in memory only (never stored in{' '}
            <code className="font-mono">localStorage</code>). Refreshing the tab clears the Drive session.
          </p>
          {drive.accountLabel ? (
            <p className="text-success font-label">Account: {drive.accountLabel}</p>
          ) : null}
          {!drive.configured ? (
            <p className="text-warning">
              Set <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in <code className="font-mono">.env.local</code> to enable Connect Google Drive.
            </p>
          ) : null}
          {drive.error ? <p className="text-error">{drive.error}</p> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {drive.status === 'connected' ? (
            <Button variant="secondary" onClick={() => void drive.disconnect()}>
              Disconnect Google Drive
            </Button>
          ) : (
            <Button
              onClick={() => void drive.connect()}
              disabled={!drive.configured || drive.status === 'connecting'}
            >
              {drive.status === 'connecting' ? 'Opening Google...' : 'Connect Google Drive'}
            </Button>
          )}
        </div>
      </Card>

      {/* Sound & Animation Settings */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-primary" />
            <h3 className="font-display text-title-lg text-on-surface">Sound &amp; Animations</h3>
          </div>
          <Button size="sm" variant="secondary" onClick={() => playUiSound('xp')}>
            Test sound
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-label text-label-md text-on-surface">Master sound</span>
            <input
              type="checkbox"
              checked={soundSettings.masterEnabled}
              onChange={(e) => updateSoundSettings({ masterEnabled: e.target.checked })}
            />
          </label>
          <div className="rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3 flex items-center justify-between gap-3">
            <span className="font-label text-label-md text-on-surface">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={soundSettings.volume}
              onChange={(e) => updateSoundSettings({ volume: Number(e.target.value) })}
              className="w-36 accent-primary"
            />
          </div>
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-body text-body-md text-on-surface">Button sounds</span>
            <input
              type="checkbox"
              checked={soundSettings.buttons}
              onChange={(e) => updateSoundSettings({ buttons: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-body text-body-md text-on-surface">Answer feedback sounds</span>
            <input
              type="checkbox"
              checked={soundSettings.answers}
              onChange={(e) => updateSoundSettings({ answers: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-body text-body-md text-on-surface">Card flip sounds</span>
            <input
              type="checkbox"
              checked={soundSettings.cards}
              onChange={(e) => updateSoundSettings({ cards: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-body text-body-md text-on-surface">XP &amp; achievement sounds</span>
            <input
              type="checkbox"
              checked={soundSettings.rewards}
              onChange={(e) => updateSoundSettings({ rewards: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-body text-body-md text-on-surface">Animations</span>
            <input
              type="checkbox"
              checked={soundSettings.animationsEnabled}
              onChange={(e) => updateSoundSettings({ animationsEnabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-sm border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="font-body text-body-md text-on-surface">Reduced motion</span>
            <input
              type="checkbox"
              checked={soundSettings.reducedMotion}
              onChange={(e) => updateSoundSettings({ reducedMotion: e.target.checked })}
            />
          </label>
        </div>
      </Card>

      <Card className="space-y-4">
        <div>
          <h3 className="font-display text-title-lg text-on-surface">Environment &amp; Integrations</h3>
          <p className="font-body text-body-md text-on-surface-variant">
            No real credentials are required while mock mode is active.
          </p>
        </div>

        <div className="divide-y divide-outline-variant/70">
          {integrations.map(({ name, icon: Icon, status, detail }) => (
            <div key={name} className="py-4 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="h-9 w-9 rounded-DEFAULT bg-surface-variant/70 text-primary flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-label text-label-lg text-on-surface">{name}</p>
                  <p className="font-mono text-[12px] text-on-surface-variant mt-0.5">{detail}</p>
                </div>
              </div>
              <Badge variant="amber">{status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
