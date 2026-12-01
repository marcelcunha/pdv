import { Form } from '@inertiajs/react';
import { PackagePlus } from 'lucide-react';
import { useState } from 'react';
import StockController from '@/actions/App/Http/Controllers/StockController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import { NativeSelect } from '@/components/ui/native-select';
import type { Product } from '@/types';

export function StockMovementDialog({
    product,
    trigger,
}: {
    product: Pick<Product, 'id' | 'name' | 'stock'>;
    trigger?: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [type, setType] = useState<'entry' | 'adjustment'>('entry');

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ?? (
                    <Button
                        size="icon"
                        variant="ghost"
                        title="Movimentar estoque"
                    >
                        <PackagePlus />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Movimentar estoque</DialogTitle>
                    <DialogDescription>
                        {product.name} — estoque atual: {product.stock}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...StockController.store.form()}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <input
                                type="hidden"
                                name="product_id"
                                value={product.id}
                            />
                            <div className="grid gap-2">
                                <Label htmlFor="type">Tipo</Label>
                                <NativeSelect
                                    id="type"
                                    name="type"
                                    value={type}
                                    onChange={(e) =>
                                        setType(
                                            e.target.value as
                                                | 'entry'
                                                | 'adjustment',
                                        )
                                    }
                                >
                                    <option value="entry">
                                        Entrada (compra / reposição)
                                    </option>
                                    <option value="adjustment">
                                        Ajuste (perda, avaria, inventário)
                                    </option>
                                </NativeSelect>
                                <InputError message={errors.type} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="quantity">Quantidade</Label>
                                <Input
                                    id="quantity"
                                    name="quantity"
                                    type="number"
                                    min={type === 'entry' ? 1 : undefined}
                                    step={1}
                                    required
                                    autoFocus
                                />
                                {type === 'adjustment' && (
                                    <p className="text-xs text-muted-foreground">
                                        Use valor negativo para retirar do
                                        estoque (ex.: -2).
                                    </p>
                                )}
                                <InputError message={errors.quantity} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="notes">Observação</Label>
                                <Input id="notes" name="notes" />
                                <InputError message={errors.notes} />
                            </div>
                            <DialogFooter>
                                <Button disabled={processing}>Salvar</Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
