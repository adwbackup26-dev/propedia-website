import React from 'react';

export default function Pagination({ page, pages, onPageChange }) {
  if (pages <= 1) return null;
  const nums = [];
  if (pages <= 7) { for (let i = 1; i <= pages; i++) nums.push(i); }
  else {
    nums.push(1);
    if (page > 3) nums.push('…');
    for (let i = Math.max(2, page-1); i <= Math.min(pages-1, page+1); i++) nums.push(i);
    if (page < pages-2) nums.push('…');
    nums.push(pages);
  }
  return (
    <nav className="pagination" aria-label="Listings pagination">
      <button className="pagination__btn" onClick={() => onPageChange(page-1)} disabled={page===1} aria-label="Previous">‹</button>
      {nums.map((p,i) => p === '…'
        ? <span key={`e${i}`} className="pagination__ellipsis">…</span>
        : <button key={p} className={`pagination__btn${p===page?' active':''}`} onClick={() => onPageChange(p)} aria-current={p===page?'page':undefined}>{p}</button>)}
      <button className="pagination__btn" onClick={() => onPageChange(page+1)} disabled={page===pages} aria-label="Next">›</button>
    </nav>
  );
}
