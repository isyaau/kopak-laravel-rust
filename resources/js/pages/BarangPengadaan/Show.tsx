import React, { useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DetailModal } from '@/components/layout/detail-modal';
import { PrintModal, SuratContent, SuratMeta, SuratSignature } from '@/components/layout/print-modal';
import { formatRupiah, formatDateShort } from '@/lib/utils';

interface BarangPengadaan {
    id: number;
    kode_barang: string;
    id_kategori: number;
    id_spk: number | null;
    jenis_barang: string;
    nama_barang: string;
    satuan: string;
    harga_kontrak: number;
    harga_max_pengadaan: number;
}

interface Kategori {
    id: number;
    nama_kategori: string;
}

interface Spk {
    id: number;
    no_spk: string;
}

interface Props {
    barang_pengadaan: BarangPengadaan;
    kategori: Kategori[];
    spk: Spk[];
}

export default function Show({ barang_pengadaan, kategori, spk }: Props) {
    const { url } = usePage();
    const printRequested =
        url
            .split('?')[1]
            ?.split('&')
            .some((pair) => pair === 'print=1') ?? false;
    const [showPrint, setShowPrint] = useState(printRequested);

    const kategoriName = kategori.find((item) => item.id === barang_pengadaan.id_kategori)?.nama_kategori ?? '-';
    const spkNumber = spk.find((item) => item.id === barang_pengadaan.id_spk)?.no_spk ?? '-';

    const fields = [
        { label: 'Kode Barang', value: barang_pengadaan.kode_barang },
        { label: 'Nama Barang', value: barang_pengadaan.nama_barang },
        { label: 'Kategori', value: kategoriName },
        { label: 'SPK', value: spkNumber },
        { label: 'Jenis Barang', value: barang_pengadaan.jenis_barang },
        { label: 'Satuan', value: barang_pengadaan.satuan },
        { label: 'Harga Kontrak', value: formatRupiah(barang_pengadaan.harga_kontrak) },
        { label: 'Harga Max Pengadaan', value: formatRupiah(barang_pengadaan.harga_max_pengadaan) },
    ];

    const today = formatDateShort(new Date().toISOString());

    return (
        <>
            <Head title={`Barang Pengadaan: ${barang_pengadaan.nama_barang}`} />
            <DetailModal title="Detail Barang Pengadaan" editHref={`/barang-pengadaan/${barang_pengadaan.id}/edit`}>
                <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                        Cetak Surat Perintah Pengadaan untuk barang ini.
                    </span>
                    <Button size="sm" variant="outline" onClick={() => setShowPrint(true)}>
                        <Printer />
                        Cetak Surat PO
                    </Button>
                </div>

                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {fields.map((field) => (
                        <div key={field.label} className="rounded-lg border bg-card px-4 py-3">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {field.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{field.value}</dd>
                        </div>
                    ))}
                </dl>

                {showPrint && (
                    <PrintModal
                        title="Surat Perintah Pengadaan (PO)"
                        description={`Surat untuk pengadaan ${barang_pengadaan.nama_barang}.`}
                        onOpenChange={setShowPrint}
                    >
                        <p className="surat-title">Surat Perintah Pengadaan</p>
                        <SuratMeta
                            items={[
                                { label: 'No. Dokumen', value: `PO/${barang_pengadaan.kode_barang}` },
                                { label: 'Tanggal', value: today },
                            ]}
                        />

                        <SuratContent>
                            <div className="mb-3 text-[11px] leading-relaxed">
                                Dengan ini diberikan surat perintah untuk melakukan pengadaan barang sebagai berikut:
                            </div>

                            <table className="surat-table">
                                <thead>
                                    <tr>
                                        <th>Kode</th>
                                        <th>Nama Barang</th>
                                        <th>Kategori</th>
                                        <th>SPK</th>
                                        <th>Jenis</th>
                                        <th>Satuan</th>
                                        <th className="num">Harga Kontrak</th>
                                        <th className="num">Harga Maks.</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>{barang_pengadaan.kode_barang}</td>
                                        <td>{barang_pengadaan.nama_barang}</td>
                                        <td>{kategoriName}</td>
                                        <td>{spkNumber}</td>
                                        <td>{barang_pengadaan.jenis_barang}</td>
                                        <td>{barang_pengadaan.satuan}</td>
                                        <td className="num tabular-nums">
                                            {formatRupiah(barang_pengadaan.harga_kontrak)}
                                        </td>
                                        <td className="num tabular-nums">
                                            {formatRupiah(barang_pengadaan.harga_max_pengadaan)}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </SuratContent>

                        <div className="surat-keep">
                            <div className="mt-3 text-[11px] leading-relaxed">
                                Barang tersebut akan diproses sesuai kontrak pengadaan dan tidak boleh melampaui harga
                                maksimal yang tercantum di atas.
                            </div>
                            <SuratSignature place="Madiun" date={today} />
                        </div>
                    </PrintModal>
                )}
            </DetailModal>
        </>
    );
}
