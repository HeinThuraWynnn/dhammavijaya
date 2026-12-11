import React from 'react';

export default function ReaderLoading({ my, progress = 0 }) {
  const percent = Math.max(0, Math.min(100, Math.round(progress)));
  return <div className="reader-loading" role="status" aria-live="polite">
    <div className="reader-page-skeleton" aria-hidden="true">
      <span className="reader-skeleton-heading" />
      <span /><span /><span /><span className="short" />
      <span /><span /><span className="medium" />
      <span /><span /><span /><span className="short" />
    </div>
    <div className="reader-load-progress">
      <div><strong>{my ? 'စာအုပ် ဖွင့်နေသည်…' : 'Opening book…'}</strong><span>{percent}%</span></div>
      <progress max="100" value={percent} aria-label={my ? 'စာအုပ် ဖွင့်နေမှု' : 'Book loading progress'} />
    </div>
  </div>;
}
