import { Form, Head, Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import CategoryController from '@/actions/App/Http/Controllers/CategoryController';
import { ConfirmDialog } from '@/components/confirm-dialog';
import InputError from '@/components/input-error';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import categoriesRoutes from '@/routes/categories';
import products from '@/routes/products';
import type { Category } from '@/types';

export default function CategoriesIndex({
    categories,
}: {
    categories: Category[];
}) {
    const [editing, setEditing] = useState<number | null>(null);

    return (
        <>
            <Head title="Categorias" />
            <PageContainer>
                <PageHeader
                    title="Categorias"
                    description="Agrupe seus produtos (camisetas, calças, vestidos…)."
                />

                <Card>
                    <CardContent>
                        <Form
                            {...CategoryController.store.form()}
                            resetOnSuccess
                            options={{ preserveScroll: true }}
                            className="flex flex-wrap items-start gap-2"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="min-w-60 flex-1">
                                        <Input
                                            name="name"
                                            placeholder="Nova categoria"
                                            required
                                        />
                                        <InputError
                                            className="mt-1"
                                            message={errors.name}
                                        />
                                    </div>
                                    <Button disabled={processing}>
                                        Adicionar
                                    </Button>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <Card className="py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Nome</TableHead>
                                <TableHead className="text-right">
                                    Produtos
                                </TableHead>
                                <TableHead className="w-28" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {categories.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={3}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Nenhuma categoria cadastrada.
                                    </TableCell>
                                </TableRow>
                            )}
                            {categories.map((category) => (
                                <TableRow key={category.id}>
                                    <TableCell className="pl-4">
                                        {editing === category.id ? (
                                            <Form
                                                {...CategoryController.update.form(
                                                    category.id,
                                                )}
                                                options={{
                                                    preserveScroll: true,
                                                }}
                                                onSuccess={() =>
                                                    setEditing(null)
                                                }
                                                className="flex gap-2"
                                            >
                                                {({ processing, errors }) => (
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex gap-2">
                                                            <Input
                                                                name="name"
                                                                defaultValue={
                                                                    category.name
                                                                }
                                                                autoFocus
                                                                required
                                                                className="h-8"
                                                            />
                                                            <Button
                                                                size="sm"
                                                                disabled={
                                                                    processing
                                                                }
                                                            >
                                                                Salvar
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                type="button"
                                                                variant="ghost"
                                                                onClick={() =>
                                                                    setEditing(
                                                                        null,
                                                                    )
                                                                }
                                                            >
                                                                Cancelar
                                                            </Button>
                                                        </div>
                                                        <InputError
                                                            message={
                                                                errors.name
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            </Form>
                                        ) : (
                                            category.name
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        <Link
                                            className="underline-offset-4 hover:underline"
                                            href={products.index({
                                                query: {
                                                    category_id: category.id,
                                                },
                                            })}
                                        >
                                            {category.products_count ?? 0}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            title="Editar"
                                            onClick={() =>
                                                setEditing(category.id)
                                            }
                                        >
                                            <Pencil />
                                        </Button>
                                        <ConfirmDialog
                                            title={`Excluir "${category.name}"?`}
                                            description="Os produtos desta categoria ficarão sem categoria."
                                            confirmLabel="Excluir"
                                            onConfirm={() =>
                                                router.delete(
                                                    categoriesRoutes.destroy(
                                                        category.id,
                                                    ),
                                                    { preserveScroll: true },
                                                )
                                            }
                                            trigger={
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    title="Excluir"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            }
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>
            </PageContainer>
        </>
    );
}

CategoriesIndex.layout = {
    breadcrumbs: [{ title: 'Categorias', href: categoriesRoutes.index() }],
};
