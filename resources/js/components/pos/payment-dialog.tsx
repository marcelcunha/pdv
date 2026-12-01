import { Banknote, CreditCard, QrCode, Trash2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { MoneyInput } from '@/components/money-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { money, paymentMethodLabels } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PaymentMethod } from '@/types';

export type PaymentRow = { method: PaymentMethod; value: number };

export type ResolvedPayment = {
    method: PaymentMethod;
    amount: number;
    received?: number;
};

const icons: Record<PaymentMethod, typeof Wallet> = {
    cash: Banknote,
    pix: QrCode,
    credit: CreditCard,
    debit: Wallet,
};

/**
 * Apply payment rows to the total in order. For cash, `value` is what the
 * customer handed over; only up to the remaining balance is applied and the
 * rest becomes change. Other methods cannot exceed the remaining balance.
 */
export function resolvePayments(rows: PaymentRow[], total: number) {
    let remaining = total;
    let change = 0;
    let overpaid = false;

    const payments: ResolvedPayment[] = rows
        .filter((row) => row.value > 0)
        .map((row) => {
            if (row.method === 'cash') {
                const amount = Math.min(row.value, remaining);
                remaining -= amount;
                change += row.value - amount;

                return { method: row.method, amount, received: row.value };
            }

            if (row.value > remaining) {
                overpaid = true;
            }

            remaining -= row.value;

            return { method: row.method, amount: row.value };
        });

    return {
        payments: payments.filter((p) => p.amount > 0),
        remaining,
        change,
        overpaid,
    };
}

export function PaymentDialog({
    open,
    onOpenChange,
    total,
    processing,
    onConfirm,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    total: number;
    processing: boolean;
    onConfirm: (payments: ResolvedPayment[]) => void;
}) {
    const [rows, setRows] = useState<PaymentRow[]>([]);
    const { payments, remaining, change, overpaid } = resolvePayments(
        rows,
        total,
    );
    const canConfirm = remaining === 0 && !overpaid && !processing;

    const addRow = (method: PaymentMethod) =>
        setRows((current) => [
            ...current,
            { method, value: Math.max(remaining, 0) },
        ]);

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                onOpenChange(value);

                if (!value) {
                    setRows([]);
                }
            }}
        >
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Pagamento</DialogTitle>
                    <DialogDescription>
                        Total da venda:{' '}
                        <strong className="text-foreground tabular-nums">
                            {money(total)}
                        </strong>
                        . Combine quantas formas precisar.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(Object.keys(paymentMethodLabels) as PaymentMethod[]).map(
                        (method) => {
                            const Icon = icons[method];

                            return (
                                <Button
                                    key={method}
                                    type="button"
                                    variant="outline"
                                    className="h-16 flex-col gap-1 text-xs"
                                    disabled={remaining <= 0}
                                    onClick={() => addRow(method)}
                                >
                                    <Icon className="size-5" />
                                    {paymentMethodLabels[method]
                                        .replace('Cartão de ', '')
                                        .replace(/^./, (c) => c.toUpperCase())}
                                </Button>
                            );
                        },
                    )}
                </div>

                {rows.length > 0 && (
                    <div className="space-y-2">
                        {rows.map((row, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <span className="w-40 text-sm">
                                    {paymentMethodLabels[row.method]}
                                    {row.method === 'cash' && (
                                        <span className="block text-xs text-muted-foreground">
                                            valor recebido
                                        </span>
                                    )}
                                </span>
                                <MoneyInput
                                    autoFocus={i === rows.length - 1}
                                    value={row.value}
                                    onValueChange={(value) =>
                                        setRows((current) =>
                                            current.map((r, j) =>
                                                j === i ? { ...r, value } : r,
                                            ),
                                        )
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && canConfirm) {
                                            e.preventDefault();
                                            onConfirm(payments);
                                        }
                                    }}
                                />
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    onClick={() =>
                                        setRows((current) =>
                                            current.filter((_, j) => j !== i),
                                        )
                                    }
                                >
                                    <Trash2 />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                <dl className="grid grid-cols-2 gap-1 rounded-md bg-muted p-3 text-sm tabular-nums">
                    <dt>Restante</dt>
                    <dd
                        className={cn(
                            'text-right font-semibold',
                            remaining > 0 &&
                                'text-amber-600 dark:text-amber-400',
                        )}
                    >
                        {money(Math.max(remaining, 0))}
                    </dd>
                    <dt>Troco</dt>
                    <dd className="text-right text-lg font-semibold">
                        {money(change)}
                    </dd>
                </dl>

                {overpaid && (
                    <p className="text-sm text-destructive">
                        Pix e cartão não podem ultrapassar o valor restante.
                        Troco só é possível em dinheiro.
                    </p>
                )}

                <DialogFooter>
                    <Button
                        size="lg"
                        className="w-full"
                        disabled={!canConfirm}
                        onClick={() => onConfirm(payments)}
                    >
                        {processing ? 'Finalizando…' : 'Confirmar venda'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
