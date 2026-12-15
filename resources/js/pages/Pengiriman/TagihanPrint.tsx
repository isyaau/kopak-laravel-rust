import { Head, router } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { PrintModal } from '@/components/layout/print-modal';
import { TagihanSheet, permintaanLabel, type TagihanRekap } from '@/components/surat/tagihan';
import { formatDateShort } from '@/lib/utils';

interface Props {
    rekap: TagihanRekap;
}

export default function TagihanPrint({ rekap }: Props) {
    if (rekap.items.length === 0) {
        return (
            <>
                <Head title="Cetak Tagihan" />
                <div className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
                    <h1 className="text-lg font-semibold">Belum ada data tagihan</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Tidak ada pengiriman pada periode {permintaanLabel(rekap.periode)}. Silakan pilih periode lain.
                    </p>
                    <Button className="mt-6" onClick={() => router.get('/pengiriman/tagihan')}>
                        Kembali ke Pilihan Periode
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Cetak Tagihan" />
            <PrintModal
                title="Tagihan ATK PT INKA"
                description={`Tagihan periode ${permintaanLabel(rekap.periode)} dari ${rekap.jumlah_sjn} SJN (${formatDateShort(rekap.tanggal_mulai)} s/d ${formatDateShort(rekap.tanggal_selesai)}).`}
                onOpenChange={(open) => !open && router.get('/pengiriman')}
            >
                <TagihanSheet rekap={rekap} />
            </PrintModal>
        </>
    );
}
