import { Building2, Contact, FileSignature, SlidersHorizontal, type LucideIcon } from 'lucide-react';

export type SettingInputType = 'text' | 'textarea' | 'email' | 'tel' | 'number';

export interface SettingMeta {
    label: string;
    description: string;
    group: string;
    type: SettingInputType;
    placeholder?: string;
}

export const SETTING_GROUP_ORDER = ['Identitas Instansi', 'Kontak & Alamat', 'Dokumen', 'Lainnya'] as const;

export const SETTING_GROUP_META: Record<string, { icon: LucideIcon; description: string }> = {
    'Identitas Instansi': {
        icon: Building2,
        description: 'Identitas resmi yang dipakai pada kop dan dokumen.',
    },
    'Kontak & Alamat': {
        icon: Contact,
        description: 'Informasi kontak yang ditampilkan pada surat.',
    },
    Dokumen: {
        icon: FileSignature,
        description: 'Penandatangan dan nilai bawaan dokumen pengadaan.',
    },
    Lainnya: {
        icon: SlidersHorizontal,
        description: 'Pengaturan tambahan di luar kelompok utama.',
    },
};

const SETTINGS_META: Record<string, SettingMeta> = {
    nama_instansi: {
        label: 'Nama Instansi',
        description: 'Nama instansi lengkap yang tercetak pada kop dokumen resmi.',
        group: 'Identitas Instansi',
        type: 'text',
        placeholder: 'Koperasi Jasa Pegawai Industri Kereta Api',
    },
    nama_koperasi: {
        label: 'Nama Koperasi',
        description: 'Nama singkat koperasi untuk tampilan aplikasi.',
        group: 'Identitas Instansi',
        type: 'text',
        placeholder: 'KOPINKA',
    },
    badan_hukum: {
        label: 'Badan Hukum',
        description: 'Nomor badan hukum koperasi.',
        group: 'Identitas Instansi',
        type: 'text',
        placeholder: 'AHU-0000000.AH.01.01.TAHUN 2026',
    },
    npwp: {
        label: 'NPWP',
        description: 'Nomor pokok wajib pajak instansi.',
        group: 'Identitas Instansi',
        type: 'text',
        placeholder: '00.000.000.0-000.000',
    },
    alamat: {
        label: 'Alamat',
        description: 'Alamat kantor yang ditampilkan pada dokumen.',
        group: 'Kontak & Alamat',
        type: 'textarea',
        placeholder: 'Jl. Pahlawan No. 1 Madiun',
    },
    kota: {
        label: 'Kota',
        description: 'Kota untuk penandatanganan dokumen.',
        group: 'Kontak & Alamat',
        type: 'text',
        placeholder: 'Madiun',
    },
    telepon: {
        label: 'Telepon',
        description: 'Nomor telepon kantor.',
        group: 'Kontak & Alamat',
        type: 'tel',
        placeholder: '0351-123456',
    },
    email: {
        label: 'Email',
        description: 'Email resmi instansi.',
        group: 'Kontak & Alamat',
        type: 'email',
        placeholder: 'admin@kopin.id',
    },
    website: {
        label: 'Website',
        description: 'Alamat website instansi.',
        group: 'Kontak & Alamat',
        type: 'text',
        placeholder: 'https://kopin.id',
    },
    kepala_koperasi: {
        label: 'Kepala Koperasi',
        description: 'Nama penandatangan dokumen sebagai "Mengetahui".',
        group: 'Dokumen',
        type: 'text',
        placeholder: 'Endah Romayanti',
    },
    staff_pengadaan: {
        label: 'Staf Pengadaan',
        description: 'Nama penandatangan dokumen sebagai "Dibuat".',
        group: 'Dokumen',
        type: 'text',
        placeholder: 'Fikry Augusta P',
    },
    ppn_default: {
        label: 'PPN Default (%)',
        description: 'Persentase PPN bawaan saat membuat pembelian.',
        group: 'Dokumen',
        type: 'number',
        placeholder: '11',
    },
};

export function settingMeta(key: string): SettingMeta {
    return (
        SETTINGS_META[key] ?? {
            label: key,
            description: 'Pengaturan tambahan.',
            group: 'Lainnya',
            type: 'text',
        }
    );
}
