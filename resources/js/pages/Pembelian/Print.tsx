import { Head, router } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { PrintSheetsModal } from '@/components/layout/print-modal';
import {
    PurchaseOrderSheet,
    type PurchaseOrderBarang,
    type PurchaseOrderData,
    type PurchaseOrderItem,
    type PurchaseOrderSupplier,
} from '@/components/surat/purchase-order';

interface Spk {
    id: number;
    nama: string;
}

interface BarangPengadaan extends PurchaseOrderBarang {
    id_spk: number | null;
}

interface Props {
    pembelian: PurchaseOrderData[];
    details: Record<string, PurchaseOrderItem[]>;
    supplier: PurchaseOrderSupplier[];
    barang_pengadaan: BarangPengadaan[];
    spk: Spk[];
}

export default function Print({ pembelian, details, supplier, barang_pengadaan, spk }: Props) {
    if (pembelian.length === 0) {
        return (
            <>
                <Head title="Cetak Massal Purchase Order" />
                <div className="mx-auto mt-10 max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
                    <h1 className="text-lg font-semibold">Belum ada Purchase Order dipilih</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Pilih data pembelian pada daftar, lalu klik "Cetak Terpilih".
                    </p>
                    <Button className="mt-6" onClick={() => router.get('/pembelian')}>
                        Kembali ke Daftar
                    </Button>
                </div>
            </>
        );
    }

    const pekerjaanFor = (po: PurchaseOrderData) => {
        const items = details[String(po.id)] ?? [];

        for (const item of items) {
            const barang = barang_pengadaan.find((b) => b.kode_barang === item.id_barang_kontrak);
            const linked = barang?.id_spk ? spk.find((s) => s.id === barang.id_spk) : undefined;

            if (linked) return linked.nama;
        }

        return '-';
    };

    return (
        <>
            <Head title="Cetak Massal Purchase Order" />
            <PrintSheetsModal
                title="Cetak Massal Purchase Order"
                description={`${pembelian.length} Purchase Order dipilih. Setiap PO dicetak pada halaman terpisah.`}
                sheets={pembelian.map((po) => (
                    <PurchaseOrderSheet
                        key={po.id}
                        pembelian={po}
                        detail={details[String(po.id)] ?? []}
                        supplier={supplier}
                        barang_pengadaan={barang_pengadaan}
                        pekerjaan={pekerjaanFor(po)}
                    />
                ))}
                onOpenChange={(open) => !open && router.get('/pembelian')}
            />
        </>
    );
}
