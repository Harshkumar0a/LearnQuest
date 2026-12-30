import { CheckCircle2, Plus, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { parseSyllabusText, type ParsedSubject } from '@/lib/parsers';

const sampleSyllabus = `Subject: Computer Networks
Module 1: Physical & Data Link Layer
- OSI vs TCP/IP Model
- Framing and Error Detection
    * Parity bits
    * CRC polynomials
Module 2: Network Layer
- IPv4 Addressing & Subnetting
- Routing Algorithms
    * Dijkstra shortest path
    * Distance vector (Bellman-Ford)`;

export function SyllabusImportPage() {
  useDocumentTitle('Bulk Syllabus Import');
  const navigate = useNavigate();
  const { importSyllabusHierarchy, playUiSound } = useLearnQuestStore();

  const [rawText, setRawText] = useState(sampleSyllabus);
  const [preview, setPreview] = useState<ParsedSubject[] | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const handleParse = () => {
    setResultMsg(null);
    const parsed = parseSyllabusText(rawText);
    setPreview(parsed);
    playUiSound('click');
  };

  const handleRenameSubject = (sIdx: number, title: string) => {
    setPreview((prev) =>
      prev ? prev.map((s, i) => (i === sIdx ? { ...s, title } : s)) : prev,
    );
  };

  const handleRenameModule = (sIdx: number, mIdx: number, title: string) => {
    setPreview((prev) =>
      prev
        ? prev.map((s, i) =>
            i === sIdx
              ? { ...s, modules: s.modules.map((m, j) => (j === mIdx ? { ...m, title } : m)) }
              : s,
          )
        : prev,
    );
  };

  const handleDeleteTopic = (sIdx: number, mIdx: number, tIdx: number) => {
    setPreview((prev) =>
      prev
        ? prev.map((s, i) =>
            i === sIdx
              ? {
                  ...s,
                  modules: s.modules.map((m, j) =>
                    j === mIdx ? { ...m, topics: m.topics.filter((_, k) => k !== tIdx) } : m,
                  ),
                }
              : s,
          )
        : prev,
    );
  };

  const handleAddTopic = (sIdx: number, mIdx: number) => {
    setPreview((prev) =>
      prev
        ? prev.map((s, i) =>
            i === sIdx
              ? {
                  ...s,
                  modules: s.modules.map((m, j) =>
                    j === mIdx
                      ? {
                          ...m,
                          topics: [...m.topics, { id: `tmp-${Date.now()}`, title: 'New Topic', subtopics: [] }],
                        }
                      : m,
                  ),
                }
              : s,
          )
        : prev,
    );
  };

  const handleConfirm = () => {
    if (!preview || preview.length === 0) return;
    const summary = importSyllabusHierarchy(preview);
    playUiSound('achievement');
    setResultMsg(
      `Imported ${summary.subjects} subject(s), ${summary.modules} module(s), and ${summary.topics} topic(s).`,
    );
    setPreview(null);
  };

  return (
    <div className="space-y-gutter-lg max-w-4xl">
      <div>
        <h2 className="font-display text-headline-md text-on-surface">Bulk Syllabus Import</h2>
        <p className="font-body text-body-md text-on-surface-variant mt-0.5">
          Paste a syllabus to parse Subjects, Modules, Topics, and Subtopics. Nothing is saved until
          you review and confirm.
        </p>
      </div>

      {resultMsg ? (
        <Card variant="tonal" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-success">
            <CheckCircle2 className="h-5 w-5" />
            <span className="font-label text-label-lg">{resultMsg}</span>
          </div>
          <Button size="sm" onClick={() => navigate('/subjects')}>
            View subjects
          </Button>
        </Card>
      ) : null}

      <Card className="space-y-4">
        <label htmlFor="syllabus-raw" className="font-label text-label-lg text-on-surface">
          Paste syllabus text
        </label>
        <textarea
          id="syllabus-raw"
          rows={10}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-4 font-mono text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <div className="flex justify-end">
          <Button onClick={handleParse} leftIcon={<Upload className="h-4 w-4" />}>
            Parse &amp; preview hierarchy
          </Button>
        </div>
      </Card>

      {preview ? (
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-title-lg text-on-surface">Editable Preview</h3>
              <p className="font-body text-label-md text-on-surface-variant">
                Rename, remove, or add topics before confirming.
              </p>
            </div>
            <Badge variant="amber">Not saved yet</Badge>
          </div>

          <div className="space-y-4">
            {preview.map((sub, sIdx) => (
              <div key={sub.id} className="rounded-md border border-outline-variant bg-surface-container-low p-4 space-y-3">
                <input
                  value={sub.title}
                  onChange={(e) => handleRenameSubject(sIdx, e.target.value)}
                  className="w-full font-display text-title-md bg-surface-container-lowest border border-outline-variant rounded-sm px-3 py-1.5 text-on-surface"
                />
                {sub.modules.map((mod, mIdx) => (
                  <div key={mod.id} className="pl-4 border-l-2 border-primary/40 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        value={mod.title}
                        onChange={(e) => handleRenameModule(sIdx, mIdx, e.target.value)}
                        className="flex-1 font-label text-label-lg bg-surface-container-lowest border border-outline-variant rounded-sm px-2.5 py-1 text-on-surface"
                      />
                      <Button size="sm" variant="secondary" onClick={() => handleAddTopic(sIdx, mIdx)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                        Topic
                      </Button>
                    </div>
                    <ul className="space-y-1.5">
                      {mod.topics.map((topic, tIdx) => (
                        <li key={topic.id} className="flex items-center justify-between gap-2 text-body-md">
                          <span className="text-on-surface">
                            • {topic.title}
                            {topic.subtopics.length ? (
                              <span className="text-on-surface-variant text-label-md">
                                {' '}
                                ({topic.subtopics.join(', ')})
                              </span>
                            ) : null}
                          </span>
                          <Button size="icon" variant="ghost" onClick={() => handleDeleteTopic(sIdx, mIdx, tIdx)}>
                            <Trash2 className="h-3.5 w-3.5 text-error" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-outline-variant/60">
            <Button variant="secondary" onClick={() => setPreview(null)}>
              Discard preview
            </Button>
            <Button onClick={handleConfirm}>Confirm &amp; save syllabus</Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
