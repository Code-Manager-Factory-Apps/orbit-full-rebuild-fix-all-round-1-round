import { describe, expect, it } from 'vitest';
import { seed } from '../../shared/model';
import {
  cylinderVisible,
  ensureGateArrow,
  flattenPath,
  interpolateDoc,
  measureInkBounds,
  outlinePlacement,
  sampleBaselinePath,
  transformOutline,
} from './geometry';
import type { Shape } from '../../shared/fonts';

describe('continuous outline geometry', () => {
  it('adaptively flattens curves and keeps separate closed contours for holes', () => {
    const contours = flattenPath('M0 0C0 100 100 100 100 0Z M25 25Q50 60 75 25Z', 1);
    expect(contours).toHaveLength(2);
    expect(contours[0].length).toBeGreaterThan(5);
    expect(contours[0][0]).toEqual(contours[0].at(-1));
    expect(contours[1][0]).toEqual(contours[1].at(-1));
  });

  it('protects seal placement at 55 and 75 inside 200x200 with upright WAVE below مَوْجَة', () => {
    const sealOpts = { centerX: 100, centerY: 100, width: 200, height: 200 };
    for (const r of [55, 75]) {
      const d = seed('mix').a;
      d.fx = 'seal';
      d.p.radius = r;
      d.p.topRadius = r;
      d.p.bottomRadius = r;

      const upperDoc = { ...d, p: { ...d.p, start: -90, bend: 1 } };
      const lowerDoc = { ...d, p: { ...d.p, start: 90, bend: -1 } };

      const upperBase = flattenPath(transformOutline('M0 0L0 -10L5 -10Z', { x: 50, y: 0 }, 'seal', upperDoc, 100, sealOpts))[0];
      const lowerLeft = flattenPath(transformOutline('M0 0L0 -10L5 -10Z', { x: 20, y: 0 }, 'seal', lowerDoc, 100, sealOpts))[0];
      const lowerRight = flattenPath(transformOutline('M0 0L0 -10L5 -10Z', { x: 80, y: 0 }, 'seal', lowerDoc, 100, sealOpts))[0];

      // Upper arc sits above center (100, 100) at radius r; lower arc sits below center at radius r.
      expect(upperBase[0].y).toBeCloseTo(100 - r, 1);
      expect(lowerLeft[0].y).toBeGreaterThan(100);
      expect(Math.hypot(lowerLeft[0].x - 100, lowerLeft[0].y - 100)).toBeCloseTo(r, 1);

      // Both arcs keep ascenders upright (smaller y than baseline) and lower WAVE reads left-to-right.
      expect(upperBase[1].y).toBeLessThan(upperBase[0].y);
      expect(lowerLeft[1].y).toBeLessThan(lowerLeft[0].y);
      expect(lowerRight[0].x).toBeGreaterThan(lowerLeft[0].x);
    }
  });

  it('keeps glyph advances and shape width fixed while changing a projection', () => {
    const d = seed('en').a; d.fx = 'arc';
    const shape: Shape = { width: 90, tags: [], warnings: [], glyphs: [
      { id: 1, cluster: 0, path: 'M0 0L10 0L10 10Z', x: 0, y: 0, dx: 0, dy: 0, advance: 20 },
      { id: 2, cluster: 1, path: 'M0 0L10 0L10 10Z', x: 20, y: 0, dx: 0, dy: 0, advance: 30 },
    ] };
    const placed = outlinePlacement(shape, d.en, d, 'en');
    expect(placed.width).toBe(90);
    expect(placed.paths.map(g => g.advance)).toEqual([20, 30]);
  });

  it('derives baseline, curve path and ink bounds from actual per-line transforms', () => {
    const d = seed('en').a;
    d.fx = 'straight';
    const base0 = sampleBaselinePath(120, 0, 'straight', d);
    const baseShifted = sampleBaselinePath(120, 24, 'straight', d);
    expect(baseShifted).not.toBe(base0);

    d.fx = 'wave';
    d.p.amplitude = 28;
    const wavePath = sampleBaselinePath(160, 0, 'wave', d);
    expect(wavePath.split('L').length).toBeGreaterThan(8);

    const bounds = measureInkBounds(['M10 20L50 20L50 60L10 60Z', 'M60 15L90 45L60 45Z']);
    expect(bounds).toEqual({ x: 10, y: 15, width: 80, height: 45 });
    expect(measureInkBounds([])).toBeNull();
  });

  it('supplies a geometric right-pointing arrow outline if the font lacks U+2192', () => {
    const missingArrow: Shape = {
      width: 100,
      tags: [],
      warnings: ['Missing glyph for →'],
      glyphs: [
        { id: 10, cluster: 0, path: 'M0 0L10 0L10 -20Z', x: 0, y: 0, dx: 0, dy: 0, advance: 20 },
        { id: 0, cluster: 5, path: '', x: 80, y: 0, dx: 0, dy: 0, advance: 0 },
      ],
    };
    const fixed = ensureGateArrow(missingArrow, 5, 30);
    const arrowGlyph = fixed.glyphs.find(g => g.cluster === 5)!;
    expect(arrowGlyph.path).toContain('M');
    expect(arrowGlyph.path).toContain('Z');
    const pts = flattenPath(arrowGlyph.path)[0];
    const xs = pts.map(p => p.x);
    expect(Math.max(...xs)).toBeGreaterThan(Math.min(...xs));
  });

  it('applies motion, diagonal, vertical, perspective and ribbon parameters', () => {
    const d = seed('en').b;
    const project = (fx: typeof d.fx, patch = {}) => transformOutline('M0 0L10 0L10 -10Z',
      { x: 13, y: 0 }, fx, { ...d, p: { ...d.p, ...patch } }, 100);
    expect(project('vertical')).not.toBe(project('straight'));
    for (const fx of ['diagonal', 'perspective'] as const) {
      expect(project(fx, { angle: 30 })).not.toBe(project(fx));
    }
    for (const key of ['phase', 'amplitude', 'handle1', 'handle2']) {
      expect(project('ribbon', { [key]: 45 })).not.toBe(project('ribbon'));
    }
    expect(project('motion', { amplitude: 0 })).not.toBe(project('motion'));
  });

  it('clips cylinder glyphs on the back and guards perspective scale', () => {
    const d = seed('en').a; d.p.cylinderRadius = 70; d.p.cylinderRotation = 0;
    expect(cylinderVisible(0, 400, d)).toBe(false);
    expect(cylinderVisible(200, 400, d)).toBe(true);
    d.fx = 'perspective'; d.p.perspective = 900;
    const mapped = transformOutline('M0 0L10 0L10 10Z', { x: 500, y: 0 }, d.fx, d, 100);
    expect(mapped).not.toMatch(/NaN|Infinity/);
  });

  it('interpolates exact motion endpoints and leaves source strings intact', () => {
    const a = seed('en').a, b = structuredClone(a); a.p.radius = 55; b.p.radius = 75; b.en.size = 92;
    expect(interpolateDoc(a, b, 0).p.radius).toBe(55);
    const end = interpolateDoc(a, b, 1);
    expect(end.p.radius).toBe(75); expect(end.en.size).toBe(92); expect(end.en.text).toBe(a.en.text);
  });
});
