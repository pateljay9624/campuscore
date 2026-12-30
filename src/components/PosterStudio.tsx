import React, { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, Layers, Loader2, Sparkles, Type } from 'lucide-react';
import type { CampusEvent } from '../types/campus';
import { STARTER_LAYERED_POSTER_SVG } from '../data/seedData';

interface SvgLayerItem {
  id: string;
  label: string;
  visible: boolean;
  texts: Array<{ index: number; value: string }>;
  primaryColor: string;
}

function parseSvgLayers(svgMarkup: string): { layers: SvgLayerItem[]; doc: Document | null } {
  if (typeof DOMParser === 'undefined') return { layers: [], doc: null };
  const clean = DOMPurify.sanitize(svgMarkup, { USE_PROFILES: { svg: true } });
  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return { layers: [], doc: null };

  const groups = Array.from(svgEl.querySelectorAll(':scope > g'));
  const layers: SvgLayerItem[] = groups.map((g, idx) => {
    const id = g.getAttribute('id') || `layer-${idx + 1}`;
    const label = g.getAttribute('data-layer-name') || id.replace(/^layer-/, '').replace(/[-_]/g, ' ');
    const visible = g.getAttribute('display') !== 'none' && g.getAttribute('visibility') !== 'hidden';
    const textEls = Array.from(g.querySelectorAll('text'));
    const texts = textEls.map((t, tIdx) => ({ index: tIdx, value: t.textContent ?? '' }));
    const coloredEl = g.querySelector('[fill]:not([fill="none"])');
    const primaryColor = coloredEl?.getAttribute('fill') || '#4f46e5';
    return {
      id,
      label: label.charAt(0).toUpperCase() + label.slice(1),
      visible,
      texts,
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(primaryColor) ? primaryColor : '#4f46e5',
    };
  });

  return { layers, doc };
}

function serializeSvg(doc: Document | null): string {
  if (!doc) return '';
  const serializer = new XMLSerializer();
  return serializer.serializeToString(doc.documentElement);
}

interface PosterStudioProps {
  events: CampusEvent[];
  onAttachPosterToEvent: (eventId: string, svg: string) => void;
}

export const PosterStudio: React.FC<PosterStudioProps> = ({ events, onAttachPosterToEvent }) => {
  const [svgSource, setSvgSource] = useState<string>(STARTER_LAYERED_POSTER_SVG);
  const [prompt, setPrompt] = useState(
    'Minimalist university tech & robotics symposium poster with geometric indigo circles, teal circuit accents, bold title, and date ribbon.'
  );
  const [aspectRatio, setAspectRatio] = useState<'3:4' | '1:1' | '16:9'>('3:4');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? '');

  const sanitizedSvg = useMemo(
    () => DOMPurify.sanitize(svgSource, { USE_PROFILES: { svg: true } }),
    [svgSource]
  );

  const layers = useMemo(() => parseSvgLayers(svgSource).layers, [svgSource]);

  const mutateLayer = (layerId: string, mutator: (group: Element, svgEl: Element) => void) => {
    const parsed = parseSvgLayers(svgSource);
    const svgEl = parsed.doc?.querySelector('svg');
    if (!parsed.doc || !svgEl) return;
    const groups = Array.from(svgEl.querySelectorAll(':scope > g'));
    const target = groups.find((g, idx) => (g.getAttribute('id') || `layer-${idx + 1}`) === layerId);
    if (!target) return;
    mutator(target, svgEl);
    setSvgSource(serializeSvg(parsed.doc));
  };

  const handleToggleLayer = (layerId: string) => {
    mutateLayer(layerId, (group) => {
      const hidden = group.getAttribute('display') === 'none';
      if (hidden) group.removeAttribute('display');
      else group.setAttribute('display', 'none');
    });
  };

  const handleMoveLayer = (layerId: string, direction: 'up' | 'down') => {
    mutateLayer(layerId, (group, svgEl) => {
      if (direction === 'up' && group.nextElementSibling) {
        svgEl.insertBefore(group.nextElementSibling, group);
      } else if (direction === 'down' && group.previousElementSibling) {
        svgEl.insertBefore(group, group.previousElementSibling);
      }
    });
  };

  const handleTextEdit = (layerId: string, textIndex: number, value: string) => {
    mutateLayer(layerId, (group) => {
      const nodes = Array.from(group.querySelectorAll('text'));
      if (nodes[textIndex]) {
        nodes[textIndex].textContent = value;
      }
    });
  };

  const handleColorEdit = (layerId: string, hex: string) => {
    mutateLayer(layerId, (group) => {
      const firstColored = group.querySelector('[fill]:not([fill="none"])');
      if (firstColored) firstColored.setAttribute('fill', hex);
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setIsGenerating(true);

    try {
      const resp = await fetch('/api/poster/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio }),
      });
      const data = (await resp.json()) as { svg?: string; error?: string };
      if (!resp.ok || !data.svg) {
        setErrorMsg(data.error || 'Could not generate layered SVG poster.');
        return;
      }
      setSvgSource(data.svg);
      setStatusMsg('New layered SVG generated and loaded into the inspector.');
    } catch {
      setErrorMsg('Network error reaching the poster generation endpoint.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportSvg = () => {
    const blob = new Blob([sanitizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campus-event-poster.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAttach = () => {
    if (!selectedEventId) return;
    onAttachPosterToEvent(selectedEventId, sanitizedSvg);
    const targetName = events.find((e) => e.id === selectedEventId)?.title ?? 'event';
    setStatusMsg(`Poster attached to "${targetName}".`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Editable Layered Poster Studio</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate layered SVG posters, toggle or reorder groups, edit text live, restyle colors, and export clean vector files.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSvgSource(STARTER_LAYERED_POSTER_SVG)}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Reset Starter Poster
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export .SVG
          </button>
        </div>
      </div>

      {/* Prompt Generator Bar */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_140px_auto] gap-3 items-end">
          <div>
            <label htmlFor="poster-prompt" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Layered graphic brief (powered by Nano Banana 3)
            </label>
            <input
              id="poster-prompt"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your event poster artwork and headline..."
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="poster-ratio" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Aspect ratio
            </label>
            <select
              id="poster-ratio"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as '3:4' | '1:1' | '16:9')}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="3:4">3:4 Poster</option>
              <option value="1:1">1:1 Square</option>
              <option value="16:9">16:9 Banner</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={isGenerating}
            className="h-10 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800 disabled:opacity-60 whitespace-nowrap"
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{isGenerating ? 'Generating…' : 'Generate Layers'}</span>
          </button>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </p>
        )}
        {statusMsg && (
          <p role="status" className="text-xs text-teal-700 dark:text-teal-300">
            {statusMsg}
          </p>
        )}
      </form>

      {/* Main Preview + Layer Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60 p-6 flex items-center justify-center min-h-[460px]">
          <div
            data-testid="svg-poster-canvas"
            className="w-full max-w-[440px] rounded-xl overflow-hidden shadow-md bg-white dark:bg-slate-950 [&_svg]:w-full [&_svg]:h-auto [&_svg]:block"
            dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Layers className="h-4 w-4 text-indigo-700 dark:text-indigo-300" />
              <span>Layers ({layers.length})</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">DOMPurify sanitized</span>
          </div>

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {layers.map((layer, idx) => (
              <div
                key={layer.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleLayer(layer.id)}
                      aria-label={layer.visible ? `Hide layer ${layer.label}` : `Show layer ${layer.label}`}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      {layer.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                    </button>
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {layer.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <label htmlFor={`color-${layer.id}`} className="sr-only">
                      Color for {layer.label}
                    </label>
                    <input
                      id={`color-${layer.id}`}
                      type="color"
                      value={layer.primaryColor}
                      onChange={(e) => handleColorEdit(layer.id, e.target.value)}
                      className="h-7 w-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                      title="Restyle primary fill"
                    />
                    <button
                      type="button"
                      onClick={() => handleMoveLayer(layer.id, 'down')}
                      disabled={idx === 0}
                      aria-label={`Move ${layer.label} backward`}
                      className="h-7 w-7 inline-flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveLayer(layer.id, 'up')}
                      disabled={idx === layers.length - 1}
                      aria-label={`Move ${layer.label} forward`}
                      className="h-7 w-7 inline-flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {layer.texts.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                    {layer.texts.map((t) => (
                      <div key={t.index} className="flex items-center gap-2">
                        <Type className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <label htmlFor={`text-${layer.id}-${t.index}`} className="sr-only">
                          Text {t.index + 1} in {layer.label}
                        </label>
                        <input
                          id={`text-${layer.id}-${t.index}`}
                          type="text"
                          value={t.value}
                          onChange={(e) => handleTextEdit(layer.id, t.index, e.target.value)}
                          className="flex-1 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <label htmlFor="attach-event-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Attach poster to event
            </label>
            <div className="flex gap-2">
              <select
                id="attach-event-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-slate-900 dark:text-slate-100"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAttach}
                className="h-9 px-3 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 whitespace-nowrap"
              >
                Attach
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
