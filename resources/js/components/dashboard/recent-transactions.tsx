import { useMemo, useState } from 'react';
import {
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
    type ColumnDef,
    type PaginationState,
    type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from 'lucide-react';

import { formatDate, formatRupiah } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export interface Transaction {
    id: number;
    no_po: string;
    supplier: string;
    tanggal: string;
    total: number;
}

export function RecentTransactions({ data }: { data: Transaction[] }) {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 5 });

    const columns = useMemo<ColumnDef<Transaction>[]>(
        () => [
            {
                accessorKey: 'no_po',
                header: 'No. PO',
                cell: ({ row }) => <span className="font-medium">{row.original.no_po}</span>,
            },
            { accessorKey: 'supplier', header: 'Supplier' },
            {
                accessorKey: 'tanggal',
                header: 'Tanggal',
                cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.tanggal)}</span>,
            },
            {
                accessorKey: 'total',
                header: () => <div className="text-right">Nilai</div>,
                cell: ({ row }) => <div className="text-right tabular-nums">{formatRupiah(row.original.total)}</div>,
            },
        ],
        [],
    );

    const table = useReactTable({
        data,
        columns,
        state: { sorting, globalFilter, pagination },
        onSortingChange: setSorting,
        onGlobalFilterChange: setGlobalFilter,
        onPaginationChange: setPagination,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    const { pageIndex, pageSize } = table.getState().pagination;
    const totalRows = table.getFilteredRowModel().rows.length;
    const from = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
    const to = Math.min((pageIndex + 1) * pageSize, totalRows);

    return (
        <div className="space-y-4">
            <div className="relative max-w-xs">
                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={globalFilter}
                    onChange={(event) => setGlobalFilter(event.target.value)}
                    placeholder="Cari no. PO atau supplier..."
                    className="pl-8"
                />
            </div>

            <Table>
                <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                                <TableHead key={header.id}>
                                    {header.isPlaceholder ? null : (
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-1"
                                            onClick={header.column.getToggleSortingHandler()}
                                        >
                                            {flexRender(header.column.columnDef.header, header.getContext())}
                                            {header.column.getCanSort() && <ArrowUpDown className="size-3" />}
                                        </button>
                                    )}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id}>
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                                Belum ada data pembelian.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span>Baris per halaman</span>
                    <select
                        value={pageSize}
                        onChange={(event) => table.setPageSize(Number(event.target.value))}
                        className="h-8 rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        {[5, 10, 20].map((size) => (
                            <option key={size} value={size}>
                                {size}
                            </option>
                        ))}
                    </select>
                    <span>{totalRows === 0 ? 'Tidak ada data' : `Menampilkan ${from}–${to} dari ${totalRows} PO`}</span>
                </div>
                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.setPageIndex(0)}
                        title="Halaman pertama"
                        aria-label="Halaman pertama"
                    >
                        <ChevronsLeft />
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.previousPage()}
                        title="Halaman sebelumnya"
                        aria-label="Halaman sebelumnya"
                    >
                        <ChevronLeft />
                    </Button>
                    <span className="px-2 text-sm text-muted-foreground">
                        {pageIndex + 1} / {Math.max(table.getPageCount(), 1)}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={!table.getCanNextPage()}
                        onClick={() => table.nextPage()}
                        title="Halaman berikutnya"
                        aria-label="Halaman berikutnya"
                    >
                        <ChevronRight />
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={!table.getCanNextPage()}
                        onClick={() => table.setPageIndex(Math.max(table.getPageCount() - 1, 0))}
                        title="Halaman terakhir"
                        aria-label="Halaman terakhir"
                    >
                        <ChevronsRight />
                    </Button>
                </div>
            </div>
        </div>
    );
}
