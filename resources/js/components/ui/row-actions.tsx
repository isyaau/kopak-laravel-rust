import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Eye, Pencil, Printer, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

/** Tambahkan `?print=1` ke URL detail sehingga modal cetak surat langsung terbuka. */
export function printUrl(viewHref: string): string {
    const separator = viewHref.includes('?') ? '&' : '?';

    return `${viewHref}${separator}print=1`;
}

interface RowActionsProps {
    viewHref?: string;
    editHref?: string;
    onDelete?: () => void;
    deleteMessage?: string;
    /** Jika diisi, tampilkan ikon printer yang membuka halaman detail
      dengan `?print=1` sehingga modal cetak surat langsung terbuka. */
    printViewHref?: string;
}

export function RowActions({
    viewHref,
    editHref,
    onDelete,
    deleteMessage = 'Hapus data ini?',
    printViewHref,
}: RowActionsProps) {
    const [confirmOpen, setConfirmOpen] = useState(false);

    return (
        <div className="flex items-center justify-end gap-1">
            {viewHref && (
                <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-primary"
                    title="Lihat"
                >
                    <Link href={viewHref} aria-label="Lihat">
                        <Eye />
                    </Link>
                </Button>
            )}
            {editHref && (
                <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-primary"
                    title="Edit"
                >
                    <Link href={editHref} aria-label="Edit">
                        <Pencil />
                    </Link>
                </Button>
            )}
            {printViewHref && (
                <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-primary"
                    title="Cetak Surat"
                    aria-label="Cetak Surat"
                >
                    <Link href={printUrl(printViewHref)} aria-label="Cetak Surat">
                        <Printer />
                    </Link>
                </Button>
            )}
            {onDelete && (
                <>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        title="Hapus"
                        aria-label="Hapus"
                        onClick={() => setConfirmOpen(true)}
                    >
                        <Trash2 />
                    </Button>
                    <ConfirmDialog
                        open={confirmOpen}
                        onOpenChange={setConfirmOpen}
                        description={deleteMessage}
                        onConfirm={() => {
                            setConfirmOpen(false);
                            onDelete();
                        }}
                    />
                </>
            )}
        </div>
    );
}
