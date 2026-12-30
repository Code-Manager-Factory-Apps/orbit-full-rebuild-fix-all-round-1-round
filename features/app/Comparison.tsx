import React from 'react';
import type { Pair } from '../../shared/model';
import { displayArabic } from '../../shared/elongation';
import { Proof } from '../proof/Proof';

type View = 'single' | 'split' | 'overlay';
type Side = 'a' | 'b';
export type ComparisonProps = {
  pair: Pair;
  view: View;
  side: Side;
  blind: boolean;
  guides: string[];
  zoom: number;
  t: number;
};

function viewDoc(source: Pair['a']) {
  const doc = structuredClone(source);
  // The display transform belongs to this render copy; project text remains authored verbatim.
  doc.ar.text = displayArabic(doc);
  return doc;
}

export function Comparison({ pair, view, side, blind, guides, zoom, t }: ComparisonProps) {
  const a = viewDoc(pair.a);
  const b = viewDoc(pair.b);
  const visibleA = view === 'split' || view === 'overlay' || (view === 'single' && side === 'a');
  const visibleB = view === 'split' || view === 'overlay' || (view === 'single' && side === 'b');
  return (
    <div className={`proof-grid-stage view-${view} side-${side}`}>
      <figure id="proof-a" className={`proof-card${visibleA ? '' : ' is-view-hidden'}`} aria-hidden={!visibleA || blind}>
        {view !== 'overlay' && <figcaption className="proof-caption">{blind ? 'Stamp 1' : 'A — Pinned proof'}</figcaption>}
        <div className="proof-zoom-frame" style={{ transform: `scale(${zoom})` }}>
          <Proof d={a} t={0} guides={visibleA ? guides : []} />
        </div>
      </figure>
      <figure id="proof-b" className={`proof-card${visibleB ? '' : ' is-view-hidden'}`} aria-hidden={!visibleB || blind}>
        {view !== 'overlay' && <figcaption className="proof-caption">{blind ? 'Stamp 2' : 'B — Working proof'}</figcaption>}
        <div className="proof-zoom-frame" style={{ transform: `scale(${zoom})` }}>
          <Proof d={b} t={t} guides={visibleB ? guides : []} />
        </div>
      </figure>
      {view === 'overlay' && !blind && <p className="proof-legend">A — Pinned proof / B — Working proof</p>}
    </div>
  );
}
