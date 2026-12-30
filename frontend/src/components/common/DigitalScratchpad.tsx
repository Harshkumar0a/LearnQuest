import { Eraser, Maximize2, Minimize2, PenTool, Redo2, RotateCcw, Save, Trash2, Undo2, X } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';

const DRAFT_KEY = 'learnquest_scratchpad_draft_v1';

export function DigitalScratchpad({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [thickness, setThickness] = useState<number>(3);
  const [fullscreen, setFullscreen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const snapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return '';
    return canvas.toDataURL('image/png');
  };

  const restoreDataUrl = (dataUrl: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !dataUrl) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = dataUrl;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const saved = window.localStorage.getItem(DRAFT_KEY);
    if (saved) restoreDataUrl(saved);
  }, []);

  const getCoords = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const snap = snapshot();
    setHistory((prev) => [...prev.slice(-20), snap]);
    setRedoStack([]);

    const { x, y } = getCoords(event);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = tool === 'eraser' ? thickness * 4 : thickness;
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : '#005C55';
    setDrawing(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(event);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    setDrawing(false);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const current = snapshot();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, current]);
    restoreDataUrl(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const current = snapshot();
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, current]);
    restoreDataUrl(next);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setHistory((h) => [...h.slice(-20), snapshot()]);
    setRedoStack([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleSaveDraft = () => {
    const data = snapshot();
    if (!data) return;
    window.localStorage.setItem(DRAFT_KEY, data);
    setSavedToast('Draft saved');
    setTimeout(() => setSavedToast(null), 1800);
  };

  const handleRestoreDraft = () => {
    const saved = window.localStorage.getItem(DRAFT_KEY);
    if (saved) restoreDataUrl(saved);
  };

  return (
    <div
      className={cn(
        'bg-surface-container-lowest border border-outline-variant rounded-lg shadow-lg flex flex-col overflow-hidden',
        fullscreen ? 'fixed inset-2 sm:inset-4 z-50' : 'w-full',
      )}
    >
      <div className="px-3 py-2.5 bg-surface-container-low border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant={tool === 'pen' ? 'primary' : 'secondary'}
            onClick={() => setTool('pen')}
            leftIcon={<PenTool className="h-3.5 w-3.5" />}
          >
            Pen
          </Button>
          <Button
            size="sm"
            variant={tool === 'eraser' ? 'primary' : 'secondary'}
            onClick={() => setTool('eraser')}
            leftIcon={<Eraser className="h-3.5 w-3.5" />}
          >
            Eraser
          </Button>
          <div className="flex items-center gap-1 pl-1">
            {[2, 4, 7].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setThickness(size)}
                title={`${size}px`}
                className={cn(
                  'h-8 w-8 rounded-sm border flex items-center justify-center',
                  thickness === size
                    ? 'border-primary bg-surface-variant'
                    : 'border-outline-variant bg-surface-container-lowest',
                )}
              >
                <span
                  className="rounded-full bg-on-surface"
                  style={{ width: size + 3, height: size + 3 }}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          <Button size="icon" variant="ghost" onClick={handleUndo} disabled={history.length === 0} title="Undo">
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={handleRedo} disabled={redoStack.length === 0} title="Redo">
            <Redo2 className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={handleSaveDraft} title="Save draft">
            <Save className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={handleRestoreDraft} title="Restore draft">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={handleClear} title="Clear canvas">
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setFullscreen((prev) => !prev)}
            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="ghost" onClick={onClose} title="Close scratchpad">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="relative flex-1 bg-white">
        {savedToast ? (
          <span className="absolute top-2 right-2 z-10 rounded-full bg-primary text-on-primary px-3 py-1 font-label text-label-md">
            {savedToast}
          </span>
        ) : null}
        <canvas
          ref={canvasRef}
          width={960}
          height={fullscreen ? 640 : 320}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className={cn(
            'w-full block cursor-crosshair bg-white',
            fullscreen ? 'h-[calc(100vh-92px)] object-contain' : 'h-[260px] sm:h-[300px]',
          )}
        />
      </div>
    </div>
  );
}
