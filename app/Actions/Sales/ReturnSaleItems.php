<?php

namespace App\Actions\Sales;

use App\Actions\Stock\RecordStockMovement;
use App\Enums\StockMovementType;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReturnSaleItems
{
    public function __construct(private RecordStockMovement $recordStockMovement) {}

    /**
     * Return part (or all) of a sale's items to stock.
     *
     * @param  list<array{sale_item_id: int, quantity: int}>  $items
     *
     * @throws ValidationException
     */
    public function handle(Sale $sale, User $user, array $items, ?string $notes = null): Sale
    {
        return DB::transaction(function () use ($sale, $user, $items, $notes) {
            /** @var Sale $sale */
            $sale = Sale::lockForUpdate()->findOrFail($sale->id);

            if ($sale->isCancelled()) {
                throw ValidationException::withMessages(['items' => 'Não é possível devolver itens de uma venda cancelada.']);
            }

            $returned = 0;

            foreach ($items as $index => $line) {
                if ($line['quantity'] <= 0) {
                    continue;
                }

                $item = $sale->items->firstWhere('id', $line['sale_item_id']);

                if ($item === null) {
                    throw ValidationException::withMessages([
                        "items.{$index}.sale_item_id" => 'Item não pertence a esta venda.',
                    ]);
                }

                if ($line['quantity'] > $item->returnableQuantity()) {
                    throw ValidationException::withMessages([
                        "items.{$index}.quantity" => "Só é possível devolver até {$item->returnableQuantity()} unidade(s) de \"{$item->product_name}\".",
                    ]);
                }

                $item->increment('returned_quantity', $line['quantity']);

                $this->recordStockMovement->handle(
                    $item->product,
                    StockMovementType::Return,
                    $line['quantity'],
                    $user,
                    $sale,
                    $notes,
                );

                $returned += $line['quantity'];
            }

            if ($returned === 0) {
                throw ValidationException::withMessages(['items' => 'Informe ao menos um item para devolver.']);
            }

            return $sale;
        });
    }
}
