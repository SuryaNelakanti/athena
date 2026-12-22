import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { cx } from './utils';
import { IconButton } from './Button';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  className,
}) => {
  const ref = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();
  React.useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog ref={ref} role="dialog" aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }}
      className={cx('w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] rounded-xl bg-panel text-text-main shadow-xl', className)}>
      <div className="animate-soft-pop">
        <div className="flex items-start justify-between border-b border-border-base px-5 py-4">
          <div>
            <h3 id={titleId} className="text-base font-semibold text-text-main">{title}</h3>
            {description ? <p className="text-xs text-text-muted mt-1">{description}</p> : null}
          </div>
          <IconButton onClick={onClose} variant="ghost" size="sm" aria-label="Close">
            <XMarkIcon className="w-4 h-4" />
          </IconButton>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? <div className="border-t border-border-base px-5 py-4">{footer}</div> : null}
      </div>
    </dialog>
  );
};
