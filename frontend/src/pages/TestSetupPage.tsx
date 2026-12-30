import { Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function TestSetupPage() {
  useDocumentTitle('Test Setup');
  const navigate = useNavigate();
  const { state, startTest, abandonActiveAttempt } = useLearnQuestStore();

  const [scopeType, setScopeType] = useState<'topic' | 'module' | 'syllabus' | 'custom'>('syllabus');
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id ?? '');
  const [moduleId, setModuleId] = useState(state.modules[0]?.id ?? '');
  const [topicId, setTopicId] = useState(state.topics[0]?.id ?? '');
  const [viewType, setViewType] = useState<'single' | 'all'>('single');
  const [questionCount, setQuestionCount] = useState(100);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [positiveMarks, setPositiveMarks] = useState(4);
  const [negativeMarks, setNegativeMarks] = useState(1);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(false);

  const availablePool = state.mcqs.filter((q) => {
    if (scopeType === 'topic') return q.topicId === topicId;
    if (scopeType === 'module') return q.moduleId === moduleId;
    if (scopeType === 'custom') return q.subjectId === subjectId;
    return true;
  });

  const effectiveCount = Math.min(questionCount, availablePool.length);

  const handleStart = () => {
    const labelMap = {
      syllabus: 'Full Syllabus Mock Test',
      module: 'Full Module Test',
      topic: 'Topic MCQ Test',
      custom: 'Custom Subject Test',
    };
    const attempt = startTest({
      id: `cfg-${Date.now()}`,
      title: labelMap[scopeType],
      scopeType,
      subjectId: scopeType === 'custom' ? subjectId : undefined,
      moduleId: scopeType === 'module' ? moduleId : undefined,
      topicId: scopeType === 'topic' ? topicId : undefined,
      testViewType: viewType,
      questionCount: Math.max(1, effectiveCount),
      durationMinutes: Math.max(1, durationMinutes),
      positiveMarks: Math.max(0.5, positiveMarks),
      negativeMarks: Math.max(0, negativeMarks),
      shuffleQuestions,
      shuffleOptions,
      scratchpadEnabled: false,
    });
    if (attempt) navigate('/practice');
  };

  return (
    <div className="space-y-gutter-lg max-w-4xl">
      <div>
        <h2 className="font-display text-headline-md text-on-surface">Configure MCQ Test</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Respects your real question bank count — never invents filler questions.
        </p>
      </div>

      {state.activeAttempt ? (
        <Card variant="tonal" className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="amber">Interrupted test detected</Badge>
            <p className="font-display text-title-md text-on-surface mt-1">
              {state.activeAttempt.config.title}
            </p>
            <p className="font-body text-label-md text-on-surface-variant">
              {Object.keys(state.activeAttempt.answers).length} / {state.activeAttempt.questions.length} answered
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={abandonActiveAttempt} leftIcon={<RotateCcw className="h-4 w-4" />}>
              Discard
            </Button>
            <Button onClick={() => navigate('/practice')}>Resume test</Button>
          </div>
        </Card>
      ) : null}

      <Card className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(
            [
              { id: 'syllabus', label: 'Full Syllabus' },
              { id: 'module', label: 'Full Module' },
              { id: 'topic', label: 'Topic Quiz' },
              { id: 'custom', label: 'Custom Subject' },
            ] as const
          ).map((item) => (
            <Button
              key={item.id}
              variant={scopeType === item.id ? 'primary' : 'secondary'}
              onClick={() => {
                setScopeType(item.id);
                if (item.id === 'syllabus') {
                  setQuestionCount(100);
                  setDurationMinutes(90);
                } else {
                  setQuestionCount(20);
                  setDurationMinutes(25);
                }
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>

        {scopeType === 'custom' ? (
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
          >
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        ) : null}

        {scopeType === 'module' ? (
          <select
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
          >
            {state.modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        ) : null}

        {scopeType === 'topic' ? (
          <select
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
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input
            label="Question count"
            type="number"
            min={1}
            max={500}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value) || 1)}
            helperText={`${availablePool.length} available in scope`}
          />
          <Input
            label="Duration (mins)"
            type="number"
            min={1}
            max={240}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 1)}
          />
          <Input
            label="Positive marks (+)"
            type="number"
            step="0.5"
            min={0.5}
            value={positiveMarks}
            onChange={(e) => setPositiveMarks(Number(e.target.value) || 1)}
          />
          <Input
            label="Negative marks (−)"
            type="number"
            step="0.25"
            min={0}
            value={negativeMarks}
            onChange={(e) => setNegativeMarks(Number(e.target.value) || 0)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="font-label text-label-md text-on-surface">Test Layout</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={viewType === 'single' ? 'primary' : 'secondary'}
                onClick={() => setViewType('single')}
              >
                Type 1: One-by-one
              </Button>
              <Button
                variant={viewType === 'all' ? 'primary' : 'secondary'}
                onClick={() => setViewType('all')}
              >
                Type 2: All questions
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-label text-label-md text-on-surface">Randomization</p>
            <div className="flex flex-wrap gap-4 pt-2">
              <label className="inline-flex items-center gap-2 font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                />
                Shuffle questions
              </label>
              <label className="inline-flex items-center gap-2 font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                />
                Shuffle options
              </label>
            </div>
          </div>
        </div>

        {/* Scoring formula display */}
        <div className="rounded-md bg-surface-variant/60 border border-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-label text-label-md text-primary">Scoring Formula</p>
            <p className="font-mono text-label-lg text-on-surface">
              Score = (Correct × +{positiveMarks}) − (Wrong × {negativeMarks}) · Skipped = 0
            </p>
          </div>
          <Badge variant="neutral">Max Marks: {effectiveCount * positiveMarks}</Badge>
        </div>

        <div className="flex justify-end">
          <Button
            size="lg"
            leftIcon={<Play className="h-4 w-4" />}
            disabled={effectiveCount === 0}
            onClick={handleStart}
          >
            Start test ({effectiveCount} Qs)
          </Button>
        </div>
      </Card>
    </div>
  );
}
