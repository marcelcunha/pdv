import { Form, Head, Link } from '@inertiajs/react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import InputError from '@/components/input-error';
import { MoneyInput } from '@/components/money-input';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import productsRoutes from '@/routes/products';
import type { Category, Product } from '@/types';

export default function ProductForm({
    product,
    categories,
}: {
    product: Product | null;
    categories: Pick<Category, 'id' | 'name'>[];
}) {
    const isEdit = product !== null;
    const formProps = isEdit
        ? ProductController.update.form(product.id)
        : ProductController.store.form();

    return (
        <>
            <Head title={isEdit ? 'Editar produto' : 'Novo produto'} />
            <PageContainer>
                <PageHeader
                    title={isEdit ? 'Editar produto' : 'Novo produto'}
                    description={
                        isEdit
                            ? `Estoque atual: ${product.stock} un. (use "Movimentar estoque" na lista para alterar)`
                            : 'Cada combinação de tamanho/cor é um produto com estoque próprio.'
                    }
                />

                <Card className="max-w-3xl">
                    <CardContent>
                        <Form {...formProps} className="grid gap-6">
                            {({ processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="name">Nome *</Label>
                                        <Input
                                            id="name"
                                            name="name"
                                            defaultValue={product?.name}
                                            placeholder="Camiseta Básica M Preta"
                                            required
                                            autoFocus
                                        />
                                        <InputError message={errors.name} />
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-2">
                                            <Label htmlFor="sku">SKU *</Label>
                                            <Input
                                                id="sku"
                                                name="sku"
                                                defaultValue={product?.sku}
                                                className="uppercase"
                                                required
                                            />
                                            <InputError message={errors.sku} />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="barcode">
                                                Código de barras
                                            </Label>
                                            <Input
                                                id="barcode"
                                                name="barcode"
                                                defaultValue={
                                                    product?.barcode ?? ''
                                                }
                                            />
                                            <InputError
                                                message={errors.barcode}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <div className="grid gap-2">
                                            <Label htmlFor="category_id">
                                                Categoria
                                            </Label>
                                            <NativeSelect
                                                id="category_id"
                                                name="category_id"
                                                defaultValue={
                                                    product?.category_id ?? ''
                                                }
                                            >
                                                <option value="">
                                                    Sem categoria
                                                </option>
                                                {categories.map((c) => (
                                                    <option
                                                        key={c.id}
                                                        value={c.id}
                                                    >
                                                        {c.name}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                            <InputError
                                                message={errors.category_id}
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="size">
                                                Tamanho
                                            </Label>
                                            <Input
                                                id="size"
                                                name="size"
                                                defaultValue={
                                                    product?.size ?? ''
                                                }
                                                placeholder="P, M, G, 38…"
                                            />
                                            <InputError message={errors.size} />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="color">Cor</Label>
                                            <Input
                                                id="color"
                                                name="color"
                                                defaultValue={
                                                    product?.color ?? ''
                                                }
                                            />
                                            <InputError
                                                message={errors.color}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <div className="grid gap-2">
                                            <Label htmlFor="cost_price">
                                                Preço de custo
                                            </Label>
                                            <MoneyInput
                                                id="cost_price"
                                                name="cost_price"
                                                defaultValue={
                                                    product?.cost_price ?? 0
                                                }
                                            />
                                            <InputError
                                                message={errors.cost_price}
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="sale_price">
                                                Preço de venda *
                                            </Label>
                                            <MoneyInput
                                                id="sale_price"
                                                name="sale_price"
                                                defaultValue={
                                                    product?.sale_price ?? 0
                                                }
                                            />
                                            <InputError
                                                message={errors.sale_price}
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="min_stock">
                                                Estoque mínimo
                                            </Label>
                                            <Input
                                                id="min_stock"
                                                name="min_stock"
                                                type="number"
                                                min={0}
                                                defaultValue={
                                                    product?.min_stock ?? 1
                                                }
                                                required
                                            />
                                            <InputError
                                                message={errors.min_stock}
                                            />
                                        </div>
                                    </div>

                                    {!isEdit && (
                                        <div className="grid gap-2 sm:w-1/3">
                                            <Label htmlFor="initial_stock">
                                                Estoque inicial
                                            </Label>
                                            <Input
                                                id="initial_stock"
                                                name="initial_stock"
                                                type="number"
                                                min={0}
                                                defaultValue={0}
                                            />
                                            <InputError
                                                message={errors.initial_stock}
                                            />
                                        </div>
                                    )}

                                    <Label className="flex items-center gap-2">
                                        <Checkbox
                                            name="active"
                                            value="1"
                                            defaultChecked={
                                                product?.active ?? true
                                            }
                                        />
                                        Ativo (disponível no PDV)
                                    </Label>

                                    <div className="flex gap-2">
                                        <Button disabled={processing}>
                                            Salvar
                                        </Button>
                                        <Button variant="ghost" asChild>
                                            <Link href={productsRoutes.index()}>
                                                Cancelar
                                            </Link>
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}

ProductForm.layout = {
    breadcrumbs: [
        { title: 'Produtos', href: productsRoutes.index() },
        { title: 'Cadastro', href: productsRoutes.create() },
    ],
};
