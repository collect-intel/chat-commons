'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function PaginationControls({
  hasNextPage,
  hasPrevPage,
  totalConversations,
  perPage,
}: {
  hasNextPage: boolean;
  hasPrevPage: boolean;
  totalConversations: number;
  perPage: number;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const page = searchParams.get('page') ?? '1';
  const totalPages = Math.ceil(totalConversations / perPage);

  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', pageNumber.toString());
    return `${pathname}?${params.toString()}`;
  };

  return (
    <div className="flex items-center justify-between">
      <div className="text-sm text-gray-700 dark:text-gray-300">
        Showing page <span className="font-medium">{page}</span> of <span className="font-medium">{totalPages}</span>
      </div>
      <div className="flex items-center space-x-2">
        <Link
          href={createPageURL(Number(page) - 1)}
          className={`px-3 py-1 text-sm rounded-md ${
            !hasPrevPage ? 'pointer-events-none opacity-50 bg-gray-200 dark:bg-neutral-700' : 'bg-white dark:bg-neutral-600 hover:bg-gray-50 dark:hover:bg-neutral-500'
          }`}
          aria-disabled={!hasPrevPage}
          scroll={false}
        >
          Previous
        </Link>
        <Link
          href={createPageURL(Number(page) + 1)}
          className={`px-3 py-1 text-sm rounded-md ${
            !hasNextPage ? 'pointer-events-none opacity-50 bg-gray-200 dark:bg-neutral-700' : 'bg-white dark:bg-neutral-600 hover:bg-gray-50 dark:hover:bg-neutral-500'
          }`}
          aria-disabled={!hasNextPage}
          scroll={false}
        >
          Next
        </Link>
      </div>
    </div>
  );
}
