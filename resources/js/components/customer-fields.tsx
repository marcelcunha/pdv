import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatCpf } from '@/lib/format';
import type { Customer } from '@/types';

export function CustomerFields({
    customer,
    errors,
    withNotes = true,
}: {
    customer?: Customer | null;
    errors: Partial<Record<string, string>>;
    withNotes?: boolean;
}) {
    return (
        <>
            <div className="grid gap-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                    id="name"
                    name="name"
                    defaultValue={customer?.name}
                    required
                    autoFocus
                />
                <InputError message={errors.name} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="cpf">CPF</Label>
                    <Input
                        id="cpf"
                        name="cpf"
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        defaultValue={formatCpf(customer?.cpf)}
                    />
                    <InputError message={errors.cpf} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="phone">Telefone</Label>
                    <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="(00) 90000-0000"
                        defaultValue={customer?.phone ?? ''}
                    />
                    <InputError message={errors.phone} />
                </div>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    defaultValue={customer?.email ?? ''}
                />
                <InputError message={errors.email} />
            </div>
            {withNotes && (
                <div className="grid gap-2">
                    <Label htmlFor="notes">Observações</Label>
                    <Textarea
                        id="notes"
                        name="notes"
                        defaultValue={customer?.notes ?? ''}
                        placeholder="Preferências, tamanhos, aniversário…"
                    />
                    <InputError message={errors.notes} />
                </div>
            )}
        </>
    );
}
