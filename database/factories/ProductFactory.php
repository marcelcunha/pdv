<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $cost = fake()->numberBetween(1000, 15000);

        return [
            'name' => fake()->words(3, true),
            'sku' => strtoupper(fake()->unique()->bothify('???-#####')),
            'barcode' => fake()->unique()->ean13(),
            'size' => fake()->randomElement(['PP', 'P', 'M', 'G', 'GG']),
            'color' => fake()->safeColorName(),
            'cost_price' => $cost,
            'sale_price' => $cost * 2,
            'min_stock' => 2,
            'active' => true,
        ];
    }

    public function withStock(int $stock): static
    {
        return $this->state(fn () => ['stock' => $stock]);
    }
}
