import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Doc, Run } from '../../shared/model';
import { shape, type Shape } from '../../shared/fonts';
import {
  cylinderVisible,
  ensureGateArrow,
  interpolateDoc,
  measureInkBounds,
  outlinePlacement,
  sampleBaselinePath,
  type Bounds,
} from './geometry';
import './proof.css';

type Props = { d: Doc; t?: number; guides?: string[]; highlight?: string; gate?: boolean };
type ShapedLine = { text: string; shape: Shape };
type Shaped = { en: ShapedLine[]; ar: ShapedLine[]; warnings: string[] };
const empty: Shaped = { en: [], ar: [], warnings: [] };
const GATE_TEXT = 'B-12 →';
const GATE_ARROW_CLUSTER = 5;
const GATE_SIZE = 30;

function shapeLines(run: Run, script: 'en' | 'ar', stacked: boolean): Promise<ShapedLine[]> {
  const lines = stacked ? run.text.trim().split(/\s+/) : run.text.split(/\r?\n/);
  return Promise.all(lines.map(async text => ({ text, shape: await shape({ ...run, text }, script) })));
}

function mergeBounds(boxes: Bounds[]): Bounds {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const b of boxes) {
    if (!b) continue;
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}

type SpecimenResult = {
  element: React.ReactElement;
  transform: string;
  baselinePaths: string[];
  curvePaths: string[];
  bounds: Bounds;
};

function buildSpecimen(
  script: 'en' | 'ar',
  lines: ShapedLine[],
  doc: Doc,
  vbCx: number,
  vbCy: number,
  vbW: number,
  vbH: number,
  isGate: boolean,
  highlight?: string,
): SpecimenResult {
  const run = doc[script], p = doc.p;
  const seal = doc.fx === 'seal', lower = seal && script === 'en';
  const mixed = doc.mode === 'mix' && !!doc.en.text && !!doc.ar.text && !seal;
  const stacked = doc.fx === 'vertical' && !p.view;
  const rotated = doc.fx === 'vertical' && !stacked;
  const side = mixed && (doc.layout === 'side' || rotated);
  const first = doc.layout === 'ar' || doc.layout === 'stack' ? 'ar' : 'en';
  const sign = script === first ? -1 : 1;
  const height = run.size * run.leading;
  const gap = height * (stacked ? p.lineGap : 1);
  const box = seal ? 200 : side ? 210 : rotated ? 300 : 416;
  const width = Math.max(...lines.map(line => line.shape.width), 1) * run.width / 100;
  const maxStackHeight = isGate ? 105 : mixed && !side ? 140 : 310;
  const fit = seal ? 1 : Math.min(1, box / width, maxStackHeight / (gap * (lines.length - 1) + height));
  const cx = seal ? 100 : vbCx + (side ? sign * 114 : 0);
  const cy = seal ? 100 : (isGate ? 142 : vbCy) + (mixed && !side ? sign * (height * .68 + gap * (lines.length - 1) / 2) * fit : 0);
  const alignment = (doc.align === 'center' ? 0 : doc.align === 'start' ? -1 : 1) * (script === 'ar' ? -1 : 1);
  const projected: Doc = seal
    ? {
      ...doc,
      p: {
        ...p,
        topRadius: lower ? (p.bottomRadius ?? p.radius) : (p.topRadius ?? p.radius),
        start: lower ? 90 : -90,
        bend: lower ? -1 : 1,
      },
    }
    : stacked ? { ...doc, fx: 'straight' } : doc;

  const baselinePaths: string[] = [];
  const curvePaths: string[] = [];
  const allInkPaths: string[] = [];

  const pathNodes = lines.map((line, i) => {
    const total = line.shape.width * run.width / 100;
    const align = alignment * Math.max(0, box / fit - total) / 2;
    const row = (i - (lines.length - 1) / 2) * gap;
    const centerX = vbCx + (rotated ? row : align);
    const centerY = vbCy + (rotated ? align : row) + (seal || rotated || doc.fx === 'arc' ? 0 : run.size * 0.32 + (run.leading - 1.25) * run.size / 2);
    const opts = { centerX, centerY, width: vbW, height: vbH };
    const place = outlinePlacement(line.shape, run, projected, script, opts);

    baselinePaths.push(sampleBaselinePath(total, run.baseline, projected.fx, projected, opts));
    curvePaths.push(sampleBaselinePath(total, 0, projected.fx, projected, opts));

    // Group shaped glyphs by source cluster so base letters and diacritic marks highlight as one unit.
    const clusters = new Map<number, typeof place.paths>();
    for (const g of place.paths) {
      if (doc.fx === 'cylinder' && !cylinderVisible(g.x + g.advance / 2, total, doc)) continue;
      const list = clusters.get(g.cluster);
      if (list) list.push(g);
      else clusters.set(g.cluster, [g]);
      allInkPaths.push(g.d);
    }

    return <g key={i}>{Array.from(clusters.entries()).map(([cluster, glyphs]) => {
      const highlighted = Boolean(highlight && line.text.slice(cluster).startsWith(highlight));
      return <g
        key={cluster}
        className={highlighted ? 'proof-cluster is-highlighted' : 'proof-cluster'}
        data-highlight-cluster={highlighted ? String(cluster) : undefined}
        fill={highlighted ? '#283dd5' : undefined}
      >
        {glyphs.map((g, j) => <path key={j} d={g.d} />)}
      </g>;
    })}</g>;
  });

  const localBounds = measureInkBounds(allInkPaths);
  const bounds: Bounds = localBounds
    ? {
      x: cx + (localBounds.x - vbCx) * fit,
      y: cy + (localBounds.y - vbCy) * fit,
      width: localBounds.width * fit,
      height: localBounds.height * fit,
    }
    : null;

  const transform = `translate(${cx} ${cy}) scale(${fit}) translate(${-vbCx} ${-vbCy})`;
  const a = p.depthAngle * Math.PI / 180;
  const shade = .5 + .32 * Math.cos(a - p.light * Math.PI / 180);
  const copy = doc.fx === 'overlap' && <g className="proof-ghost" fill="#283dd5" opacity={p.opacity} transform={`translate(${p.offsetX} ${p.offsetY})`}>{pathNodes}</g>;

  const element = <g className={`proof-run proof-${script}`} lang={script} direction={script === 'ar' ? 'rtl' : 'ltr'} aria-label={run.text} transform={transform}>
    <g className="proof-outline" fill={doc.ink} fillRule="evenodd">
      {doc.fx === 'extrusion' && <g fill="#283dd5" opacity={shade}>
        {Array.from({ length: Math.ceil(p.depth) }, (_, idx) => <g key={idx} transform={`translate(${(p.depth - idx) * Math.cos(a)} ${(p.depth - idx) * Math.sin(a)})`}>{pathNodes}</g>)}
      </g>}
      {!p.layer && copy}{pathNodes}{!!p.layer && copy}
    </g>
  </g>;

  return { element, transform, baselinePaths, curvePaths, bounds };
}

export function Proof({ d, t = 0, guides = [], highlight, gate }: Props) {
  const [shaped, setShaped] = useState<Shaped>(empty);
  const [pending, setPending] = useState(true);
  const [gateShape, setGateShape] = useState<Shape | null>(null);
  const version = useRef(0);
  const gateVersion = useRef(0);
  const clipId = useId();
  const stacked = d.fx === 'vertical' && !d.p.view;

  const resolved = useMemo(() => {
    if (d.fx !== 'motion') return d;
    const start = { ...d, p: { ...d.p, amplitude: d.p.startAmplitude ?? 0, phase: d.p.startPhase ?? 0 } };
    const easing = (['linear', 'ease', 'ease-in', 'ease-out'] as const)[d.p.easing ?? 1];
    return { ...d, p: interpolateDoc(start, d, t, easing).p };
  }, [d, t]);

  const isGate = gate ?? (resolved.lesson === 'gate-sign');
  const seal = resolved.fx === 'seal';
  const vbW = seal ? 200 : 480;
  const vbH = seal ? 200 : 360;
  const vbCx = seal ? 100 : 240;
  const vbCy = seal ? 100 : 180;

  useEffect(() => {
    const id = ++version.current;
    let alive = true;
    setPending(true);
    Promise.all([shapeLines(d.en, 'en', stacked), shapeLines(d.ar, 'ar', stacked)]).then(([en, ar]) => {
      if (!alive || id !== version.current) return;
      setShaped({ en, ar, warnings: [...en, ...ar].flatMap(line => line.shape.warnings) });
      setPending(false);
    }).catch(err => {
      if (!alive || id !== version.current) return;
      setShaped({ en: [], ar: [], warnings: [err instanceof Error ? err.message : String(err)] });
      setPending(false);
    });
    return () => { alive = false; };
  }, [d.en, d.ar, stacked]);

  useEffect(() => {
    if (!isGate) { setGateShape(null); return; }
    const id = ++gateVersion.current;
    let alive = true;
    shape({
      text: GATE_TEXT,
      font: d.en.font || 'IBM Plex Sans',
      size: GATE_SIZE,
      weight: 600,
      width: 100,
      leading: 1.2,
      baseline: 0,
      tracking: 0,
      pairs: {},
      axes: {},
      features: {},
    }, 'en').then(raw => {
      if (!alive || id !== gateVersion.current) return;
      setGateShape(ensureGateArrow(raw, GATE_ARROW_CLUSTER, GATE_SIZE));
    }).catch(() => {
      if (!alive || id !== gateVersion.current) return;
      setGateShape(ensureGateArrow({ glyphs: [], width: 0, tags: [], warnings: [] }, GATE_ARROW_CLUSTER, GATE_SIZE));
    });
    return () => { alive = false; };
  }, [isGate, d.en.font]);

  const enOn = resolved.mode !== 'ar' && !!resolved.en.text;
  const arOn = resolved.mode !== 'en' && !!resolved.ar.text;
  const ready = !pending && shaped.en.length > 0 && shaped.ar.length > 0 && (!isGate || gateShape !== null);

  const enSpec = useMemo(
    () => ready && enOn ? buildSpecimen('en', shaped.en, resolved, vbCx, vbCy, vbW, vbH, isGate, highlight) : null,
    [ready, enOn, shaped.en, resolved, vbCx, vbCy, vbW, vbH, isGate, highlight],
  );
  const arSpec = useMemo(
    () => ready && arOn ? buildSpecimen('ar', shaped.ar, resolved, vbCx, vbCy, vbW, vbH, isGate, highlight) : null,
    [ready, arOn, shaped.ar, resolved, vbCx, vbCy, vbW, vbH, isGate, highlight],
  );

  const gatePlaced = useMemo(() => {
    if (!isGate || !gateShape) return null;
    const gateRun: Run = { ...resolved.en, text: GATE_TEXT, size: GATE_SIZE, width: 100, baseline: 0, tracking: 0, pairs: {}, axes: {}, features: {} };
    const gateDoc: Doc = { ...resolved, fx: 'straight' };
    return outlinePlacement(gateShape, gateRun, gateDoc, 'en', { centerX: vbCx, centerY: 288, width: vbW, height: vbH });
  }, [isGate, gateShape, resolved, vbCx, vbW, vbH]);

  const gateBounds = useMemo(
    () => gatePlaced ? measureInkBounds(gatePlaced.paths.map(g => g.d)) : null,
    [gatePlaced],
  );

  const inkBounds = useMemo(
    () => mergeBounds([enSpec?.bounds ?? null, arSpec?.bounds ?? null, gateBounds]),
    [enSpec, arSpec, gateBounds],
  );

  const inlineText = isGate
    ? resolved.inline.replace(/(?:\s*·\s*)?B-12(?:\s*→)?/g, '').trim()
    : resolved.inline;

  const warnings = [...shaped.warnings];
  if (resolved.fx === 'cylinder' && [...shaped.en, ...shaped.ar].some(line => line.shape.glyphs.some(g => !cylinderVisible(g.x + g.advance / 2, line.shape.width, resolved)))) {
    warnings.push('Cylinder clips glyphs behind its silhouette.');
  }

  const accessibleParts = [enOn ? resolved.en.text : '', isGate ? GATE_TEXT : '', arOn ? resolved.ar.text : ''].filter(Boolean);
  const accessibleName = accessibleParts.join(' ') || (resolved.mode === 'ar' ? 'نموذج طباعي' : 'Typography proof');
  const loadingLabel = resolved.mode === 'ar' ? 'جارٍ تشكيل النص…' : 'Shaping…';

  return <section className="proof" aria-label={resolved.mode === 'ar' ? 'نموذج طباعي' : 'Typography proof'} data-fx={resolved.fx}>
    <svg className="proof-svg" data-ready={ready ? 'true' : 'false'} viewBox={`0 0 ${vbW} ${vbH}`} role="img" aria-label={accessibleName}>
      <rect className="proof-paper" width={vbW} height={vbH} rx="8" fill={resolved.paper} />

      {guides.includes('grid') && <g className="proof-grid" data-guide="grid" data-guide-fixed="true" data-export-ignore="true">
        <title>Fixed construction grid</title>
        {Array.from({ length: Math.floor(vbW / 25) + 1 }, (_, i) => <path key={`v${i}`} d={`M${i * (vbW / 19)} 0V${vbH}`} />)}
        {Array.from({ length: Math.floor(vbH / 25) + 1 }, (_, i) => <path key={`h${i}`} d={`M0 ${i * (vbH / 14)}H${vbW}`} />)}
        <text className="proof-guide-label" x={vbW - 6} y="12" textAnchor="end">Fixed grid</text>
      </g>}

      {guides.includes('circle') && <g className="proof-guide-fixed" data-guide="circle" data-guide-fixed="true" data-export-ignore="true">
        <title>Fixed construction circle</title>
        <circle className="proof-ring" fill="none" stroke={resolved.ink} cx={vbCx} cy={vbCy} r={seal ? 80 : 110} />
        <text className="proof-guide-label" x={vbCx} y={vbCy - (seal ? 83 : 114)} textAnchor="middle">Fixed circle</text>
      </g>}

      {guides.includes('joins') && <g className="proof-guide-fixed" data-guide="joins" data-guide-fixed="true" data-export-ignore="true">
        <title>Fixed join reference</title>
        <path className="proof-guide proof-joins" d={`M${vbCx - 90} ${vbCy}H${vbCx + 90}`} />
        <text className="proof-guide-label" x={vbCx + 94} y={vbCy + 3}>Fixed</text>
      </g>}

      {resolved.fx === 'cylinder' && <defs><clipPath id={clipId}><rect x={vbCx - Math.max(30, Math.abs(resolved.p.cylinderRadius || 110))} y="40" width={2 * Math.max(30, Math.abs(resolved.p.cylinderRadius || 110))} height="280" /></clipPath></defs>}

      <g className="proof-art" clipPath={resolved.fx === 'cylinder' ? `url(#${clipId})` : undefined}>
        {enSpec?.element}
        {arSpec?.element}
        {isGate && gatePlaced && <g className="proof-gate" lang="en" direction="ltr" aria-label={GATE_TEXT} fill={resolved.ink} fillRule="evenodd">
          {gatePlaced.paths.map((g, j) => <path key={j} d={g.d} />)}
        </g>}
        {resolved.grid.length > 0 && <g aria-label="Square Kufi" fill={resolved.ink} transform={`translate(12 12) scale(${resolved.p.gridSnap / 2})`}>
          {resolved.grid.map(cell => {
            const [x, y] = cell.split(',').map(Number);
            return <rect key={cell} x={x} y={y} width="1" height="1" />;
          })}
        </g>}
        {inlineText && <text className="proof-inline" x={vbCx} y={isGate ? 336 : 328} textAnchor="middle"><tspan>{inlineText.replace(/B-12/g, '\u2066B-12\u2069')}</tspan></text>}
        {seal && <circle className="proof-ring" fill="none" stroke={resolved.ink} cx="100" cy="100" r="99.7" />}
        {seal && <circle className="proof-lock-dot" cx="100" cy="100" r="2.5" />}
      </g>

      {guides.includes('baseline') && <g className="proof-guides-derived" data-guide="baseline" data-guide-derived="true" data-export-ignore="true">
        {enSpec && <g transform={enSpec.transform}>{enSpec.baselinePaths.map((p, i) => p && <path key={`eb${i}`} className="proof-guide" d={p} />)}</g>}
        {arSpec && <g transform={arSpec.transform}>{arSpec.baselinePaths.map((p, i) => p && <path key={`ab${i}`} className="proof-guide" d={p} />)}</g>}
      </g>}

      {guides.includes('path') && <g className="proof-guides-derived" data-guide="path" data-guide-derived="true" data-export-ignore="true">
        {enSpec && <g transform={enSpec.transform}>{enSpec.curvePaths.map((p, i) => p && <path key={`ep${i}`} className="proof-guide" d={p} />)}</g>}
        {arSpec && <g transform={arSpec.transform}>{arSpec.curvePaths.map((p, i) => p && <path key={`ap${i}`} className="proof-guide" d={p} />)}</g>}
      </g>}

      {guides.includes('bounds') && inkBounds && <rect
        className="proof-bounds"
        data-guide="bounds"
        data-guide-derived="true"
        data-export-ignore="true"
        x={inkBounds.x}
        y={inkBounds.y}
        width={inkBounds.width}
        height={inkBounds.height}
      />}

      {resolved.fx === 'extrusion' && <path fill="none" stroke="#e4fc67" className="proof-light" data-export-ignore="true" d="M60 45h22" transform={`rotate(${resolved.p.light} 60 45)`} />}
      {resolved.fx === 'cylinder' && <path fill="none" stroke="#283dd5" className="proof-silhouette" data-export-ignore="true" d="M240 65A115 115 0 0 1 240 295" />}
      {!ready && <text className="proof-status" x={vbCx} y={vbCy} textAnchor="middle" data-export-ignore="true">{loadingLabel}</text>}
      {warnings.length > 0 && <g className="proof-warnings" data-export-ignore="true"><title>{warnings.join(' ')}</title><text x="16" y={vbH - 16}>{warnings.length} coverage / clipping warning{warnings.length === 1 ? '' : 's'}</text></g>}
    </svg>
    {warnings.length > 0 && <ul className="proof-warning-list" aria-live="polite">{warnings.map((w, i) => <li key={`${i}-${w}`}>{w}</li>)}</ul>}
  </section>;
}
