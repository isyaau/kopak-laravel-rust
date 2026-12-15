import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DetailModal } from '@/components/layout/detail-modal';
import { PrintModal } from '@/components/layout/print-modal';
import { SuratJalanSheet } from '@/components/surat/surat-jalan';
import { formatDate } from '@/lib/utils';

interface Pengiriman {
    id: number;
    no_permintaan: string;
    tanggal: string;
    no_sjn: string;
    tanggal_kirim: string;
    kepada: string | null;
    no_spk: string | null;
    tanggal_spk: string | null;
    divisi: string | null;
}

interface Detail {
    id: number;
    kode_barang_kontrak: string;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    harga_vendor: number;
    harga_kontrak: number;
    qty_permintaan: number;
    qty_kirim: number;
    keterangan: string | null;
}

interface BarangVendor {
    kode_barang: string;
    nama_barang: string;
    stok: number;
    status_barang: string;
}

interface BarangPengadaan {
    kode_barang: string;
    nama_barang: string;
}

interface Props {
    pengiriman: Pengiriman;
    detail: Detail[];
    barang: BarangVendor[];
    barang_pengadaan: BarangPengadaan[];
}

export default function Show({ pengiriman, detail, barang, barang_pengadaan }: Props) {
    const { url } = usePage();
    const printRequested =
        url
            .split('?')[1]
            ?.split('&')
            .some((pair) => pair === 'print=1') ?? false;
    const [showPrint, setShowPrint] = useState(printRequested);

    const totalQty = detail.reduce((sum, item) => sum + item.qty_kirim, 0);

    const kontrakLabel = (kode: string) => {
        const kontrak = barang_pengadaan.find((item) => item.kode_barang === kode);
        return kontrak ? `${kontrak.kode_barang} - ${kontrak.nama_barang}` : kode;
    };

    const vendor = (kode: string) => barang.find((item) => item.kode_barang === kode);

    const closePrint = () => {
        setShowPrint(false);
        if (printRequested) {
            router.get('/pengiriman');
        }
    };

    // Saat mencetak, hanya modal surat yang tampil — detail pengiriman tidak ikut muncul.
    if (showPrint) {
        return (
            <>
                <Head title={`Pengiriman: ${pengiriman.no_sjn}`} />
                <PrintModal
                    title="Surat Jalan (SJN)"
                    description={`Surat jalan ${pengiriman.no_sjn}.`}
                    onOpenChange={(open) => !open && closePrint()}
                >
                    <SuratJalanSheet pengiriman={pengiriman} detail={detail} />
                </PrintModal>
            </>
        );
    }

    return (
        <>
            <Head title={`Pengiriman: ${pengiriman.no_sjn}`} />
            <DetailModal
                title="Detail Pengiriman"
                description={`Surat jalan ${pengiriman.no_sjn} untuk permintaan ${pengiriman.no_permintaan}.`}
                editHref={`/pengiriman/${pengiriman.id}/edit`}
            >
                <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Cetak Surat Jalan (SJN) untuk pengiriman ini.</span>
                    <Button size="sm" variant="outline" onClick={() => setShowPrint(true)}>
                        <Printer />
                        Cetak Surat SJN
                    </Button>
                </div>

                <dl className="mb-4 grid gap-x-4 gap-y-3 sm:grid-cols-3">
                    {[
                        { label: 'No. Permintaan', value: pengiriman.no_permintaan },
                        { label: 'No. SJN', value: pengiriman.no_sjn },
                        { label: 'Tanggal', value: formatDate(pengiriman.tanggal) },
                        { label: 'Tanggal Kirim', value: formatDate(pengiriman.tanggal_kirim) },
                        { label: 'Kepada', value: pengiriman.kepada || '-' },
                        { label: 'Divisi', value: pengiriman.divisi || '-' },
                        { label: 'No. SPK/PO', value: pengiriman.no_spk || '-' },
                        {
                            label: 'Tanggal SPK/PO',
                            value: pengiriman.tanggal_spk ? formatDate(pengiriman.tanggal_spk) : '-',
                        },
                        { label: 'Jumlah Item', value: String(detail.length) },
                        { label: 'Total Qty Kirim', value: String(totalQty) },
                    ].map((field) => (
                        <div key={field.label} className="rounded-lg border bg-card px-4 py-3">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {field.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{field.value}</dd>
                        </div>
                    ))}
                </dl>

                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="border-b px-4 py-3">
                        <h2 className="text-sm font-semibold">Detail Barang Dikirim</h2>
                    </div>
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Barang
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Satuan
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Qty Permintaan
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Qty Kirim
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Keterangan
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {detail.map((item) => {
                                const barangVendor = vendor(item.kode_barang);
                                const sisa = Math.max(item.qty_permintaan - item.qty_kirim, 0);
                                return (
                                    <tr key={item.id}>
                                        <td className="px-3 py-2">
                                            <div className="text-sm font-medium">{item.nama_barang}</div>
                                            <div className="mt-0.5 text-xs text-muted-foreground">
                                                Kontrak: {kontrakLabel(item.kode_barang_kontrak)}
                                                {barangVendor && ` — ${barangVendor.status_barang}`}
                                            </div>
                                        </td>
                                        <td className="px-3 py-2 text-sm text-muted-foreground">{item.satuan}</td>
                                        <td className="px-3 py-2 text-right text-sm tabular-nums">
                                            {item.qty_permintaan}
                                        </td>
                                        <td className="px-3 py-2 text-right text-sm font-medium tabular-nums">
                                            {item.qty_kirim}
                                            {sisa > 0 && (
                                                <span className="ml-1 text-[10px] text-muted-foreground">
                                                    (sisa {sisa})
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-muted-foreground">
                                            {item.keterangan || '-'}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </DetailModal>
        </>
    );
}
