'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

export default function FilterControls() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams);
    const value = e.target.value;
    if (value) {
      params.set('source', value);
    } else {
      params.delete('source');
    }
    startTransition(() => {
      replace(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="flex items-center space-x-4">
      <div>
        <label htmlFor="source-filter" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Source
        </label>
        <select
          id="source-filter"
          name="source"
          defaultValue={searchParams.get('source') || ''}
          onChange={handleFilterChange}
          disabled={isPending}
          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-neutral-600 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md bg-white dark:bg-neutral-700"
        >
          <option value="">All</option>
          <option value="url">From URL/Extension</option>
          <option value="pasted">Pasted</option>
        </select>
      </div>
    </div>
  );
}
