import { ArrowRight, BookOpen, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Dialog, EmptyState, Input, ProgressBar } from '@/components/ui';
import { useLearnQuestStore, type LqSubject } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function SubjectsPage() {
  useDocumentTitle('Subjects');
  const { state, addSubject, updateSubject, deleteSubject, playUiSound } = useLearnQuestStore();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LqSubject | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Systems');
  const [description, setDescription] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<LqSubject | null>(null);

  const resetForm = () => {
    setTitle('');
    setCategory('Systems');
    setDescription('');
    setEditing(null);
    setShowForm(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateSubject(editing.id, { title: title.trim(), category: category.trim(), description: description.trim() });
    } else {
      addSubject({
        title: title.trim(),
        category: category.trim() || 'General',
        description: description.trim(),
        accentColor: '#005C55',
      });
    }
    playUiSound('click');
    resetForm();
  };

  const openEdit = (subject: LqSubject) => {
    setEditing(subject);
    setTitle(subject.title);
    setCategory(subject.category);
    setDescription(subject.description);
    setShowForm(true);
  };

  return (
    <div className="space-y-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-headline-md text-on-surface">Subject Library</h2>
          <p className="font-body text-body-md text-on-surface-variant mt-0.5">
            Create, edit, and organize your independent subjects, modules, and topics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/syllabus-import">
            <Button variant="secondary" leftIcon={<Upload className="h-4 w-4" />}>
              Bulk syllabus import
            </Button>
          </Link>
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setShowForm((prev) => !prev);
            }}
          >
            Create subject
          </Button>
        </div>
      </div>

      {showForm ? (
        <Card className="space-y-4">
          <h3 className="font-display text-title-lg text-on-surface">
            {editing ? 'Edit subject' : 'New subject'}
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <Input
              label="Subject title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Computer Networks"
              required
            />
            <Input
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Core CS"
            />
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short syllabus overview"
            />
            <div className="md:col-span-3 flex items-center gap-2.5 justify-end">
              <Button variant="secondary" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save changes' : 'Add subject'}</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {state.subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects yet"
          description="Create your first subject or paste an entire syllabus to build your study hierarchy automatically."
          action={
            <Button onClick={() => setShowForm(true)} leftIcon={<Plus className="h-4 w-4" />}>
              Create subject
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {state.subjects.map((subject) => {
            const subModules = state.modules.filter((m) => m.subjectId === subject.id);
            const subTopics = state.topics.filter((t) => t.subjectId === subject.id);
            const completedTopics = subTopics.filter((t) => t.completed).length;
            const progress = subTopics.length > 0 ? Math.round((completedTopics / subTopics.length) * 100) : 0;

            return (
              <Card key={subject.id} className="flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT bg-surface-variant/70 text-primary">
                      <BookOpen className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="flex items-center gap-1">
                      <Badge variant="neutral">{subject.category}</Badge>
                      <Button size="icon" variant="ghost" onClick={() => openEdit(subject)} title="Edit subject">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeleteTarget(subject)}
                        title="Delete subject"
                      >
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display text-title-lg text-on-surface">{subject.title}</h3>
                    <p className="font-body text-body-md text-on-surface-variant mt-1">
                      {subject.description || 'No description added yet.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-outline-variant/60">
                  <div className="flex items-center justify-between text-label-md">
                    <span className="text-on-surface-variant">
                      {subModules.length} modules · {completedTopics}/{subTopics.length} topics done
                    </span>
                    <span className="font-mono font-bold text-primary">{progress}%</span>
                  </div>
                  <ProgressBar value={progress} size="sm" />
                  <div className="flex items-center justify-end pt-1">
                    <Link
                      to={`/subjects/${subject.id}`}
                      className="inline-flex items-center gap-1 text-primary font-label text-label-lg hover:underline"
                    >
                      Manage modules &amp; topics <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete subject?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" along with its nested modules, topics, MCQs, and flashcards from local mock state.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteTarget) {
                  deleteSubject(deleteTarget.id);
                  playUiSound('click');
                }
                setDeleteTarget(null);
              }}
            >
              Delete subject
            </Button>
          </>
        }
      >
        <p className="font-body text-body-md text-on-surface-variant">
          You can recreate or re-import this subject later via Bulk Syllabus Import.
        </p>
      </Dialog>
    </div>
  );
}
