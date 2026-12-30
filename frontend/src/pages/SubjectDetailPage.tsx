import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FileEdit,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Button, Card, Dialog, EmptyState, Input, ProgressBar } from '@/components/ui';
import { useLearnQuestStore, type LqModule } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

export function SubjectDetailPage() {
  const { subjectId } = useParams();
  const {
    state,
    addModule,
    renameModule,
    moveModule,
    deleteModule,
    addTopic,
    updateTopic,
    moveTopic,
    deleteTopic,
    toggleTopicComplete,
    playUiSound,
  } = useLearnQuestStore();

  const subject = state.subjects.find((s) => s.id === subjectId);
  useDocumentTitle(subject?.title ?? 'Subject Detail');

  // Edit Mode defaults to OFF for a calm, learning-focused interface
  const [editMode, setEditMode] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [renamingModuleId, setRenamingModuleId] = useState<string | null>(null);
  const [renamingModuleValue, setRenamingModuleValue] = useState('');
  const [renamingTopicId, setRenamingTopicId] = useState<string | null>(null);
  const [renamingTopicValue, setRenamingTopicValue] = useState('');
  const [deleteModuleTarget, setDeleteModuleTarget] = useState<LqModule | null>(null);

  if (!subject) {
    return (
      <EmptyState
        icon={<BookOpen className="h-5 w-5" />}
        title="Subject not found"
        description="This subject may have been deleted or belongs to another account."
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

  const allTopics = state.topics.filter((t) => t.subjectId === subject.id);
  const totalCompletedTopics = allTopics.filter((t) => t.completed).length;
  const overallPercent =
    allTopics.length > 0 ? Math.round((totalCompletedTopics / allTopics.length) * 100) : 0;

  const toggleCollapse = (moduleId: string) => {
    setCollapsedModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  };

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

  const commitModuleRename = (id: string) => {
    if (renamingModuleValue.trim()) {
      renameModule(id, renamingModuleValue.trim());
    }
    setRenamingModuleId(null);
  };

  const commitTopicRename = (id: string) => {
    if (renamingTopicValue.trim()) {
      updateTopic(id, { title: renamingTopicValue.trim() });
    }
    setRenamingTopicId(null);
  };

  return (
    <div className="space-y-gutter-lg max-w-5xl">
      {/* Breadcrumb + Edit Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-label text-label-md text-on-surface-variant">
          <Link to="/subjects" className="hover:text-primary transition-colors">
            Subjects
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="text-on-surface font-semibold truncate">{subject.title}</span>
        </nav>

        <div className="flex items-center gap-3">
          <AnimatePresence>
            {editMode ? (
              <motion.div
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                transition={{ duration: 0.16 }}
              >
                <Link to="/content">
                  <Button size="sm" variant="secondary" leftIcon={<FileEdit className="h-4 w-4" />}>
                    Content Studio
                  </Button>
                </Link>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <button
            type="button"
            role="switch"
            aria-checked={editMode}
            onClick={() => {
              setEditMode((prev) => !prev);
              setRenamingModuleId(null);
              setRenamingTopicId(null);
              playUiSound('click');
            }}
            className={cn(
              'inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 font-label text-label-md transition-all',
              editMode
                ? 'bg-primary text-on-primary border-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary/60',
            )}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Mode</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-mono text-[11px] font-bold',
                editMode
                  ? 'bg-white/20 text-on-primary'
                  : 'bg-surface-container-highest text-on-surface-variant',
              )}
            >
              {editMode ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Subject Hero Summary */}
      <Card className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <Badge variant="neutral">{subject.category}</Badge>
            <h2 className="font-display text-display-lg-mobile sm:text-headline-lg text-on-surface">
              {subject.title}
            </h2>
            {subject.description ? (
              <p className="font-body text-body-md text-on-surface-variant">{subject.description}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-md bg-surface-container-low px-3.5 py-2.5 text-center border border-outline-variant/60">
              <p className="font-mono text-title-lg text-on-surface">{modules.length}</p>
              <p className="font-label text-[11px] text-on-surface-variant">Modules</p>
            </div>
            <div className="rounded-md bg-surface-container-low px-3.5 py-2.5 text-center border border-outline-variant/60">
              <p className="font-mono text-title-lg text-success">
                {totalCompletedTopics}/{allTopics.length}
              </p>
              <p className="font-label text-[11px] text-on-surface-variant">Completed</p>
            </div>
            <div className="rounded-md bg-surface-container-low px-3.5 py-2.5 text-center border border-outline-variant/60">
              <p className="font-mono text-title-lg text-primary">{overallPercent}%</p>
              <p className="font-label text-[11px] text-on-surface-variant">Mastery</p>
            </div>
          </div>
        </div>

        <ProgressBar value={overallPercent} size="md" label="Overall subject progress" />
      </Card>

      {/* Add Module Control — visible ONLY when Edit Mode is ON */}
      <AnimatePresence>
        {editMode ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <Card>
              <form onSubmit={handleAddModule} className="flex flex-col sm:flex-row gap-3 items-end">
                <Input
                  label="Add new module"
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  placeholder="e.g., Network Layer & Routing"
                />
                <Button type="submit" leftIcon={<Plus className="h-4 w-4" />} className="shrink-0">
                  Add module
                </Button>
              </form>
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Modules List */}
      {modules.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No modules yet"
          description={
            editMode
              ? 'Add your first module using the form above to organize topics.'
              : 'Turn on Edit Mode above to add modules and topics to this subject.'
          }
          action={
            !editMode ? (
              <Button variant="secondary" onClick={() => setEditMode(true)} leftIcon={<Pencil className="h-4 w-4" />}>
                Turn on Edit Mode
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {modules.map((mod, mIdx) => {
            const topics = state.topics
              .filter((t) => t.moduleId === mod.id)
              .sort((a, b) => a.order - b.order);
            const doneCount = topics.filter((t) => t.completed).length;
            const modProgress = topics.length > 0 ? Math.round((doneCount / topics.length) * 100) : 0;
            const isCollapsed = Boolean(collapsedModules[mod.id]);

            return (
              <Card key={mod.id} className="space-y-4">
                {/* Module Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCollapse(mod.id)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1 group"
                  >
                    <span className="h-8 w-8 rounded-full bg-surface-container-low border border-outline-variant/70 flex items-center justify-center text-on-surface-variant group-hover:text-primary transition-colors shrink-0">
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="neutral">Module {mIdx + 1}</Badge>
                        {renamingModuleId === mod.id ? (
                          <input
                            autoFocus
                            value={renamingModuleValue}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setRenamingModuleValue(e.target.value)}
                            onBlur={() => commitModuleRename(mod.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitModuleRename(mod.id);
                              if (e.key === 'Escape') setRenamingModuleId(null);
                            }}
                            className="h-8 rounded-sm border border-primary bg-surface-container-lowest px-2 font-display text-title-md text-on-surface"
                          />
                        ) : (
                          <h3 className="font-display text-title-lg text-on-surface truncate">
                            {mod.title}
                          </h3>
                        )}
                      </div>
                      <p className="font-body text-label-md text-on-surface-variant">
                        {doneCount}/{topics.length} topics completed ·{' '}
                        <span className="font-mono text-primary font-semibold">{modProgress}%</span>
                      </p>
                    </div>
                  </button>

                  {editMode ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Rename module"
                        onClick={() => {
                          setRenamingModuleId(mod.id);
                          setRenamingModuleValue(mod.title);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Move module up"
                        onClick={() => moveModule(mod.id, 'up')}
                        disabled={mIdx === 0}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Move module down"
                        onClick={() => moveModule(mod.id, 'down')}
                        disabled={mIdx === modules.length - 1}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Delete module"
                        onClick={() => setDeleteModuleTarget(mod)}
                      >
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  ) : null}
                </div>

                <ProgressBar value={modProgress} size="sm" label={`${mod.title} progress`} />

                {/* Expandable Topic Cards */}
                <AnimatePresence initial={false}>
                  {!isCollapsed ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden space-y-3"
                    >
                      {topics.length === 0 ? (
                        <p className="font-body text-label-md text-on-surface-variant py-2">
                          No topics in this module yet.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {topics.map((topic, tIdx) => (
                            <li
                              key={topic.id}
                              className="rounded-md bg-surface-container-low/80 border border-outline-variant/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:border-primary/50 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => toggleTopicComplete(topic.id)}
                                  aria-label={topic.completed ? 'Mark incomplete' : 'Mark complete'}
                                  className="shrink-0"
                                >
                                  {topic.completed ? (
                                    <CheckCircle2 className="h-5 w-5 text-success" />
                                  ) : (
                                    <Circle className="h-5 w-5 text-on-surface-variant" />
                                  )}
                                </button>

                                {renamingTopicId === topic.id ? (
                                  <input
                                    autoFocus
                                    value={renamingTopicValue}
                                    onChange={(e) => setRenamingTopicValue(e.target.value)}
                                    onBlur={() => commitTopicRename(topic.id)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') commitTopicRename(topic.id);
                                      if (e.key === 'Escape') setRenamingTopicId(null);
                                    }}
                                    className="h-8 flex-1 rounded-sm border border-primary bg-surface-container-lowest px-2 font-label text-label-lg text-on-surface"
                                  />
                                ) : (
                                  <div className="min-w-0">
                                    <Link
                                      to={`/topics/${topic.id}`}
                                      className="font-label text-label-lg text-on-surface hover:text-primary block truncate"
                                    >
                                      {topic.title}
                                    </Link>
                                    <span className="font-body text-[12px] text-on-surface-variant">
                                      {topic.completed ? 'Completed' : 'Not started'} · {topic.readTimeMinutes} min read
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <Link to={`/topics/${topic.id}`}>
                                  <Button size="sm" variant={topic.completed ? 'secondary' : 'primary'}>
                                    {topic.completed ? 'Review' : 'Study'}
                                  </Button>
                                </Link>

                                {editMode ? (
                                  <>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="Rename topic"
                                      onClick={() => {
                                        setRenamingTopicId(topic.id);
                                        setRenamingTopicValue(topic.title);
                                      }}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="Move topic up"
                                      onClick={() => moveTopic(topic.id, 'up')}
                                      disabled={tIdx === 0}
                                    >
                                      <ArrowUp className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="Move topic down"
                                      onClick={() => moveTopic(topic.id, 'down')}
                                      disabled={tIdx === topics.length - 1}
                                    >
                                      <ArrowDown className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="Delete topic"
                                      onClick={() => deleteTopic(topic.id)}
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-error" />
                                    </Button>
                                  </>
                                ) : null}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {editMode ? (
                        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-outline-variant/60">
                          <input
                            type="text"
                            value={topicInputs[mod.id] ?? ''}
                            onChange={(e) =>
                              setTopicInputs((prev) => ({ ...prev, [mod.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddTopic(mod.id);
                              }
                            }}
                            placeholder="Add a topic under this module..."
                            className="flex-1 h-10 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleAddTopic(mod.id)}
                            leftIcon={<Plus className="h-4 w-4" />}
                          >
                            Add topic
                          </Button>
                        </div>
                      ) : null}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Module Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteModuleTarget)}
        onClose={() => setDeleteModuleTarget(null)}
        title="Delete module?"
        description={
          deleteModuleTarget
            ? `This will permanently delete "${deleteModuleTarget.title}" and all topics inside it.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteModuleTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteModuleTarget) {
                  deleteModule(deleteModuleTarget.id);
                  playUiSound('click');
                }
                setDeleteModuleTarget(null);
              }}
            >
              Delete module
            </Button>
          </>
        }
      >
        <p className="font-body text-body-md text-on-surface-variant">
          This action cannot be undone.
        </p>
      </Dialog>
    </div>
  );
}
