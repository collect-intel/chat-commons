import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import DeleteButton from "./DeleteButton";
import DownloadButton from "./DownloadButton";
import FilterControls from "./FilterControls";
import SortableHeader from "./SortableHeader";
import PaginationControls from "./PaginationControls";

const CONVERSATIONS_PER_PAGE = 50;

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams?: Promise<{
    source?: string;
    sort?: string;
    dir?: string;
    page?: string;
  }>;
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = (await searchParams) || {};

  if (resolvedParams.key !== process.env.ADMIN_KEY) {
    notFound();
  }

  const page = Number(resolvedSearchParams?.page || '1');
  const skip = (page - 1) * CONVERSATIONS_PER_PAGE;
  
  const whereClause: Prisma.ConversationWhereInput = {};
  if (resolvedSearchParams?.source === 'url') {
    whereClause.sourceUrl = { not: null };
  } else if (resolvedSearchParams?.source === 'pasted') {
    whereClause.sourceUrl = null;
  }

  const orderBy: Prisma.ConversationOrderByWithRelationInput = {};
  const sort = resolvedSearchParams?.sort || 'createdAt';
  const dir: Prisma.SortOrder = resolvedSearchParams?.dir === 'asc' ? 'asc' : 'desc';

  if (sort === 'createdAt') {
    orderBy.createdAt = dir;
  } else if (sort === 'messages') {
    orderBy.messages = {
      _count: dir,
    };
  }

  const [
    recentConversations,
    totalConversations,
    totalMessages,
    totalSessions,
  ] = await Promise.all([
    prisma.conversation.findMany({
      where: whereClause,
      orderBy: orderBy,
      take: CONVERSATIONS_PER_PAGE,
      skip: skip,
      include: {
        _count: {
          select: { messages: true },
        },
      },
    }),
    prisma.conversation.count({ where: whereClause }),
    prisma.message.count(),
    prisma.session.count(),
  ]);

  const stats = {
    totalConversations,
    totalMessages,
    totalSessions,
  };

  const hasNextPage = skip + recentConversations.length < totalConversations;
  const hasPrevPage = page > 1;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-gray-100">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <header className="py-8">
          <h1 className="text-3xl font-bold text-center">Admin Dashboard</h1>
        </header>

        <main>
          {/* Statistics Section */}
          <section className="mb-12">
            <h2 className="text-xl font-semibold mb-4">Statistics</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg shadow">
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Total Conversations</h3>
                <p className="text-3xl font-bold mt-2">{stats.totalConversations}</p>
              </div>
              <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg shadow">
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Total Messages</h3>
                <p className="text-3xl font-bold mt-2">{stats.totalMessages}</p>
              </div>
              <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg shadow">
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Total Sessions</h3>
                <p className="text-3xl font-bold mt-2">{stats.totalSessions}</p>
              </div>
            </div>
          </section>

          {/* Recent Conversations Section */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Recent Conversations</h2>
              <FilterControls />
            </div>
            <div className="bg-white dark:bg-neutral-800 shadow rounded-lg overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-700">
                <thead className="bg-gray-50 dark:bg-neutral-700">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Public ID</th>
                    <th scope="col" className="px-6 py-3 text-left">
                      <SortableHeader column="createdAt" title="Created At" />
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Source</th>
                    <th scope="col" className="px-6 py-3 text-left">
                      <SortableHeader column="messages" title="Messages" />
                    </th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-neutral-800 divide-y divide-gray-200 dark:divide-neutral-700">
                  {recentConversations.length > 0 ? (
                    recentConversations.map((conv) => (
                      <tr key={conv.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">
                          <Link href={`/conversation/${conv.publicId}`} className="text-indigo-600 dark:text-indigo-400 hover:underline">
                            {conv.publicId}
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{new Date(conv.createdAt).toLocaleString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm truncate max-w-xs">
                          {conv.sourceUrl ? (
                            <a href={conv.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{conv.sourceUrl}</a>
                          ) : (
                            <span className="text-gray-400 dark:text-gray-500">Pasted</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-center">{conv._count.messages}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-4">
                          <DownloadButton conversationId={conv.publicId} adminKey={resolvedParams.key} />
                          <DeleteButton conversationId={conv.publicId} adminKey={resolvedParams.key} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                        No conversations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="p-4 border-t border-gray-200 dark:border-neutral-700">
                <PaginationControls
                  hasNextPage={hasNextPage}
                  hasPrevPage={hasPrevPage}
                  totalConversations={totalConversations}
                  perPage={CONVERSATIONS_PER_PAGE}
                />
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
