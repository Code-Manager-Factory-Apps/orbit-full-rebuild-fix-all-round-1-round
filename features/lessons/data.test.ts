import { describe, expect, it } from 'vitest';
import { briefCopy, briefs, lessons, links } from './data';

describe('lesson content and preset fidelity', () => {
  it('keeps all twelve distinct lesson identities, links, and preset focus mappings', () => {
    expect(lessons).toHaveLength(12);
    expect(new Set(lessons.map(({ id }) => id)).size).toBe(12);
    expect(new Set(lessons.map(({ preset }) => preset.focus)).size).toBe(12);
    for (const lesson of lessons) {
      expect(lesson.preset.focus).toBeTruthy();
      expect(lesson.preset.doc.lesson).toBe(lesson.id);
      expect(links[`lesson-${lesson.id}`]).toBe(lesson.url);
    }
  });

  it('preserves the exact Arabic question, format, and opening brief copy', () => {
    const leading = lessons.find(({ id }) => id === 'ar-digital-type');
    const kufi = lessons.find(({ id }) => id === 'ar-square-kufi');
    expect(leading?.question).toBe('كم تحتاج الحركات من مساحة فوق السطر وتحته؟');
    expect(kufi?.format).toBe('دراسة تحليلية');
    expect(briefCopy.ar[0]).toBe('تتبّعي مواضع دخول الخط إلى الميم وخروجه منها في «مِلْح» و«قَمَر» و«نَجْم».');
    expect(briefCopy.ar[0].startsWith('تتبّعي مواضع دخول الخط إلى الميم وخروجه منها')).toBe(true);
  });

  it('loads the leading exercise with two vocalised lines separated by one newline', () => {
    const preset = lessons.find(({ id }) => id === 'ar-digital-type')?.preset;
    expect(preset?.focus).toBe('leading');
    expect(preset?.doc.ar.text).toBe('نَسِيمُ الْبَحْرِ\nمَوْجَةٌ عَلَى الْمَاءِ');
    expect(preset?.doc.ar.text.split('\n')).toHaveLength(2);
    expect(preset?.doc.ar.text).not.toContain(' · ');
  });

  it('sets English specimens and brief to WAVE alone in Bodoni Moda', () => {
    const kern = lessons.find(({ id }) => id === 'en-kern')?.preset.doc;
    const brief = briefs.en;
    expect(kern?.en.text).toBe('WAVE');
    expect(kern?.en.font).toBe('Bodoni Moda');
    expect(brief.doc.en.text).toBe('WAVE');
    expect(brief.doc.en.font).toBe('Bodoni Moda');
    expect(brief.doc.fx).toBe('wave');
    expect(briefCopy.en[0]).toContain('“Doors 7–9 pm”');
    expect(briefCopy.en.join(' ')).not.toContain('WAVE · Doors 7–9 pm');
  });

  it('loads Noto Naskh Arabic for the Arabic arc brief', () => {
    expect(briefs.ar.doc.ar.font).toBe('Noto Naskh Arabic');
    expect(briefs.ar.doc.fx).toBe('arc');
    expect(briefs.ar.focus).toBe('radius');
  });

  it('uses the gate-sign lesson identity with separate bilingual labels and destination copy', () => {
    const brief = briefs.mix;
    expect(brief.doc.lesson).toBe('gate-sign');
    expect(brief.doc.en.text).toBe('Gate');
    expect(brief.doc.ar.text).toBe('بوابة');
    expect(brief.doc.inline).toBe('Gate · بوابة · B-12 →');
    expect(brief.doc.inline).toContain('B-12 →');
    expect(brief.focus).toBe('layout');
  });
});
