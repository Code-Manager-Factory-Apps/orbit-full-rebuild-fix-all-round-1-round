import { describe, expect, it } from 'vitest';
import { containRect, exportSvgClone, read, svgViewport } from './archive';

describe('proportional dual proof export', () => {
  it('reads live square and 4:3 viewBox ratios and fits them without distortion', () => {
    const square = svgViewport({ getAttribute: () => '0 0 200 200' });
    const landscape = svgViewport({ getAttribute: () => '0,0,480,360' });
    expect(square.ratio).toBe(1);
    expect(landscape.ratio).toBeCloseTo(4 / 3);
    expect(containRect(square, 0, 0, 480, 720)).toEqual({ x: 0, y: 120, width: 480, height: 480 });
    expect(containRect(landscape, 480, 0, 480, 720)).toEqual({ x: 480, y: 180, width: 480, height: 360 });
    expect(() => svgViewport({ getAttribute: () => '0 0 0 360' })).toThrow(/invalid viewBox/);
  });

  it('removes stage guides and status text, retains art and ring, and can clear the upper paper', () => {
    const source = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    source.setAttribute('viewBox', '0 0 200 200');
    source.innerHTML = '<rect class="proof-paper"/><g class="proof-art"><circle class="proof-ring"/><circle class="proof-dot"/></g><g data-export-ignore="true"><text>guide</text></g><text class="proof-status" data-export-ignore="true">Loading</text>';
    const split = exportSvgClone(source);
    expect(split.querySelector('.proof-paper')).not.toBeNull();
    expect(split.querySelector('.proof-ring')).not.toBeNull();
    expect(split.querySelector('.proof-dot')).not.toBeNull();
    expect(split.textContent).not.toContain('guide');
    expect(split.textContent).not.toContain('Loading');
    const overlayB = exportSvgClone(source, true);
    expect(overlayB.querySelector('.proof-paper')).toBeNull();
    expect(overlayB.querySelector('.proof-ring')).not.toBeNull();
  });

  it('imports legacy bare pairs and keeps Arabic, failure, lesson metadata, and critique', async () => {
    const run = (text: string) => ({ text, font: 'IBM Plex Sans Arabic', size: 62, weight: 500, width: 100, leading: 1.25, baseline: 0, tracking: 0, pairs: {}, axes: {}, features: {} });
    const doc = (text: string, lesson: string) => ({ mode: 'ar', en: run(''), ar: run(text), fx: 'seal', p: { radius: 55, amplitude: 24 }, ink: '#101331', paper: '#FAF9F4', align: 'center', layout: 'ar', inline: '', grid: [], lesson });
    const legacy = { a: doc('مَوْجَة', 'level-2'), b: doc('مَوْجَة', 'level-3'), failure: doc('مَوْجَة', 'failed-level'), critique: 'Amplitude made the marks crowd.' };
    const imported = await read(new File([JSON.stringify(legacy)], 'old.json', { type: 'application/json' }));
    expect(imported.a.ar.text).toBe('مَوْجَة');
    expect(imported.b.lesson).toBe('level-3');
    expect(imported.failure?.p.amplitude).toBe(24);
    expect(imported.failure?.lesson).toBe('failed-level');
    expect(imported.critique).toBe(legacy.critique);
  });
});
