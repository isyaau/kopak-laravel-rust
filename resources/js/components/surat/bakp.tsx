import { formatDateShort, formatRupiah } from '@/lib/utils';
import { namaBulan, periodeRomawi } from '@/lib/periode';
import type { TagihanRekap } from './tagihan';

export interface BakpInfo {
    nomor: string;
    tanggal: string;
    no_sp_po: string;
    adendum: string;
    mulai: string;
    selesai: string;
}

function isi(nilai: string) {
    return nilai.trim() ? nilai : '\u00A0';
}

/** Bagian nomor yang ditulis tangan: spasi panjang bila tidak diisi. */
function tulisTangan(nilai: string, lebar: number) {
    return nilai.trim() ? nilai.trim() : '\u00A0'.repeat(lebar);
}

function formatTanggal(nilai: string) {
    return nilai.trim() ? formatDateShort(nilai) : '\u00A0';
}

function PekerjaanKolom({ judul, rekap }: { judul: string; rekap: TagihanRekap }) {
    const { periode } = rekap;
    const permintaan =
        periode.periode === 3
            ? `${namaBulan(periode.bulan)} ${periode.tahun}`
            : `${namaBulan(periode.bulan)} Ke ${periodeRomawi(periode.periode)} ${periode.tahun}`;

    return (
        <div>
            <div>{judul}</div>
            <div className="bakp-item">
                <span className="bakp-item-no">1.</span>
                <span>
                    Pengadaan Barang ATK
                    <br />
                    Permintaan Bulan {permintaan}
                </span>
            </div>
            <div className="bakp-gap" />
            <div className="bakp-grand">Grand Total {formatRupiah(rekap.total)}</div>
            <div className="bakp-gap" />
            <div className="bakp-gap" />
            <div>* Dengan daftar dan harga barang terlampir.</div>
        </div>
    );
}

/** Badan dokumen Berita Acara Kemajuan Pekerjaan (BAKP). */
export function BakpSheet({ rekap, bakp }: { rekap: TagihanRekap; bakp: BakpInfo }) {
    const { periode } = rekap;

    // Nomor BAKP dan bulan ditulis tangan pada cetakan; tahun mengikuti periode.
    const nomor = `${tulisTangan(bakp.nomor, 16)}/BAKP/KOP/${tulisTangan('', 10)}/${periode.tahun}`;

    const kiri: Array<[string, string]> = [
        ['Nomor', isi(nomor)],
        ['Tanggal', formatTanggal(bakp.tanggal)],
        ['Pekerjaan', 'Jasa Pengadaan Barang ATK'],
        ['Pelaksana', 'KOPINKA'],
    ];
    const kanan: Array<[string, string]> = [
        ['No. SP/ PO', isi(bakp.no_sp_po)],
        ['Adendum No', isi(bakp.adendum)],
        ['Tanggal Dimulai', formatTanggal(bakp.mulai)],
        ['Tanggal Selesai', formatTanggal(bakp.selesai)],
        ['User', 'PT. INKA (Persero)'],
    ];

    return (
        <>
            {/* ====== Judul dokumen (rata tengah) ====== */}
            <div className="bakp-head">
                <div className="bakp-title">BERITA ACARA KEMAJUAN PEKERJAAN</div>
                <div className="bakp-subtitle">( B A K P )</div>
            </div>

            {/* ====== Dua kotak metadata sejajar ====== */}
            <div className="bakp-meta">
                <div className="bakp-box">
                    {kiri.map(([label, value]) => (
                        <div key={label} className="bakp-row">
                            <span className="lbl">{label}</span>
                            <span className="sep">:</span>
                            <span className="val">{value}</span>
                        </div>
                    ))}
                </div>
                <div className="bakp-box">
                    {kanan.map(([label, value]) => (
                        <div key={label} className="bakp-row">
                            <span className="lbl">{label}</span>
                            <span className="sep">:</span>
                            <span className="val">{value}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ====== Kalimat pengantar & tabel 2 kolom pengawas ====== */}
            <div className="bakp-intro">Tahap Pekerjaan yang telah diselesaikan :</div>
            <table className="bakp-table">
                <thead>
                    <tr>
                        <th>Diisi oleh Pengawas Intern</th>
                        <th>Diisi oleh Pengawas Ekstern</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td className="left">
                            <PekerjaanKolom judul="Rincian pekerjaan sebagai berikut :" rekap={rekap} />
                        </td>
                        <td className="left">
                            <PekerjaanKolom judul="Rincian pekerjaan tersebut :" rekap={rekap} />
                        </td>
                    </tr>
                </tbody>
            </table>

            {/* ====== Tanda tangan: Mengetahui & Dibuat (intern) + Mengetahui (ekstern) ====== */}
            <table className="bakp-sign">
                <colgroup>
                    <col style={{ width: '25%' }} />
                    <col style={{ width: '25%' }} />
                    <col style={{ width: '50%' }} />
                </colgroup>
                <tbody>
                    <tr>
                        <td>
                            <div className="bakp-sign-top">Mengetahui</div>
                            <div className="bakp-sign-space" />
                            <div className="bakp-sign-name">Endah Romayanti</div>
                            <div className="bakp-sign-role">M. Adm &amp; Keuangan Kopinka</div>
                        </td>
                        <td>
                            <div className="bakp-sign-top">Dibuat</div>
                            <div className="bakp-sign-space" />
                            <div className="bakp-sign-name">Fikry Augusta P</div>
                            <div className="bakp-sign-role">Staf Logistik Kopinka</div>
                        </td>
                        <td>
                            <div className="bakp-sign-top">Mengetahui</div>
                            <div className="bakp-sign-space" />
                            <div className="bakp-sign-name">Muhammad Advin Hidayat</div>
                            <div className="bakp-sign-role">M. General Services PT. INKA</div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </>
    );
}
