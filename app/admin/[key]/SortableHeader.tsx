'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

export default function SortableHeader({
  column,
  title,
}: {
  column: string;
  title: string;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [isPending, startTransition] = useTransition();

  const currentSort = searchParams.get('sort');
  const currentDir = searchParams.get('dir');

  const isCurrentColumn = currentSort === column;
  const newDir = isCurrentColumn && currentDir === 'asc' ? 'desc' : 'asc';

  const handleSort = () => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', column);
    params.set('dir', newDir);

    startTransition(() => {
      replace(`${pathname}?${params.toString()}`);
    });
  };

  const sortIndicator = isCurrentColumn ? (currentDir === 'asc' ? ' ▲' : ' ▼') : '';

  return (
    <button
      onClick={handleSort}
      disabled={isPending}
      className="flex items-center space-x-1 text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider group focus:outline-none"
    >
      <span>{title}</span>
      <span className="opacity-0 group-hover:opacity-100 transition-opacity">
        {sortIndicator || ' ▲'}
      </span>
    </button>
  );
}
