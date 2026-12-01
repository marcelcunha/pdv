<?php

namespace App\Http\Controllers;

use App\Enums\PaymentMethod;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('pos/index', [
            'paymentMethods' => PaymentMethod::options(),
        ]);
    }

    /**
     * Product lookup for the POS. An exact barcode/SKU match is returned first
     * so a barcode scanner can add the item with a single Enter.
     */
    public function products(Request $request): JsonResponse
    {
        $term = trim($request->string('q')->toString());

        if ($term === '') {
            return response()->json([]);
        }

        $columns = ['id', 'name', 'sku', 'barcode', 'size', 'color', 'sale_price', 'stock'];

        $exact = Product::query()
            ->where('active', true)
            ->where(fn ($q) => $q->where('barcode', $term)->orWhere('sku', strtoupper($term)))
            ->first($columns);

        if ($exact !== null) {
            return response()->json([$exact->setAttribute('exact', true)]);
        }

        return response()->json(
            Product::query()
                ->where('active', true)
                ->search($term)
                ->orderBy('name')
                ->limit(15)
                ->get($columns),
        );
    }
}
