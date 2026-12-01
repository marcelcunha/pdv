import { UserPlus, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CustomerFields } from '@/components/customer-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatCpf } from '@/lib/format';
import { http, HttpError } from '@/lib/http';
import customers from '@/routes/customers';
import type { Customer } from '@/types';

export type PickedCustomer = Pick<Customer, 'id' | 'name' | 'cpf' | 'phone'>;

export function CustomerPicker({
    value,
    onChange,
}: {
    value: PickedCustomer | null;
    onChange: (customer: PickedCustomer | null) => void;
}) {
    const [open, setOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [term, setTerm] = useState('');
    const [results, setResults] = useState<PickedCustomer[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open || creating) {
            return;
        }

        const timer = setTimeout(() => {
            http<PickedCustomer[]>(customers.search({ query: { q: term } }).url)
                .then(setResults)
                .catch(() => {});
        }, 200);

        return () => clearTimeout(timer);
    }, [term, open, creating]);

    const pick = (customer: PickedCustomer) => {
        onChange(customer);
        setOpen(false);
        setCreating(false);
        setTerm('');
    };

    const create = async (form: HTMLFormElement) => {
        setSaving(true);
        setErrors({});

        try {
            const data = Object.fromEntries(new FormData(form));
            pick(
                await http<PickedCustomer>(customers.store().url, {
                    method: 'POST',
                    body: data,
                }),
            );
        } catch (e) {
            if (e instanceof HttpError && e.body.errors) {
                setErrors(
                    Object.fromEntries(
                        Object.entries(e.body.errors).map(([k, v]) => [
                            k,
                            v[0],
                        ]),
                    ),
                );
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            {value ? (
                <div className="flex items-center justify-between gap-2 rounded-md border p-3">
                    <div className="flex items-center gap-2 text-sm">
                        <UserRound className="size-4 text-muted-foreground" />
                        <div>
                            <div className="font-medium">{value.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {[formatCpf(value.cpf), value.phone]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </div>
                        </div>
                    </div>
                    <Button
                        size="icon"
                        variant="ghost"
                        title="Remover cliente"
                        onClick={() => onChange(null)}
                    >
                        <X />
                    </Button>
                </div>
            ) : (
                <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setOpen(true)}
                >
                    <UserRound /> Identificar cliente (opcional)
                </Button>
            )}

            <Dialog
                open={open}
                onOpenChange={(v) => {
                    setOpen(v);
                    setCreating(false);
                    setErrors({});
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {creating
                                ? 'Cadastro rápido'
                                : 'Selecionar cliente'}
                        </DialogTitle>
                        <DialogDescription>
                            {creating
                                ? 'Os demais dados podem ser completados depois.'
                                : 'Busque por nome, CPF ou telefone.'}
                        </DialogDescription>
                    </DialogHeader>

                    {creating ? (
                        <form
                            className="grid gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void create(e.currentTarget);
                            }}
                        >
                            <CustomerFields errors={errors} withNotes={false} />
                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setCreating(false)}
                                >
                                    Voltar
                                </Button>
                                <Button disabled={saving}>Cadastrar</Button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-3">
                            <Input
                                autoFocus
                                placeholder="Buscar cliente…"
                                value={term}
                                onChange={(e) => setTerm(e.target.value)}
                            />
                            <ul className="max-h-72 space-y-1 overflow-y-auto">
                                {results.map((c) => (
                                    <li key={c.id}>
                                        <button
                                            type="button"
                                            className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                                            onClick={() => pick(c)}
                                        >
                                            <div className="font-medium">
                                                {c.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {[formatCpf(c.cpf), c.phone]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </div>
                                        </button>
                                    </li>
                                ))}
                                {results.length === 0 && (
                                    <li className="px-3 py-2 text-sm text-muted-foreground">
                                        Nenhum cliente encontrado.
                                    </li>
                                )}
                            </ul>
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => setCreating(true)}
                            >
                                <UserPlus /> Cadastrar novo cliente
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
