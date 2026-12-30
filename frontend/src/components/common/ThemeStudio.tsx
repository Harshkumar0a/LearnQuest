import { Check, Moon, Palette, RotateCcw, Sun } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { THEME_PRESETS, type ThemePresetId } from '@/lib/themes';
import { cn } from '@/lib/cn';

export function ThemeStudio() {
  const { theme, setTheme, preset, applyPreset, resetPreset, loadingPreset } = useTheme();
  const [selectedPreview, setSelectedPreview] = useState<ThemePresetId>(preset);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleApply = async (id: ThemePresetId) => {
    setSaving(true);
    setSavedNotice(null);
    try {
      await applyPreset(id);
      setSelectedPreview(id);
      const found = THEME_PRESETS.find((t) => t.id === id);
      setSavedNotice(`Applied "${found?.name ?? id}" theme.`);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setSavedNotice(null);
    try {
      await resetPreset();
      setSelectedPreview('default');
      setSavedNotice('Reset to default LearnQuest theme.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="h-10 w-10 rounded-DEFAULT bg-surface-variant/70 text-primary flex items-center justify-center shrink-0">
            <Palette className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-title-lg text-on-surface">Theme Studio</h3>
            <p className="font-body text-body-md text-on-surface-variant">
              Pick from 8 distinct visual styles. Your chosen theme syncs automatically across browsers.
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="secondary"
          disabled={saving || preset === 'default'}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          onClick={() => void handleReset()}
        >
          Reset to default
        </Button>
      </div>

      {/* Light / Dark Appearance Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-container-low border border-outline-variant p-3.5">
        <div>
          <p className="font-label text-label-lg text-on-surface">Appearance</p>
          <p className="font-body text-label-md text-on-surface-variant">
            Every theme preset supports both Light and Dark variants.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-surface-container p-1 border border-outline-variant/60">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors',
              theme === 'light'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            <Sun className="h-3.5 w-3.5" /> Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors',
              theme === 'dark'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            <Moon className="h-3.5 w-3.5" /> Dark
          </button>
        </div>
      </div>

      {savedNotice ? (
        <p className="font-label text-label-md text-success">{savedNotice}</p>
      ) : null}

      {loadingPreset ? (
        <p className="font-body text-label-md text-on-surface-variant">
          Loading saved theme preference...
        </p>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {THEME_PRESETS.map((item) => {
          const isActive = preset === item.id;
          const isFocused = selectedPreview === item.id;
          return (
            <div
              key={item.id}
              onClick={() => setSelectedPreview(item.id)}
              className={cn(
                'rounded-lg border p-3 flex flex-col justify-between gap-3 cursor-pointer transition-all',
                isActive
                  ? 'border-primary ring-2 ring-primary/30 bg-surface-container-low'
                  : isFocused
                    ? 'border-primary/60 bg-surface-container-low'
                    : 'border-outline-variant bg-surface-container-lowest hover:border-primary/50',
              )}
            >
              {/* Miniature Visual Identity Preview */}
              <div
                className="h-28 rounded-md p-2.5 flex flex-col justify-between overflow-hidden"
                style={{ background: item.previewBg }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="h-2 w-12 rounded-full"
                    style={{ background: item.previewAccent }}
                  />
                  {isActive ? (
                    <span
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full"
                      style={{ background: item.previewAccent, color: '#ffffff' }}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  ) : null}
                </div>

                <div
                  className="p-2 flex flex-col gap-1.5"
                  style={{
                    background: item.previewCardBg,
                    border: item.previewBorder,
                    boxShadow: item.previewShadow,
                    borderRadius: item.radiusLabel,
                    color: item.previewText,
                  }}
                >
                  <span
                    className="h-2 w-3/4 rounded-full opacity-80"
                    style={{ background: item.previewText }}
                  />
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="h-1.5 w-1/2 rounded-full opacity-40"
                      style={{ background: item.previewText }}
                    />
                    <span
                      className="h-4 w-10 rounded-full"
                      style={{ background: item.previewAccent }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-title-md text-on-surface">{item.name}</h4>
                  {isActive ? <Badge variant="success">Active</Badge> : null}
                </div>
                <p className="font-body text-[12px] text-on-surface-variant leading-snug">
                  {item.tagline}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1">
                    {item.swatches.map((color, idx) => (
                      <span
                        key={`${item.id}-${color}-${idx}`}
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    r:{item.radiusLabel}
                  </span>
                </div>
              </div>

              <Button
                size="sm"
                variant={isActive ? 'secondary' : 'primary'}
                disabled={saving || isActive}
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleApply(item.id);
                }}
              >
                {isActive ? 'Active theme' : 'Apply theme'}
              </Button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
