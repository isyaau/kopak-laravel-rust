import type { ReactNode } from 'react';
import { router, usePage } from '@inertiajs/react';

import { findTitleByPath } from '@/lib/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const wideResources = new Set(['permintaan', 'pembelian', 'pengiriman', 'retur', 'pengadaan']);

function indexHrefFor(url: string): string {
    const segments = url.split('?')[0].split('/').filter(Boolean);

    if (segments.at(-1) === 'create') {
        segments.pop();
    } else if (segments.at(-1) === 'edit') {
        segments.pop();
        segments.pop();
    }

    return `/${segments.join('/')}`;
}

export function FormModal({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
    const { url } = usePage();
    const path = url.split('?')[0];
    const resource = path.split('/').filter(Boolean)[0] ?? '';
    const isWide = wideResources.has(resource);
    const title = findTitleByPath(url);
    const close = () => router.get(indexHrefFor(url));

    return (
        <Dialog modal={false} open onOpenChange={(open) => !open && close()}>
            <DialogContent
                className={
                    isWide
                        ? 'form-modal max-h-[94vh] w-[calc(100vw-1rem)] max-w-[1600px] gap-0 p-0'
                        : 'form-modal max-h-[92vh] w-[calc(100vw-2rem)] max-w-2xl gap-0 p-0'
                }
                onInteractOutside={(event) => event.preventDefault()}
                onPointerDownOutside={(event) => event.preventDefault()}
                onEscapeKeyDown={(event) => event.preventDefault()}
            >
                <DialogHeader className="border-b px-5 py-4 pr-12 text-left">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>Lengkapi data pada formulir berikut, lalu simpan perubahan.</DialogDescription>
                </DialogHeader>
                <div className="form-modal-body max-h-[calc(94vh-10rem)] overflow-y-auto px-5 py-4">{children}</div>
                {footer && (
                    <div className="flex flex-col-reverse gap-2 border-t bg-card px-5 py-3 sm:flex-row-reverse sm:justify-start">
                        {footer}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
