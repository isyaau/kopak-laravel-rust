import { Head, router } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { PrintSheetsModal } from '@/components/layout/print-modal';
import { SuratJalanSheet, type SuratJalanData, type SuratJalanItem } from '@/components/surat/surat-jalan';

interface Props {
    pengiriman: SuratJalanData[];
    details: Record<string, SuratJalanItem[]>;
}

export default function Print({ pengiriman, details }: Props) {
    if (pengiriman.length === 0) {
        return (
            <>
                <Head title="Cetak Massal Surat Jalan" />
                <div className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
                    <h1 className="text-lg font-semibold">Belum ada Surat Jalan dipilih</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Pilih data pengiriman pada daftar, lalu klik "Cetak Terpilih".
                    </p>
                    <Button className="mt-6" onClick={() => router.get('/pengiriman')}>
                        Kembali ke Daftar
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Cetak Massal Surat Jalan" />
            <PrintSheetsModal
                title="Cetak Massal Surat Jalan"
                description={`${pengiriman.length} Surat Jalan dipilih. Setiap surat dicetak pada halaman terpisah.`}
                sheets={pengiriman.map((item) => (
                    <SuratJalanSheet key={item.id} pengiriman={item} detail={details[String(item.id)] ?? []} />
                ))}
                onOpenChange={(open) => !open && router.get('/pengiriman')}
            />
        </>
    );
}
