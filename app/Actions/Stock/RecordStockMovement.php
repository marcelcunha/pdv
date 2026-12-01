<?php

namespace App\Actions\Stock;

use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The single entry point for changing a product's stock level.
 */
class RecordStockMovement
{
    /**
     * @param  int  $quantity  Signed delta: positive adds to stock, negative removes.
     *
     * @throws ValidationException when the movement would leave the stock negative.
     */
    public function handle(
        Product $product,
        StockMovementType $type,
        int $quantity,
        ?User $user = null,
        ?Model $reference = null,
        ?string $notes = null,
        string $errorKey = 'quantity',
    ): StockMovement {
        if ($quantity === 0) {
            throw ValidationException::withMessages([
                $errorKey => 'A quantidade da movimentação não pode ser zero.',
            ]);
        }

        return DB::transaction(function () use ($product, $type, $quantity, $user, $reference, $notes, $errorKey) {
            /** @var Product $locked */
            $locked = Product::withTrashed()->lockForUpdate()->findOrFail($product->id);

            $newStock = $locked->stock + $quantity;

            if ($newStock < 0) {
                throw ValidationException::withMessages([
                    $errorKey => "Estoque insuficiente para \"{$locked->name}\" (disponível: {$locked->stock}).",
                ]);
            }

            $locked->stock = $newStock;
            $locked->save();

            $product->stock = $newStock;

            $movement = new StockMovement([
                'product_id' => $locked->id,
                'user_id' => $user?->id,
                'type' => $type,
                'quantity' => $quantity,
                'stock_after' => $newStock,
                'notes' => $notes,
            ]);

            if ($reference !== null) {
                $movement->reference()->associate($reference);
            }

            $movement->save();

            return $movement;
        });
    }
}
