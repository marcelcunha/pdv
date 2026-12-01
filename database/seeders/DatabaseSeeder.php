<?php

namespace Database\Seeders;

use App\Actions\Stock\RecordStockMovement;
use App\Enums\StockMovementType;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(RecordStockMovement $recordStockMovement): void
    {
        $user = User::where('email', 'admin@example.com')->first()
            ?? User::factory()->create([
                'name' => 'Admin',
                'email' => 'admin@example.com',
                'password' => bcrypt('password'),
            ]);

        $catalog = [
            'Camisetas' => [['Camiseta Básica', 2490, 5990], ['Camiseta Estampada', 3290, 7990]],
            'Calças' => [['Calça Jeans Skinny', 6990, 15990], ['Calça Alfaiataria', 7990, 18990]],
            'Vestidos' => [['Vestido Midi Floral', 8990, 19990]],
            'Acessórios' => [['Cinto de Couro', 2990, 6990]],
        ];

        $sizes = ['P', 'M', 'G'];
        $colors = ['Preto', 'Branco', 'Azul'];
        $seq = 1;

        foreach ($catalog as $categoryName => $items) {
            $category = Category::firstOrCreate(['name' => $categoryName]);

            foreach ($items as [$name, $cost, $price]) {
                foreach ($sizes as $size) {
                    $color = $colors[$seq % count($colors)];

                    $sku = sprintf('SKU-%04d', $seq);

                    if (Product::withTrashed()->where('sku', $sku)->exists()) {
                        $seq++;

                        continue;
                    }

                    $product = Product::create([
                        'category_id' => $category->id,
                        'name' => "{$name} {$size} {$color}",
                        'sku' => $sku,
                        'barcode' => sprintf('789000000%04d', $seq),
                        'size' => $size,
                        'color' => $color,
                        'cost_price' => $cost,
                        'sale_price' => $price,
                        'min_stock' => 2,
                    ]);

                    $recordStockMovement->handle(
                        $product,
                        StockMovementType::Entry,
                        $seq % 7 === 0 ? 1 : random_int(3, 15),
                        $user,
                        notes: 'Estoque inicial',
                    );

                    $seq++;
                }
            }
        }

        if (Customer::count() === 0) {
            Customer::factory(10)->create();
        }
    }
}
