import type { ReactNode } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const wideResources = new Set(['permintaan', 'pembelian', 'pengiriman', 'retur', 'pengadaan']);

function indexHrefFor(url: string): string {
    const segments = url.split('?')[0].split('/').filter(Boolean);

    return `/${segments[0] ?? ''}`;
}

interface DetailModalProps {
    title: string;
    description?: string;
    editHref?: string;
    children: ReactNode;
}

export function DetailModal({ title, description, editHref, children }: DetailModalProps) {
    const { url } = usePage();
    const resource = url.split('?')[0].split('/').filter(Boolean)[0] ?? '';
    const isWide = wideResources.has(resource);
    const close = () => router.get(indexHrefFor(url));

    return (
        <Dialog modal={false} open onOpenChange={(open) => !open && close()}>
            <DialogContent
                className={
                    isWide
                        ? 'form-modal max-h-[94vh] w-[calc(100vw-1rem)] max-w-[1600px] gap-0 p-0'
                        : 'form-modal max-h-[92vh] w-[calc(100vw-2rem)] max-w-3xl gap-0 p-0'
                }
                onInteractOutside={(event) => event.preventDefault()}
                onPointerDownOutside={(event) => event.preventDefault()}
                onEscapeKeyDown={(event) => event.preventDefault()}
            >
                <DialogHeader className="border-b px-5 py-4 pr-12 text-left">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description ?? 'Ringkasan data yang tersimpan pada sistem.'}</DialogDescription>
                </DialogHeader>
                <div className="form-modal-body max-h-[calc(94vh-10rem)] overflow-y-auto px-5 py-4">{children}</div>
                <div className="flex flex-col-reverse gap-2 border-t bg-card px-5 py-3 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={close}>
                        Tutup
                    </Button>
                    {editHref && (
                        <Button type="button" onClick={() => router.get(editHref)}>
                            <Pencil />
                            Edit
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
