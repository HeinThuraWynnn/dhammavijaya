import React, { useEffect, useId, useRef, useState } from 'react';
import { IconCheck, IconClose, IconOffline } from './Icons.jsx';

export function Dialog({ open, onClose, title, closeLabel = 'Close', className = '', children }) {
  const ref = useRef(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => onCloseRef.current?.();
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g. Safari).
    let handleBackdropClick;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      handleBackdropClick = (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height
          && rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      };
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (handleBackdropClick) dialog.removeEventListener('click', handleBackdropClick);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={className ? `dv-dialog ${className}` : 'dv-dialog'}
      {...{ closedby: 'any' }}
    >
      <div className="dv-dialog-surface">
        <header className="dv-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon" aria-label={closeLabel} onClick={() => ref.current?.close()}>
            <IconClose size={20} />
          </button>
        </header>
        <div className="dv-dialog-body">{children}</div>
      </div>
    </dialog>
  );
}

export function SegmentedControl({ legend, name, options, value, onChange, disabled = false, className = '' }) {
  return (
    <fieldset className={className ? `segmented ${className}` : 'segmented'} disabled={disabled}>
      <legend className="visually-hidden">{legend}</legend>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label key={option.value} className={selected ? 'segmented-option is-selected' : 'segmented-option'}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
            />
            {option.icon ?? null}
            <span>{option.label}</span>
            {selected && <IconCheck size={16} className="segmented-check" />}
          </label>
        );
      })}
    </fieldset>
  );
}

export function StateBlock({ kind = 'empty', title, message, actionLabel, onAction }) {
  return (
    <div className={`state-block state-${kind}`} role={kind === 'error' ? 'alert' : undefined}>
      {title && <strong className="state-title">{title}</strong>}
      <p className="state-message">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-secondary" onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}

export function OfflineBanner({ my }) {
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine === false : false));

  useEffect(() => {
    const update = () => setOffline(navigator.onLine === false);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div className="offline-banner" role="status">
      <IconOffline size={18} />
      <span>
        {my
          ? 'အင်တာနက် မရှိသော်လည်း တရားအားထုတ်ချိန်၊ မှတ်တမ်းနှင့် ကုသိုလ်တို့ကို ဆက်သုံးနိုင်ပါသည်။'
          : 'Offline mode: practice timer, history, and merit remain available. Books and talks require a connection.'}
      </span>
    </div>
  );
}
