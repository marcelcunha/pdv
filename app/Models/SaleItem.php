<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $sale_id
 * @property int $product_id
 * @property string $product_name
 * @property int $unit_price
 * @property int $quantity
 * @property int $discount
 * @property int $total
 * @property int $returned_quantity
 * @property-read Sale $sale
 * @property-read Product $product
 */
#[Fillable(['product_id', 'product_name', 'unit_price', 'quantity', 'discount', 'total', 'returned_quantity'])]
class SaleItem extends Model
{
    protected function casts(): array
    {
        return [
            'unit_price' => 'integer',
            'quantity' => 'integer',
            'discount' => 'integer',
            'total' => 'integer',
            'returned_quantity' => 'integer',
        ];
    }

    public function returnableQuantity(): int
    {
        return $this->quantity - $this->returned_quantity;
    }

    /**
     * @return BelongsTo<Sale, $this>
     */
    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class)->withTrashed();
    }
}
