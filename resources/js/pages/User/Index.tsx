import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';

interface User {
    id: number;
    username: string;
    nama: string;
    role: string;
}

interface Props {
    users: Paginator<User>;
}

export default function Index({ users }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar User" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar User</h1>
                <Button asChild>
                    <Link href="/user/create">
                        <Plus />
                        Tambah User
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari username, nama, atau role..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Username
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Role
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {users.data.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data user.
                                    </td>
                                </tr>
                            ) : (
                                users.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.username}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama}</td>
                                        <td className="px-3 py-2">
                                            <span className="rounded-full bg-secondary px-2 py-1 text-xs text-secondary-foreground">
                                                {item.role}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/user/${item.id}`}
                                                editHref={`/user/${item.id}/edit`}
                                                onDelete={() => router.delete(`/user/${item.id}`)}
                                                deleteMessage="Hapus user ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={users} baseUrl="/user" />
            </div>
        </div>
    );
}
