import { Head, router } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { PrintModal } from '@/components/layout/print-modal';
import { BakpSheet, type BakpInfo } from '@/components/surat/bakp';
import { permintaanLabel, type TagihanRekap } from '@/components/surat/tagihan';

interface Props {
    rekap: TagihanRekap;
    bakp: BakpInfo;
}

export default function BakpPrint({ rekap, bakp }: Props) {
    if (rekap.items.length === 0) {
        return (
            <>
                <Head title="Cetak BAKP" />
                <div className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
                    <h1 className="text-lg font-semibold">Belum ada data BAKP</h1>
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
            <Head title="Cetak BAKP" />
            <PrintModal
                title="Berita Acara Kemajuan Pekerjaan"
                description={`BAKP periode ${permintaanLabel(rekap.periode)}.`}
                onOpenChange={(open) => !open && router.get('/pengiriman')}
            >
                <BakpSheet rekap={rekap} bakp={bakp} />
            </PrintModal>
        </>
    );
}
