// All photos of a home. First a full-width list to scroll; a tap shows one photo on the whole screen, to swipe or pinch.
// Each view is a step in the browser's history, so the phone's Back button closes it instead of leaving the home.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import '../styles/photos.css';

/** view: null, 'all' or 'one' */
export function usePhotoView() {
  const navigate = useNavigate(), at = useLocation();
  const show = view => navigate(at.pathname + at.search, { state: { ...at.state, photos: view } });
  return { view: at.state?.photos || null, show, back: () => navigate(-1) };
}

const PATH = { back: 'M20 12H4M11 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7' };
const Icon = ({ d }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const big = p => p.large || p.url;
const plural = n => `${n} photo${n === 1 ? '' : 's'}`;

/** The small copy shows at once, the sharp one fades in over it. */
function Shot({ photo, alt, lazy, onSize }) {
  const [ready, setReady] = useState(false);
  return <>
    {!ready && photo.tiny && <img className="pv-soft" src={photo.tiny} alt="" aria-hidden="true" loading={lazy ? 'lazy' : 'eager'}/>}
    <img className={`pv-img${ready ? ' is-ready' : ''}`} src={big(photo)} alt={alt} loading={lazy ? 'lazy' : 'eager'} decoding="async" draggable="false"
      onLoad={e => { onSize?.(e.target); setReady(true); }}/>
  </>;
}

export default function PhotoViewer({ photos, index, onIndex, address, view, show, back, children }) {
  const list = useRef(null), total = photos.length, one = view === 'one';
  const [shape, setShape] = useState({});   // photo number → width / height, once known

  useEffect(() => {
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = was; };
  }, []);
  useEffect(() => {
    const key = e => { if (e.key === 'Escape' && !document.querySelector('.tour-overlay')) back(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [back]);

  // Open at the photo the person was looking at, and come back to the one they swiped to
  useLayoutEffect(() => {
    if (one) return;
    const box = list.current, row = box?.querySelector(`[data-n="${index}"]`);
    if (!row) return;
    box.scrollTop = index ? row.offsetTop - Math.max(0, (box.clientHeight - row.offsetHeight) / 2) : 0;
    row.focus({ preventScroll: true });
  }, [one]);

  return createPortal(
    <div className="pv" role="dialog" aria-modal="true" aria-label={`Photos of ${address}`}>
      <div className="pv-all" inert={one ? '' : undefined}>
        <header className="pv-top">
          <button type="button" className="pv-back" onClick={back} aria-label="Back to the home"><Icon d={PATH.back}/></button>
          <p><b>{plural(total)}</b><span>{address}</span></p>
        </header>
        <div className="pv-list" ref={list}>
          <div className="pv-rows">
            {photos.map((p, i) => (
              <button type="button" key={p.url} data-n={i} className="pv-row" style={shape[i] ? { aspectRatio: shape[i] } : undefined}
                aria-label={`Photo ${i + 1} of ${total}, open full screen`} onClick={() => { onIndex(i); show('one'); }}>
                <Shot photo={p} alt="" lazy={Math.abs(i - index) > 2} onSize={el => {
                  const r = el.naturalWidth / el.naturalHeight, row = el.closest('.pv-row'), box = list.current;
                  if (!box || Math.abs(r - 16 / 9) < 0.02) return;
                  const before = row.offsetHeight, above = row.offsetTop + before <= box.scrollTop;
                  row.style.aspectRatio = r;
                  if (above && !CSS.supports('overflow-anchor: auto')) box.scrollTop += row.offsetHeight - before;   // iPhone: keep the page still
                  setShape(s => ({ ...s, [i]: r }));
                }}/>
              </button>
            ))}
          </div>
        </div>
        {children && <footer className="pv-foot">{children}</footer>}
      </div>
      {one && <One photos={photos} index={index} onIndex={onIndex} back={back}/>}
    </div>, document.body);
}

function One({ photos, index, onIndex, back }) {
  const strip = useRef(null), close = useRef(null), now = useRef(index), total = photos.length;
  const go = (i, smooth = true) => strip.current.scrollTo({ left: i * strip.current.clientWidth, behavior: smooth ? 'smooth' : 'instant' });

  useLayoutEffect(() => { go(index, false); close.current.focus(); }, []);
  useEffect(() => {
    const key = e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); go(Math.max(0, Math.min(total - 1, now.current + by))); } };
    const turn = () => go(now.current, false);   // the phone was turned sideways
    document.addEventListener('keydown', key); window.addEventListener('resize', turn);
    return () => { document.removeEventListener('keydown', key); window.removeEventListener('resize', turn); };
  }, [total]);

  const width = useRef(0);
  const moved = e => {
    const w = e.currentTarget.clientWidth;
    if (width.current && w !== width.current) { width.current = w; return; }   // turning the phone is not a swipe
    width.current = w;
    const i = Math.round(e.currentTarget.scrollLeft / w);
    if (i !== now.current) { now.current = i; onIndex(i); }
  };

  return (
    <div className="pv-one">
      <div className="pv-strip" ref={strip} onScroll={moved} tabIndex={-1}>
        {photos.map((p, i) => <div className="pv-slide" key={p.url} aria-hidden={i !== index}>{Math.abs(i - index) <= 2 && <Shot photo={p} alt={`Photo ${i + 1} of ${total}`}/>}</div>)}
      </div>
      <p className="pv-count" aria-live="polite">{index + 1} of {total}</p>
      <button type="button" className="pv-x" ref={close} onClick={back} aria-label="Back to all photos"><Icon d={PATH.x}/></button>
      {index > 0 && <button type="button" className="pv-side is-left" onClick={() => go(index - 1)} aria-label="Previous photo"><Icon d={PATH.left}/></button>}
      {index < total - 1 && <button type="button" className="pv-side is-right" onClick={() => go(index + 1)} aria-label="Next photo"><Icon d={PATH.right}/></button>}
    </div>
  );
}
