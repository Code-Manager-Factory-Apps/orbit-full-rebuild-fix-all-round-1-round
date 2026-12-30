import React, { useMemo, useState } from 'react';
import type { Mode, Preset } from '../../shared/model';
import { briefCopy, briefs, lessons, links } from './data';
import { Proof } from '../proof/Proof';
import './lessons.css';

type Props = { mode: Mode; open: (x: Preset) => void };

const arabicWords = ['م', 'مِلْح', 'قَمَر', 'نَجْم'];

export function Lessons({ mode, open }: Props) {
  const [cover, setCover] = useState<'both' | 'en' | 'ar'>('both');
  const [arabicFirst, setArabicFirst] = useState(false);
  const shownLessons = lessons.filter(item => item.mode === mode);
  const sign = useMemo(() => {
    const base = briefs.mix.doc;
    return {
      ...base,
      en: { ...base.en, text: cover === 'en' ? '' : 'Gate' },
      ar: { ...base.ar, text: cover === 'ar' ? '' : 'بوابة' },
      // The gate proof draws B-12 → in its own LTR layer, regardless of label order.
      layout: arabicFirst ? 'ar' as const : 'side' as const,
      inline: 'Gate · بوابة · B-12 →',
      lesson: 'gate-sign',
    };
  }, [cover, arabicFirst]);

  const openBrief = (which: Mode) => open(briefs[which]);

  return <main className={`lessons-page lessons-${mode}`}>
    <header className="lessons-heading">
      <p className="lessons-kicker">{mode === 'ar' ? 'ملاحظات الدرس' : mode === 'mix' ? 'ملاحظات الدرس' : 'FIELD NOTES'}</p>
      <h1>{mode === 'ar' ? 'مختبر الحروف' : mode === 'mix' ? 'One sign, two readings' : 'Type in motion'}</h1>
      {mode === 'ar' && <p className="lesson-count" lang="ar">الدرس الثاني من ثلاثة</p>}
      <p>{mode === 'ar' ? 'نماذج قصيرة وأسئلة للملاحظة والتجربة.' : 'Study a typographic question, then open its editable proof.'}</p>
    </header>

    {mode === 'en' && <section className="lesson-specimens" aria-labelledby="wave-specimens-title">
      <div className="lesson-section-heading"><div><p className="lessons-kicker">SPECIMENS</p><h2 id="wave-specimens-title">WAVE</h2></div><p>Move the crest across V. Compare WA, AV and VE.</p></div>
      <div className="wave-specimen-grid">
        {(['straight', 'wave'] as const).map(fx => {
          const d = { ...briefs.en.doc, fx, lesson: 'brief-en-poster' };
          return <div className={`wave-specimen specimen-${fx}`} key={fx}><Proof d={d} /><span>{fx === 'wave' ? 'Crest' : 'Straight'}</span></div>;
        })}
      </div>
      <button className="lesson-open" data-opener="brief-en-top" onClick={() => openBrief('en')}>Open poster brief</button>
    </section>}

    {mode === 'ar' && <section className="lesson-specimens arabic-specimens" aria-labelledby="arabic-specimens-title">
      <div className="lesson-section-heading"><div><p className="lessons-kicker">نماذج الحروف</p><h2 id="arabic-specimens-title">مواضع الميم</h2></div><p>تتبّعي موضع الميم مع بقاء الكلمة وحركاتها.</p></div>
      <div className="arabic-word-cards">{arabicWords.map(word => {
        const d = { ...briefs.ar.doc, mode: 'ar' as const, fx: 'straight' as const, ar: { ...briefs.ar.doc.ar, text: word, size: 78 }, en: { ...briefs.ar.doc.en, text: '' }, lesson: 'brief-ar-meem' };
        return <div className="arabic-word-card" key={word}><Proof d={d} highlight="م" /></div>;
      })}</div>
      <button className="lesson-open" data-opener="brief-ar-top" onClick={() => openBrief('ar')}>افتحي موجز القوس</button>
    </section>}

    {mode === 'mix' && <section className="mix-sign-study" aria-labelledby="mix-sign-title">
      <div className="lesson-section-heading"><div><p className="lessons-kicker">BILINGUAL SIGN</p><h2 id="mix-sign-title">One sign, two readings</h2></div><p>Cover one script. The destination code and arrow keep their direction.</p></div>
      <div className="mix-sign-proof"><Proof d={sign} gate /></div>
      <div className="sign-controls" aria-label="Sign display controls">
        <div className="sign-cover-controls" role="group" aria-label="Cover one script">
          <button type="button" aria-pressed={cover === 'en'} onClick={() => setCover(cover === 'en' ? 'both' : 'en')}>Cover English</button>
          <button type="button" aria-pressed={cover === 'ar'} onClick={() => setCover(cover === 'ar' ? 'both' : 'ar')}>Cover Arabic</button>
          <button type="button" aria-pressed={cover === 'both'} onClick={() => setCover('both')}>Show both</button>
        </div>
        <button type="button" onClick={() => setArabicFirst(value => !value)}>Swap language order</button>
      </div>
      <div className="lesson-narrow-tests" aria-label="Copy and wrapping examples">
        <div dir="ltr">Where is gate (<bdi dir="ltr">B-12</bdi>)?</div>
        <div dir="rtl">«أين البوابة (<bdi dir="ltr">B-12</bdi>)؟»</div>
      </div>
      <button className="lesson-open" data-opener="brief-mix-top" onClick={() => openBrief('mix')}>Open bilingual sign brief</button>
    </section>}

    <section className="lesson-resource-section" aria-labelledby="resources-title">
      <div className="lesson-section-heading"><div><p className="lessons-kicker">{mode === 'ar' ? 'مصادر الدرس' : 'RESOURCES'}</p><h2 id="resources-title">{mode === 'ar' ? 'أربعة مراجع' : 'Read and try'}</h2></div></div>
      <div className="lesson-resource-list">{shownLessons.map(lesson => <article className="lesson-resource-row" key={lesson.id}>
        <div className="lesson-resource-copy"><p className="lesson-resource-format">{lesson.format}</p><h3>{lesson.title}</h3><p className="lesson-resource-author">{lesson.author} · {lesson.language}</p><p className="lesson-question">{lesson.question}</p>{lesson.prompt && <p className="lesson-question" lang="ar" dir="rtl">{lesson.prompt}</p>}</div>
        <div className="lesson-resource-actions"><a href={links[`lesson-${lesson.id}`] ?? lesson.url} target="_blank" rel="noreferrer">Source ↗</a><button type="button" data-opener={lesson.id} onClick={() => open(lesson.preset)}>Open exercise</button></div>
      </article>)}</div>
    </section>

    <section className="lesson-brief-section">
      <div className="lesson-section-heading"><div><p className="lessons-kicker">{mode === 'ar' ? 'خطوط للتجربة' : 'DESIGN BRIEF'}</p><h2>{mode === 'ar' ? 'جرّبي بنفسك' : 'Make a proof'}</h2></div></div>
      <ol className="lesson-brief-copy">{briefCopy[mode].map((line, i) => <li key={i} lang={mode === 'ar' ? 'ar' : undefined}>{line}</li>)}</ol>
      <button className="lesson-open" data-opener={`brief-${mode}-bottom`} onClick={() => openBrief(mode)}>Open design brief</button>
    </section>
  </main>;
}

export default Lessons;
