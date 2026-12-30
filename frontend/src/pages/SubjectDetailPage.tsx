import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Circle,
  FileEdit,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, Input, ProgressBar } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function SubjectDetailPage() {
  const { subjectId } = useParams();
  const {
    state,
    addModule,
    moveModule,
    deleteModule,
    addTopic,
    moveTopic,
    deleteTopic,
    toggleTopicComplete,
    playUiSound,
  } = useLearnQuestStore();

  const subject = state.subjects.find((s) => s.id === subjectId);
  useDocumentTitle(subject?.title ?? 'Subject Detail');

  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});

  if (!subject) {
    return (
      <EmptyState
        icon={<ArrowLeft className="h-5 w-5" />}
        title="Subject not found"
        description="This subject may have been deleted."
        action={
          <Link to="/subjects">
            <Button>Back to subjects</Button>
          </Link>
        }
      />
    );
  }

  const modules = state.modules
    .filter((m) => m.subjectId === subject.id)
    .sort((a, b) => a.order - b.order);

  const handleAddModule = (e: FormEvent) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    addModule(subject.id, newModuleTitle.trim());
    setNewModuleTitle('');
    playUiSound('click');
  };

  const handleAddTopic = (moduleId: string) => {
    const title = (topicInputs[moduleId] ?? '').trim();
    if (!title) return;
    addTopic(subject.id, moduleId, title);
    setTopicInputs((prev) => ({ ...prev, [moduleId]: '' }));
    playUiSound('click');
  };

  return (
    <div className="space-y-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link to="/subjects" className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to subjects
          </Link>
          <h2 className="font-display text-headline-lg text-on-surface">{subject.title}</h2>
          <p className="font-body text-body-md text-on-surface-variant">{subject.description}</p>
        </div>
        <Link to="/content">
          <Button variant="secondary" leftIcon={<FileEdit className="h-4 w-4" />}>
            Open Content Manager
          </Button>
        </Link>
      </div>

      <Card>
        <form onSubmit={handleAddModule} className="flex flex-col sm:flex-row gap-3 items-end">
          <Input
            label="Add new module"
            value={newModuleTitle}
            onChange={(e) => setNewModuleTitle(e.target.value)}
            placeholder="e.g., Distributed Transactions & 2PC"
          />
          <Button type="submit" leftIcon={<Plus className="h-4 w-4" />} className="shrink-0">
            Add module
          </Button>
        </form>
      </Card>

      {modules.length === 0 ? (
        <EmptyState
          icon={<Plus className="h-5 w-5" />}
          title="No modules yet"
          description="Add your first module above to start organizing topics."
        />
      ) : (
        <div className="space-y-gutter-md">
          {modules.map((mod, mIdx) => {
            const topics = state.topics
              .filter((t) => t.moduleId === mod.id)
              .sort((a, b) => a.order - b.order);
            const doneCount = topics.filter((t) => t.completed).length;
            const modProgress = topics.length > 0 ? Math.round((doneCount / topics.length) * 100) : 0;

            return (
              <Card key={mod.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">Module {mIdx + 1}</Badge>
                      <h3 className="font-display text-title-lg text-on-surface truncate">{mod.title}</h3>
                    </div>
                    <div className="flex items-center gap-3 text-label-md text-on-surface-variant">
                      <span>
                        {doneCount}/{topics.length} topics completed
                      </span>
                      <span className="font-mono text-primary">{modProgress}%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => moveModule(mod.id, 'up')} disabled={mIdx === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => moveModule(mod.id, 'down')}
                      disabled={mIdx === modules.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (window.confirm(`Delete module "${mod.title}" and its topics?`)) {
                          deleteModule(mod.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-error" />
                    </Button>
                  </div>
                </div>

                <ProgressBar value={modProgress} size="sm" />

                <ul className="space-y-2">
                  {topics.map((topic, tIdx) => (
                    <li
                      key={topic.id}
                      className="rounded-md bg-surface-container-low border border-outline-variant px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleTopicComplete(topic.id)}
                          aria-label={topic.completed ? 'Mark incomplete' : 'Mark complete'}
                          className="text-primary shrink-0"
                        >
                          {topic.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-success" />
                          ) : (
                            <Circle className="h-5 w-5 text-on-surface-variant" />
                          )}
                        </button>
                        <Link
                          to={`/topics/${topic.id}`}
                          className="font-label text-label-lg text-on-surface hover:text-primary truncate"
                        >
                          {topic.title}
                        </Link>
                      </div>

                      <div className="flex items-center gap-1">
                        <Link to={`/topics/${topic.id}`}>
                          <Button size="sm" variant="secondary">
                            Study
                          </Button>
                        </Link>
                        <Button size="icon" variant="ghost" onClick={() => moveTopic(topic.id, 'up')} disabled={tIdx === 0}>
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => moveTopic(topic.id, 'down')}
                          disabled={tIdx === topics.length - 1}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteTopic(topic.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-error" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-outline-variant/60">
                  <input
                    type="text"
                    value={topicInputs[mod.id] ?? ''}
                    onChange={(e) => setTopicInputs((prev) => ({ ...prev, [mod.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTopic(mod.id);
                      }
                    }}
                    placeholder="Add a topic under this module..."
                    className="flex-1 h-10 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <Button size="sm" variant="secondary" onClick={() => handleAddTopic(mod.id)} leftIcon={<Plus className="h-4 w-4" />}>
                    Add topic
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
