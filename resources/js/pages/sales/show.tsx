import { Head, Link, useForm } from '@inertiajs/react';
import { Ban, Printer, ShoppingCart, Undo2 } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { PageContainer, PageHeader } from '@/components/page-header';
import { SaleStatusBadge } from '@/components/sale-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    formatCpf,
    formatDateTime,
    money,
    paymentMethodLabels,
} from '@/lib/format';
import customers from '@/routes/customers';
import pos from '@/routes/pos';
import salesRoutes, { returnMethod } from '@/routes/sales';
import type { Sale, SaleItem, SalePayment } from '@/types';

type FullSale = Sale & { items: SaleItem[]; payments: SalePayment[] };

function CancelDialog({ sale }: { sale: FullSale }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ reason: '' });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="destructive">
                    <Ban /> Cancelar venda
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Cancelar venda #{sale.number}?</DialogTitle>
                    <DialogDescription>
                        Todos os itens ainda não devolvidos voltam ao estoque.
                        Esta ação não pode ser desfeita.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(salesRoutes.cancel(sale.id).url, {
                            preserveScroll: true,
                            onSuccess: () => setOpen(false),
                        });
                    }}
                >
                    <div className="grid gap-2">
                        <Label htmlFor="reason">Motivo</Label>
                        <Input
                            id="reason"
                            value={form.data.reason}
                            onChange={(e) =>
                                form.setData('reason', e.target.value)
                            }
                            placeholder="Ex.: cliente desistiu da compra"
                        />
                        <InputError
                            message={
                                form.errors.reason ??
                                (form.errors as Record<string, string>).sale
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setOpen(false)}
                        >
                            Voltar
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={form.processing}
                        >
                            Confirmar cancelamento
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ReturnDialog({ sale }: { sale: FullSale }) {
    const [open, setOpen] = useState(false);
    const returnable = sale.items.filter(
        (item) => item.quantity - item.returned_quantity > 0,
    );
    const form = useForm({
        items: returnable.map((item) => ({
            sale_item_id: item.id,
            quantity: 0,
        })),
        notes: '',
    });
    const errors = form.errors as Record<string, string>;

    const refund = returnable.reduce((sum, item, i) => {
        const qty = form.data.items[i]?.quantity ?? 0;

        return sum + Math.floor((item.total * qty) / item.quantity);
    }, 0);

    if (returnable.length === 0) {
        return null;
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);

                if (!value) {
                    form.reset();
                    form.clearErrors();
                }
            }}
        >
            <DialogTrigger asChild>
                <Button variant="outline">
                    <Undo2 /> Devolução
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Devolução de itens</DialogTitle>
                    <DialogDescription>
                        Informe quantas unidades de cada item estão voltando.
                        Elas retornam ao estoque.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(returnMethod(sale.id).url, {
                            preserveScroll: true,
                            onSuccess: () => {
                                setOpen(false);
                                form.reset();
                            },
                        });
                    }}
                >
                    <div className="space-y-3">
                        {returnable.map((item, i) => {
                            const max = item.quantity - item.returned_quantity;

                            return (
                                <div key={item.id}>
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1 text-sm">
                                            <div className="font-medium">
                                                {item.product_name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                Pode devolver até {max}
                                            </div>
                                        </div>
                                        <Input
                                            type="number"
                                            className="w-20"
                                            min={0}
                                            max={max}
                                            value={form.data.items[i].quantity}
                                            onChange={(e) =>
                                                form.setData(
                                                    'items',
                                                    form.data.items.map(
                                                        (row, j) =>
                                                            j === i
                                                                ? {
                                                                      ...row,
                                                                      quantity:
                                                                          Math.min(
                                                                              max,
                                                                              Math.max(
                                                                                  0,
                                                                                  Number(
                                                                                      e
                                                                                          .target
                                                                                          .value,
                                                                                  ),
                                                                              ),
                                                                          ),
                                                                  }
                                                                : row,
                                                    ),
                                                )
                                            }
                                        />
                                    </div>
                                    <InputError
                                        message={errors[`items.${i}.quantity`]}
                                    />
                                </div>
                            );
                        })}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="notes">Observação</Label>
                        <Input
                            id="notes"
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="Ex.: troca por outro tamanho"
                        />
                    </div>
                    <InputError message={errors.items} />
                    <p className="text-sm">
                        Valor correspondente:{' '}
                        <strong className="tabular-nums">
                            {money(refund)}
                        </strong>
                    </p>
                    <DialogFooter>
                        <Button disabled={form.processing || refund === 0}>
                            Registrar devolução
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function SaleShow({ sale }: { sale: FullSale }) {
    const cancelled = sale.status === 'cancelled';
    const totalChange = sale.payments.reduce(
        (sum, p) => sum + (p.change ?? 0),
        0,
    );
    const returnedValue = sale.items.reduce(
        (sum, item) =>
            sum +
            Math.floor((item.total * item.returned_quantity) / item.quantity),
        0,
    );

    return (
        <>
            <Head title={`Venda #${sale.number}`} />
            <PageContainer>
                <PageHeader
                    title={`Venda #${sale.number}`}
                    description={`${formatDateTime(sale.created_at)} · ${sale.user?.name ?? ''}`}
                    actions={
                        <>
                            <Button
                                variant="outline"
                                onClick={() => window.print()}
                            >
                                <Printer /> Imprimir
                            </Button>
                            {!cancelled && <ReturnDialog sale={sale} />}
                            {!cancelled && <CancelDialog sale={sale} />}
                            <Button asChild>
                                <Link href={pos.index()}>
                                    <ShoppingCart /> Nova venda
                                </Link>
                            </Button>
                        </>
                    }
                />

                {cancelled && (
                    <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm">
                        <strong>Venda cancelada</strong> em{' '}
                        {formatDateTime(sale.cancelled_at)}
                        {sale.cancel_reason && ` — ${sale.cancel_reason}`}
                    </div>
                )}

                <Card className="print-area max-w-3xl">
                    <CardContent className="space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <div className="text-lg font-semibold">
                                    Cupom não fiscal
                                </div>
                                <div className="font-mono text-sm">
                                    Venda #{sale.number}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    {formatDateTime(sale.created_at)}
                                </div>
                            </div>
                            <SaleStatusBadge status={sale.status} />
                        </div>

                        <div className="text-sm">
                            <span className="text-muted-foreground">
                                Cliente:{' '}
                            </span>
                            {sale.customer ? (
                                <Link
                                    href={customers.show(sale.customer.id)}
                                    className="hover:underline"
                                >
                                    {sale.customer.name}
                                    {sale.customer.cpf &&
                                        ` · CPF ${formatCpf(sale.customer.cpf)}`}
                                </Link>
                            ) : (
                                'Consumidor'
                            )}
                        </div>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Item</TableHead>
                                    <TableHead className="text-right">
                                        Qtd.
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Unit.
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Desc.
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Total
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sale.items.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="whitespace-normal">
                                            {item.product_name}
                                            {item.returned_quantity > 0 && (
                                                <div className="text-xs text-amber-600 dark:text-amber-400">
                                                    {item.returned_quantity}{' '}
                                                    devolvido(s)
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {item.quantity}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {money(item.unit_price)}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {item.discount
                                                ? `-${money(item.discount)}`
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {money(item.total)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        <Separator />

                        <dl className="ml-auto grid max-w-xs grid-cols-2 gap-1 text-sm tabular-nums">
                            <dt className="text-muted-foreground">Subtotal</dt>
                            <dd className="text-right">
                                {money(sale.subtotal)}
                            </dd>
                            {sale.discount > 0 && (
                                <>
                                    <dt className="text-muted-foreground">
                                        Desconto
                                    </dt>
                                    <dd className="text-right">
                                        -{money(sale.discount)}
                                    </dd>
                                </>
                            )}
                            <dt className="text-base font-semibold">Total</dt>
                            <dd className="text-right text-base font-semibold">
                                {money(sale.total)}
                            </dd>
                            {sale.payments.map((p) => (
                                <div
                                    key={p.id}
                                    className="col-span-2 grid grid-cols-2"
                                >
                                    <dt className="text-muted-foreground">
                                        {paymentMethodLabels[p.method]}
                                        {p.method === 'cash' &&
                                            p.received !== null &&
                                            p.received !== p.amount &&
                                            ` (recebido ${money(p.received)})`}
                                    </dt>
                                    <dd className="text-right">
                                        {money(p.amount)}
                                    </dd>
                                </div>
                            ))}
                            {totalChange > 0 && (
                                <>
                                    <dt className="text-muted-foreground">
                                        Troco
                                    </dt>
                                    <dd className="text-right">
                                        {money(totalChange)}
                                    </dd>
                                </>
                            )}
                            {returnedValue > 0 && (
                                <>
                                    <dt className="text-amber-600 dark:text-amber-400">
                                        Devolvido
                                    </dt>
                                    <dd className="text-right text-amber-600 dark:text-amber-400">
                                        -{money(returnedValue)}
                                    </dd>
                                </>
                            )}
                        </dl>
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}

SaleShow.layout = {
    breadcrumbs: [{ title: 'Vendas', href: salesRoutes.index() }],
};
