<?php

namespace App\Http\Controllers;

use App\Actions\Stock\RecordStockMovement;
use App\Enums\StockMovementType;
use App\Http\Requests\StockMovementRequest;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockController extends Controller
{
    public function index(Request $request): Response
    {
        $movements = StockMovement::query()
            ->with(['product:id,name,sku', 'user:id,name'])
            ->when($request->integer('product_id'), fn ($q, $id) => $q->where('product_id', $id))
            ->when($request->string('type')->toString(), fn ($q, $type) => $q->where('type', $type))
            ->latest('id')
            ->paginate(30)
            ->withQueryString();

        return Inertia::render('stock/index', [
            'movements' => $movements,
            'filters' => $request->only(['product_id', 'type']),
            'filterProduct' => $request->integer('product_id')
                ? Product::withTrashed()->find($request->integer('product_id'), ['id', 'name', 'sku', 'stock'])
                : null,
        ]);
    }

    public function store(StockMovementRequest $request, RecordStockMovement $recordStockMovement): RedirectResponse
    {
        /** @var Product $product */
        $product = Product::findOrFail($request->integer('product_id'));

        $recordStockMovement->handle(
            $product,
            StockMovementType::from($request->string('type')->toString()),
            $request->integer('quantity'),
            $request->user(),
            notes: $request->validated('notes'),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "Estoque de \"{$product->name}\" atualizado para {$product->stock}."]);

        return back();
    }
}
