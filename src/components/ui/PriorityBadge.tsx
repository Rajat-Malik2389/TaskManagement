import clsx from 'clsx';
import type { Priority } from '../../types';
import { PRIORITY_DOT, PRIORITY_STYLES } from '../../lib/priority';

export const PriorityBadge = ({ priority }: { priority: Priority }) => (
  <span
    className={clsx(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset',
      PRIORITY_STYLES[priority],
    )}
  >
    <span className={clsx('h-1.5 w-1.5 rounded-full', PRIORITY_DOT[priority])} aria-hidden="true" />
    {priority}
  </span>
);
