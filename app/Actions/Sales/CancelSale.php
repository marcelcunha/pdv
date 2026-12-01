<?php

namespace App\Actions\Sales;

use App\Actions\Stock\RecordStockMovement;
use App\Enums\SaleStatus;
use App\Enums\StockMovementType;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CancelSale
{
    public function __construct(private RecordStockMovement $recordStockMovement) {}

    /**
     * Cancel the sale and put every item not yet returned back into stock.
     *
     * @throws ValidationException
     */
    public function handle(Sale $sale, User $user, ?string $reason = null): Sale
    {
        return DB::transaction(function () use ($sale, $user, $reason) {
            /** @var Sale $sale */
            $sale = Sale::lockForUpdate()->findOrFail($sale->id);

            if ($sale->isCancelled()) {
                throw ValidationException::withMessages(['sale' => 'Esta venda já foi cancelada.']);
            }

            foreach ($sale->items as $item) {
                $quantity = $item->returnableQuantity();

                if ($quantity > 0) {
                    $this->recordStockMovement->handle(
                        $item->product,
                        StockMovementType::Cancellation,
                        $quantity,
                        $user,
                        $sale,
                    );
                }
            }

            $sale->update([
                'status' => SaleStatus::Cancelled,
                'cancelled_at' => now(),
                'cancel_reason' => $reason,
            ]);

            return $sale;
        });
    }
}
