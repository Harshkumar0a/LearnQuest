import { AlertTriangle, FileText, ShieldAlert, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, Input, ProgressBar } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const STYLE_PRESETS = [
  { id: 'blue-ink-lined', label: 'Blue Ink · Lined Notebook' },
  { id: 'black-ink-clean', label: 'Black Ink · Clean Grid' },
  { id: 'colorful-headings', label: 'Colorful Headings · Study Sheet' },
  { id: 'math-diagram', label: 'Math & Flowchart Layout' },
];

export function AiNotesPage() {
  useDocumentTitle('AI Handwritten Notes');
  const {
    state,
    aiUserUsedToday,
    aiUserRemainingToday,
    aiGlobalRemainingNeurons,
    aiUserDailyLimit,
    aiGlobalDailyBudget,
    generateMockAiNote,
    deleteAiGeneration,
    playUiSound,
  } = useLearnQuestStore();

  const [topicId, setTopicId] = useState(state.topics[0]?.id ?? '');
  const [stylePreset, setStylePreset] = useState(STYLE_PRESETS[0].id);
  const [prompt, setPrompt] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleGenerate = (event: FormEvent) => {
    event.preventDefault();
    if (!prompt.trim()) return;
    const result = generateMockAiNote(topicId || undefined, prompt, stylePreset);
    if (!result.ok) {
      setFeedback(result.error ?? 'Generation blocked by quota controller.');
      playUiSound('wrong');
      return;
    }
    setFeedback('Mock generation recorded (development mode — no real AI image generated).');
    setPrompt('');
    playUiSound('xp');
  };

  return (
    <div className="space-y-gutter-lg max-w-5xl">
      {/* Warning Banner */}
      <Card variant="tonal" className="flex items-start gap-3.5 border-warning/40">
        <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="font-display text-title-md text-on-surface">
            Important Notice — Model Accuracy &amp; Mock Mode
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            This is the only AI feature in LearnQuest and is locked to{' '}
            <code className="font-mono text-primary">@cf/black-forest-labs/flux-2-klein-4b</code>.
            AI-generated handwritten text may contain spelling or mathematical errors — always verify
            formulas. In development mode, requests are mocked locally and no real images are generated.
          </p>
        </div>
      </Card>

      {/* Quota Trackers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-title-md text-on-surface">Your Daily Quota (UTC)</h3>
            <Badge variant={aiUserRemainingToday === 0 ? 'error' : 'primary'}>
              {aiUserUsedToday} / {aiUserDailyLimit} used
            </Badge>
          </div>
          <ProgressBar value={aiUserUsedToday} max={aiUserDailyLimit} size="sm" />
          <p className="font-body text-label-md text-on-surface-variant">
            Max 10 successful images per UTC day · 1 image per request · no batch generation.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-title-md text-on-surface">Global Daily Budget (Est.)</h3>
            <Badge variant={aiGlobalRemainingNeurons < 320 ? 'error' : 'amber'}>
              {state.aiGlobalUsedNeuronsToday.toLocaleString()} / {aiGlobalDailyBudget.toLocaleString()} neurons
            </Badge>
          </div>
          <ProgressBar
            value={state.aiGlobalUsedNeuronsToday}
            max={aiGlobalDailyBudget}
            variant="amber"
            size="sm"
          />
          <p className="font-body text-label-md text-on-surface-variant">
            Fail-closed atomic reservation enforced in Supabase + Cloudflare Worker. No paid fallback.
          </p>
        </Card>
      </div>

      {/* Generator Form */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-title-lg text-on-surface">Generate Handwritten Note Sheet</h3>
          <Badge variant="neutral">
            <ShieldAlert className="h-3.5 w-3.5" /> Mock Dev Mode
          </Badge>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ai-topic" className="font-label text-label-lg text-on-surface">
                Link to topic
              </label>
              <select
                id="ai-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
              >
                {state.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ai-style" className="font-label text-label-lg text-on-surface">
                Notebook style
              </label>
              <select
                id="ai-style"
                value={stylePreset}
                onChange={(e) => setStylePreset(e.target.value)}
                className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
              >
                {STYLE_PRESETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Topic content & image prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Neat blue-ink handwritten notes explaining Raft leader election flowchart"
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-label-md text-on-surface-variant">{feedback ?? 'Single-image request only.'}</p>
            <Button type="submit" disabled={!prompt.trim() || aiUserRemainingToday === 0}>
              Queue mock note generation
            </Button>
          </div>
        </form>
      </Card>

      {/* History */}
      <Card className="space-y-4">
        <h3 className="font-display text-title-lg text-on-surface">Generation History</h3>
        {state.aiGenerations.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            No generations yet. Submit a prompt above to test the quota tracker in mock mode.
          </p>
        ) : (
          <div className="space-y-3">
            {state.aiGenerations.map((gen) => (
              <div
                key={gen.id}
                className="rounded-md bg-surface-container-low border border-outline-variant p-4 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="h-9 w-9 rounded-DEFAULT bg-surface-variant/70 text-primary flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-on-surface">{gen.prompt}</p>
                    <p className="font-mono text-[12px] text-on-surface-variant">
                      {gen.model} · {gen.stylePreset} · ~{gen.estimatedNeurons} neurons · {gen.utcDay}
                    </p>
                    <p className="font-body text-label-md text-on-surface-variant mt-1">{gen.note}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="amber">{gen.status}</Badge>
                  <Button size="icon" variant="ghost" onClick={() => deleteAiGeneration(gen.id)}>
                    <Trash2 className="h-4 w-4 text-error" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
