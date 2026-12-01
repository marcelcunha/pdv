import { Head, router } from '@inertiajs/react';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { MoneyInput } from '@/components/money-input';
import type { PickedCustomer } from '@/components/pos/customer-picker';
import { CustomerPicker } from '@/components/pos/customer-picker';
import type { ResolvedPayment } from '@/components/pos/payment-dialog';
import { PaymentDialog } from '@/components/pos/payment-dialog';
import { ProductSearch } from '@/components/pos/product-search';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';
import pos from '@/routes/pos';
import sales from '@/routes/sales';
import type { PosProduct } from '@/types';

type CartItem = {
    product: PosProduct;
    quantity: number;
    discount: number;
};

export default function PosIndex() {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [saleDiscount, setSaleDiscount] = useState(0);
    const [customer, setCustomer] = useState<PickedCustomer | null>(null);
    const [paying, setPaying] = useState(false);
    const [processing, setProcessing] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);

    const subtotal = cart.reduce(
        (sum, item) =>
            sum +
            Math.max(
                item.product.sale_price * item.quantity - item.discount,
                0,
            ),
        0,
    );
    const total = Math.max(subtotal - saleDiscount, 0);
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const stockProblem = cart.some(
        (item) => item.quantity > item.product.stock,
    );
    const discountProblem =
        saleDiscount > subtotal ||
        cart.some(
            (item) => item.discount > item.product.sale_price * item.quantity,
        );
    const canPay = cart.length > 0 && !stockProblem && !discountProblem;

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'F2' && canPay) {
                e.preventDefault();
                setPaying(true);
            } else if (e.key === 'F4') {
                e.preventDefault();
                searchRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [canPay]);

    const addProduct = (product: PosProduct) => {
        if (product.stock <= 0) {
            toast.warning(`"${product.name}" está sem estoque.`);
        }

        setCart((current) => {
            const existing = current.find((i) => i.product.id === product.id);

            if (existing) {
                return current.map((i) =>
                    i.product.id === product.id
                        ? { ...i, product, quantity: i.quantity + 1 }
                        : i,
                );
            }

            return [...current, { product, quantity: 1, discount: 0 }];
        });
    };

    const updateItem = (id: number, patch: Partial<CartItem>) =>
        setCart((current) =>
            current.map((i) => (i.product.id === id ? { ...i, ...patch } : i)),
        );

    const removeItem = (id: number) =>
        setCart((current) => current.filter((i) => i.product.id !== id));

    const clear = () => {
        setCart([]);
        setSaleDiscount(0);
        setCustomer(null);
        searchRef.current?.focus();
    };

    const finish = (payments: ResolvedPayment[]) => {
        router.post(
            sales.store().url,
            {
                customer_id: customer?.id ?? null,
                discount: saleDiscount,
                items: cart.map((i) => ({
                    product_id: i.product.id,
                    quantity: i.quantity,
                    discount: i.discount,
                })),
                payments,
            },
            {
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onError: (errors) => {
                    const first = Object.values(errors)[0];
                    toast.error(first ?? 'Não foi possível finalizar a venda.');
                    setPaying(false);
                },
            },
        );
    };

    return (
        <>
            <Head title="PDV" />
            <div className="grid h-full flex-1 gap-4 p-4 lg:grid-cols-[1fr_380px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <ProductSearch onSelect={addProduct} inputRef={searchRef} />

                    <Card className="flex-1 gap-0 py-0">
                        {cart.length === 0 ? (
                            <div className="flex h-full min-h-64 flex-col items-center justify-center gap-2 text-muted-foreground">
                                <ShoppingCart className="size-10" />
                                <p>Nenhum item na venda.</p>
                                <p className="text-xs">
                                    F4 busca produto · F2 finaliza
                                </p>
                            </div>
                        ) : (
                            <ul className="divide-y">
                                {cart.map((item) => {
                                    const gross =
                                        item.product.sale_price * item.quantity;
                                    const noStock =
                                        item.quantity > item.product.stock;

                                    return (
                                        <li
                                            key={item.product.id}
                                            className="flex flex-wrap items-center gap-3 p-3"
                                        >
                                            <div className="min-w-48 flex-1">
                                                <div className="font-medium">
                                                    {item.product.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    <span className="font-mono">
                                                        {item.product.sku}
                                                    </span>{' '}
                                                    ·{' '}
                                                    {money(
                                                        item.product.sale_price,
                                                    )}{' '}
                                                    un.
                                                </div>
                                                <div
                                                    className={cn(
                                                        'text-xs',
                                                        noStock
                                                            ? 'font-medium text-destructive'
                                                            : 'text-muted-foreground',
                                                    )}
                                                >
                                                    {noStock
                                                        ? `Estoque insuficiente (disponível: ${item.product.stock})`
                                                        : `${item.product.stock} em estoque`}
                                                </div>
                                            </div>

                                            <div className="flex items-center">
                                                <Button
                                                    size="icon"
                                                    variant="outline"
                                                    className="rounded-r-none"
                                                    onClick={() =>
                                                        item.quantity > 1
                                                            ? updateItem(
                                                                  item.product
                                                                      .id,
                                                                  {
                                                                      quantity:
                                                                          item.quantity -
                                                                          1,
                                                                  },
                                                              )
                                                            : removeItem(
                                                                  item.product
                                                                      .id,
                                                              )
                                                    }
                                                >
                                                    <Minus />
                                                </Button>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    className="w-16 rounded-none text-center"
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            item.product.id,
                                                            {
                                                                quantity:
                                                                    Math.max(
                                                                        1,
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        ) || 1,
                                                                    ),
                                                            },
                                                        )
                                                    }
                                                />
                                                <Button
                                                    size="icon"
                                                    variant="outline"
                                                    className="rounded-l-none"
                                                    onClick={() =>
                                                        updateItem(
                                                            item.product.id,
                                                            {
                                                                quantity:
                                                                    item.quantity +
                                                                    1,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <Plus />
                                                </Button>
                                            </div>

                                            <div className="w-28">
                                                <MoneyInput
                                                    aria-label="Desconto do item"
                                                    title="Desconto do item"
                                                    className={cn(
                                                        'h-8',
                                                        item.discount > gross &&
                                                            'border-destructive',
                                                    )}
                                                    value={item.discount}
                                                    onValueChange={(discount) =>
                                                        updateItem(
                                                            item.product.id,
                                                            { discount },
                                                        )
                                                    }
                                                />
                                                <div className="text-center text-[10px] text-muted-foreground">
                                                    desconto
                                                </div>
                                            </div>

                                            <div className="w-28 text-right font-semibold tabular-nums">
                                                {money(
                                                    Math.max(
                                                        gross - item.discount,
                                                        0,
                                                    ),
                                                )}
                                                {item.discount > 0 && (
                                                    <div className="text-xs font-normal text-muted-foreground line-through">
                                                        {money(gross)}
                                                    </div>
                                                )}
                                            </div>

                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                title="Remover"
                                                onClick={() =>
                                                    removeItem(item.product.id)
                                                }
                                            >
                                                <Trash2 />
                                            </Button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Card>
                </div>

                <Card className="h-fit lg:sticky lg:top-4">
                    <CardHeader>
                        <CardTitle>Resumo da venda</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <CustomerPicker
                            value={customer}
                            onChange={setCustomer}
                        />

                        <Separator />

                        <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums">
                            <dt className="text-muted-foreground">
                                Itens ({itemCount})
                            </dt>
                            <dd className="text-right">{money(subtotal)}</dd>
                            <dt className="self-center text-muted-foreground">
                                <Label htmlFor="sale-discount">
                                    Desconto na venda
                                </Label>
                            </dt>
                            <dd>
                                <MoneyInput
                                    id="sale-discount"
                                    className={cn(
                                        'h-8',
                                        saleDiscount > subtotal &&
                                            'border-destructive',
                                    )}
                                    value={saleDiscount}
                                    onValueChange={setSaleDiscount}
                                />
                            </dd>
                        </dl>

                        <Separator />

                        <div className="flex items-baseline justify-between">
                            <span className="text-lg font-medium">Total</span>
                            <span className="text-3xl font-bold tabular-nums">
                                {money(total)}
                            </span>
                        </div>

                        {discountProblem && (
                            <p className="text-sm text-destructive">
                                Desconto maior que o valor.
                            </p>
                        )}

                        <Button
                            size="lg"
                            className="h-14 w-full text-base"
                            disabled={!canPay}
                            onClick={() => setPaying(true)}
                        >
                            Finalizar venda (F2)
                        </Button>
                        <Button
                            variant="ghost"
                            className="w-full"
                            disabled={cart.length === 0 && !customer}
                            onClick={clear}
                        >
                            Limpar
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <PaymentDialog
                open={paying}
                onOpenChange={setPaying}
                total={total}
                processing={processing}
                onConfirm={finish}
            />
        </>
    );
}

PosIndex.layout = {
    breadcrumbs: [{ title: 'PDV', href: pos.index() }],
};
