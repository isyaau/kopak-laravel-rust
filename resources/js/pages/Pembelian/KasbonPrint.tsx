import { Head, router } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { PrintModal } from '@/components/layout/print-modal';
import { KasbonSheet, type KasbonItem, type KasbonMeta } from '@/components/surat/kasbon';

interface Props {
    items: KasbonItem[];
    meta: KasbonMeta;
}

export default function KasbonPrint({ items, meta }: Props) {
    if (items.length === 0) {
        return (
            <>
                <Head title="Cetak Kasbon" />
                <div className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
                    <h1 className="text-lg font-semibold">Belum ada data kasbon</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Tidak ada PO dengan item pada pilihan/periode tersebut. Silakan pilih PO atau periode lain.
                    </p>
                    <Button className="mt-6" onClick={() => router.get('/pembelian/kasbon')}>
                        Kembali ke Pemilih Kasbon
                    </Button>
                </div>
            </>
        );
    }

    const description =
        meta.mode === 'po'
            ? `Rekap kasbon dari ${meta.jumlah_po} PO terpilih.`
            : `Rekap kasbon periode ${meta.jumlah_po} PO.`;

    return (
        <>
            <Head title="Cetak Kasbon" />
            <PrintModal
                title="Rekap Kasbon Pengadaan"
                description={description}
                onOpenChange={(open) => !open && router.get('/pembelian')}
            >
                <KasbonSheet items={items} meta={meta} />
            </PrintModal>
        </>
    );
}
