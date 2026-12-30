import { ArrowLeftRight, Clock, Flag, PenTool, Play, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DigitalScratchpad } from '@/components/common/DigitalScratchpad';
import { FocusShell } from '@/components/layout';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function McqPracticePage() {
  useDocumentTitle('MCQ Practice');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const linkedTopicId = searchParams.get('topic') ?? '';
  const { state, startTest, updateAttemptState, submitActiveAttempt, abandonActiveAttempt, playUiSound } = useLearnQuestStore();
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [sessionActive, setSessionActive] = useState(Boolean(linkedTopicId));

  // If opened from inside a Topic (?topic=...), skip the selector and start that topic's MCQs directly.
  useEffect(() => {
    if (!linkedTopicId) {
      setSessionActive(false);
      return;
    }
    if (state.activeAttempt?.config.topicId === linkedTopicId) {
      setSessionActive(true);
      return;
    }
    const found = state.topics.find((t) => t.id === linkedTopicId);
    if (!found) return;
    const topicMcqs = state.mcqs.filter((q) => q.topicId === found.id);
    if (topicMcqs.length === 0) return;

    startTest({
      id: `topic-${found.id}-${Date.now()}`,
      title: `${found.title} — Topic Quiz`,
      scopeType: 'topic',
      subjectId: found.subjectId,
      moduleId: found.moduleId,
      topicId: found.id,
      testViewType: 'single',
      questionCount: topicMcqs.length,
      durationMinutes: Math.max(5, topicMcqs.length * 2),
      positiveMarks: 4,
      negativeMarks: 1,
      shuffleQuestions: true,
      shuffleOptions: true,
      scratchpadEnabled: false,
    });
    setSessionActive(true);
  }, [linkedTopicId, startTest, state.activeAttempt?.config.topicId, state.mcqs, state.topics]);

  // Mandatory 3-level pre-test hierarchy selector (no auto-started random quiz)
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [negativeMarks, setNegativeMarks] = useState(1);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [questionCount, setQuestionCount] = useState(20);
  const [testViewType, setTestViewType] = useState<'single' | 'all'>('single');

  const attempt = state.activeAttempt;

  // Countdown timer (only ticks while session is active)
  useEffect(() => {
    if (!attempt || !sessionActive) return;
    const interval = window.setInterval(() => {
      if (attempt.remainingSeconds <= 1) {
        window.clearInterval(interval);
        const done = submitActiveAttempt();
        if (done) navigate(`/tests/${done.attemptId}/results`);
      } else {
        updateAttemptState({ remainingSeconds: attempt.remainingSeconds - 1 });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [attempt, navigate, sessionActive, submitActiveAttempt, updateAttemptState]);

  if (!attempt || !sessionActive) {
    const modules = state.modules
      .filter((m) => m.subjectId === selectedSubjectId)
      .sort((a, b) => a.order - b.order);
    const topics = state.topics
      .filter((t) => t.moduleId === selectedModuleId)
      .sort((a, b) => a.order - b.order);
    const selectedTopic = topics.find((t) => t.id === selectedTopicId) ?? null;
    const topicMcqs = selectedTopicId
      ? state.mcqs.filter((q) => q.topicId === selectedTopicId)
      : [];
    const effectiveCount = Math.min(questionCount, topicMcqs.length);

    const handleStartSelectedTopicTest = () => {
      if (!selectedTopic || topicMcqs.length === 0) return;
      startTest({
        id: `topic-${selectedTopic.id}-${Date.now()}`,
        title: `${selectedTopic.title} — Practice Test`,
        scopeType: 'topic',
        subjectId: selectedSubjectId,
        moduleId: selectedModuleId,
        topicId: selectedTopicId,
        testViewType,
        questionCount: Math.max(1, effectiveCount),
        durationMinutes: Math.max(1, durationMinutes),
        positiveMarks: 4,
        negativeMarks: Math.max(0, negativeMarks),
        shuffleQuestions,
        shuffleOptions,
        scratchpadEnabled: false,
      });
      playUiSound('click');
      setSessionActive(true);
    };

    return (
      <FocusShell subtitle="MCQ Practice" title="Select Topic to Start Test" backTo="/">
        <div className="max-w-3xl mx-auto space-y-gutter-lg">
          {attempt ? (
            <Card variant="tonal" className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge variant="amber">Paused test</Badge>
                <p className="font-label text-label-lg text-on-surface mt-1">{attempt.config.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={abandonActiveAttempt}>
                  Discard
                </Button>
                <Button size="sm" onClick={() => setSessionActive(true)}>
                  Resume test
                </Button>
              </div>
            </Card>
          ) : null}
          <Card className="space-y-5">
            <div>
              <h2 className="font-display text-headline-md text-on-surface">
                Choose Subject → Module → Topic
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Tests never auto-start with random questions. Select a specific topic first.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="mcq-subject" className="font-label text-label-md text-on-surface">
                  1. Subject
                </label>
                <select
                  id="mcq-subject"
                  value={selectedSubjectId}
                  onChange={(e) => {
                    setSelectedSubjectId(e.target.value);
                    setSelectedModuleId('');
                    setSelectedTopicId('');
                  }}
                  className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
                >
                  <option value="">Select subject...</option>
                  {state.subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="mcq-module" className="font-label text-label-md text-on-surface">
                  2. Module
                </label>
                <select
                  id="mcq-module"
                  value={selectedModuleId}
                  disabled={!selectedSubjectId}
                  onChange={(e) => {
                    setSelectedModuleId(e.target.value);
                    setSelectedTopicId('');
                  }}
                  className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface disabled:opacity-50"
                >
                  <option value="">{selectedSubjectId ? 'Select module...' : 'Select subject first'}</option>
                  {modules.map((mod) => (
                    <option key={mod.id} value={mod.id}>
                      {mod.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="mcq-topic" className="font-label text-label-md text-on-surface">
                  3. Topic
                </label>
                <select
                  id="mcq-topic"
                  value={selectedTopicId}
                  disabled={!selectedModuleId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface disabled:opacity-50"
                >
                  <option value="">{selectedModuleId ? 'Select topic...' : 'Select module first'}</option>
                  {topics.map((top) => (
                    <option key={top.id} value={top.id}>
                      {top.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedTopic ? (
              <div className="space-y-4 pt-4 border-t border-outline-variant/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-label text-label-lg text-on-surface">
                    {selectedTopic.title}
                  </p>
                  <Badge variant={topicMcqs.length > 0 ? 'success' : 'warning'}>
                    {topicMcqs.length} MCQ(s) available
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Question count"
                    type="number"
                    min={1}
                    max={Math.max(1, topicMcqs.length)}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value) || 1)}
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
                    label="Negative marking (−)"
                    type="number"
                    step="0.25"
                    min={0}
                    value={negativeMarks}
                    onChange={(e) => setNegativeMarks(Number(e.target.value) || 0)}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-4">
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
                      Shuffle options (ON by default)
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={testViewType === 'single' ? 'primary' : 'secondary'}
                      onClick={() => setTestViewType('single')}
                    >
                      Type 1
                    </Button>
                    <Button
                      size="sm"
                      variant={testViewType === 'all' ? 'primary' : 'secondary'}
                      onClick={() => setTestViewType('all')}
                    >
                      Type 2
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Link to="/content">
                    <Button variant="ghost" size="sm">
                      Import MCQs for this topic
                    </Button>
                  </Link>
                  <Button
                    size="lg"
                    leftIcon={<Play className="h-4 w-4" />}
                    disabled={effectiveCount === 0}
                    onClick={handleStartSelectedTopicTest}
                  >
                    Start Test ({effectiveCount} Qs)
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>

          <div className="text-center">
            <Link to="/tests/setup" className="font-label text-label-md text-primary hover:underline">
              Need a Full Module or Full Syllabus test? Open Test Setup →
            </Link>
          </div>
        </div>
      </FocusShell>
    );
  }

  const { config, questions, answers, marked, currentIndex, remainingSeconds } = attempt;
  const current = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  const selectOption = (questionId: string, label: 'A' | 'B' | 'C' | 'D') => {
    updateAttemptState({ answers: { ...answers, [questionId]: label } });
    playUiSound('click');
  };

  const clearResponse = (questionId: string) => {
    const next = { ...answers };
    delete next[questionId];
    updateAttemptState({ answers: next });
  };

  const toggleMark = (questionId: string) => {
    updateAttemptState({ marked: { ...marked, [questionId]: !marked[questionId] } });
  };

  const handleSubmit = () => {
    if (!window.confirm(`Submit test now? You have answered ${answeredCount} of ${questions.length} question(s).`)) {
      return;
    }
    const done = submitActiveAttempt();
    playUiSound('achievement');
    if (done) navigate(`/tests/${done.attemptId}/results`);
  };

  return (
    <FocusShell
      subtitle={`${config.scopeType.toUpperCase()} · +${config.positiveMarks} / −${config.negativeMarks}`}
      title={config.title}
      backTo={linkedTopicId ? `/topics/${linkedTopicId}` : '/'}
      utilitySlot={
        <div className="flex items-center gap-2">
          <Badge variant={remainingSeconds < 60 ? 'error' : 'neutral'}>
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{formatTimer(remainingSeconds)}</span>
          </Badge>
          <Button
            size="sm"
            variant={scratchpadOpen ? 'primary' : 'secondary'}
            leftIcon={<PenTool className="h-3.5 w-3.5" />}
            onClick={() => setScratchpadOpen((prev) => !prev)}
          >
            <span className="hidden sm:inline">Scratchpad</span>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ArrowLeftRight className="h-3.5 w-3.5" />}
            onClick={() => setSessionActive(false)}
          >
            <span className="hidden sm:inline">Change Topic</span>
          </Button>
          <Link to="/tests/setup" className="hidden md:inline-flex">
            <Button size="icon" variant="ghost" title="Test setup">
              <Settings2 className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-gutter-md">
        {scratchpadOpen ? <DigitalScratchpad onClose={() => setScratchpadOpen(false)} /> : null}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-gutter-lg items-start">
          {/* Questions Area */}
          <div className="lg:col-span-3 space-y-gutter-md">
            {config.testViewType === 'all' ? (
              questions.map((q, idx) => (
                <Card key={q.id} className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-label-md text-primary">Question {idx + 1}</span>
                    <Button
                      size="sm"
                      variant={marked[q.id] ? 'amber' : 'ghost'}
                      leftIcon={<Flag className="h-3.5 w-3.5" />}
                      onClick={() => toggleMark(q.id)}
                    >
                      {marked[q.id] ? 'Marked' : 'Mark'}
                    </Button>
                  </div>
                  <h2 className="font-display text-title-lg text-on-surface">{q.question}</h2>
                  <div className="space-y-2.5">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => selectOption(q.id, opt.label)}
                          className={cn(
                            'w-full text-left rounded-md border p-3.5 flex items-start gap-3 transition-colors',
                            selected
                              ? 'border-primary bg-surface-variant/60 ring-1 ring-primary'
                              : 'border-outline-variant bg-surface-container-low hover:border-primary/60',
                          )}
                        >
                          <span
                            className={cn(
                              'h-7 w-7 rounded-full flex items-center justify-center font-mono text-label-md shrink-0',
                              selected ? 'bg-primary text-on-primary' : 'bg-surface-container-highest',
                            )}
                          >
                            {opt.label}
                          </span>
                          <span className="font-body text-body-md text-on-surface">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              ))
            ) : current ? (
              <Card className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-label-md text-primary">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <Button
                    size="sm"
                    variant={marked[current.id] ? 'amber' : 'secondary'}
                    leftIcon={<Flag className="h-3.5 w-3.5" />}
                    onClick={() => toggleMark(current.id)}
                  >
                    {marked[current.id] ? 'Marked for review' : 'Mark for review'}
                  </Button>
                </div>

                <h2 className="font-display text-headline-md text-on-surface leading-snug">
                  {current.question}
                </h2>

                <div className="space-y-3">
                  {current.options.map((opt) => {
                    const selected = answers[current.id] === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => selectOption(current.id, opt.label)}
                        className={cn(
                          'w-full text-left rounded-md border p-4 flex items-start gap-3.5 transition-all',
                          selected
                            ? 'border-primary bg-surface-variant/60 ring-1 ring-primary'
                            : 'border-outline-variant bg-surface-container-low hover:border-primary/60',
                        )}
                      >
                        <span
                          className={cn(
                            'h-7 w-7 rounded-full flex items-center justify-center font-mono text-label-md shrink-0',
                            selected ? 'bg-primary text-on-primary' : 'bg-surface-container-highest',
                          )}
                        >
                          {opt.label}
                        </span>
                        <span className="font-body text-body-md text-on-surface leading-relaxed">
                          {opt.text}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant/60">
                  <Button variant="secondary" onClick={() => clearResponse(current.id)}>
                    Clear response
                  </Button>
                  <div className="flex items-center gap-2.5">
                    <Button
                      variant="secondary"
                      disabled={currentIndex === 0}
                      onClick={() => updateAttemptState({ currentIndex: Math.max(0, currentIndex - 1) })}
                    >
                      Previous
                    </Button>
                    <Button
                      onClick={() => {
                        if (currentIndex < questions.length - 1) {
                          updateAttemptState({ currentIndex: currentIndex + 1 });
                        } else {
                          handleSubmit();
                        }
                      }}
                    >
                      {currentIndex < questions.length - 1 ? 'Save & next' : 'Finish & submit'}
                    </Button>
                  </div>
                </div>
              </Card>
            ) : null}
          </div>

          {/* Question Palette */}
          <Card className="space-y-4 lg:sticky lg:top-20">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-title-md text-on-surface">Question Palette</h3>
              <span className="font-mono text-label-md text-on-surface-variant">
                {answeredCount}/{questions.length}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.id]);
                const isMarked = Boolean(marked[q.id]);
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => updateAttemptState({ currentIndex: idx })}
                    className={cn(
                      'h-9 rounded-sm font-mono text-label-md border transition-colors',
                      isMarked
                        ? 'bg-secondary-container text-on-secondary-container border-secondary-container'
                        : isAnswered
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface-variant border-outline-variant',
                      isCurrent ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface' : '',
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3 text-[12px] text-on-surface-variant font-body">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-secondary-container" /> Marked
              </span>
            </div>
            <Button className="w-full" onClick={handleSubmit}>
              Finish &amp; submit test
            </Button>
          </Card>
        </div>
      </div>
    </FocusShell>
  );
}
