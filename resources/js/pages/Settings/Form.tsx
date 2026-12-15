import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';

import { settingMeta } from '@/lib/settings';
import { FormModal } from '@/components/layout/form-modal';
import { Button } from '@/components/ui/button';

interface Setting {
    id: number;
    key: string;
    value: string;
}

interface Props {
    settings: Setting;
}

export default function Form({ settings }: Props) {
    const meta = settingMeta(settings.key);
    const { data, setData, put, processing, errors } = useForm<{ value: string }>({
        value: settings.value ?? '',
    });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        put(`/settings/${settings.id}`);
    };

    const inputClass =
        'w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

    return (
        <FormModal
            footer={
                <>
                    <Button type="submit" form="form-modal-form" disabled={processing}>
                        {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => router.get('/settings')}>
                        Batal
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <Head title={`Edit ${meta.label}`} />

                <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-sm font-medium">{meta.label}</p>
                    <p className="text-xs text-muted-foreground">{meta.description}</p>
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">key: {settings.key}</p>
                </div>

                <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="setting-value" className="block text-sm font-medium">
                            Nilai
                        </label>
                        {meta.type === 'textarea' ? (
                            <textarea
                                id="setting-value"
                                value={data.value}
                                onChange={(event) => setData('value', event.target.value)}
                                className={inputClass}
                                rows={5}
                                placeholder={meta.placeholder}
                                required
                            />
                        ) : (
                            <input
                                id="setting-value"
                                type={meta.type}
                                value={data.value}
                                onChange={(event) => setData('value', event.target.value)}
                                className={inputClass}
                                placeholder={meta.placeholder}
                                required
                            />
                        )}
                        {errors.value && <p className="text-xs text-destructive">{errors.value}</p>}
                    </div>
                </form>
            </div>
        </FormModal>
    );
}
