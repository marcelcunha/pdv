<?php

namespace App\Http\Controllers;

use App\Actions\Sales\CancelSale;
use App\Actions\Sales\CreateSale;
use App\Actions\Sales\ReturnSaleItems;
use App\Enums\PaymentMethod;
use App\Http\Requests\ReturnSaleItemsRequest;
use App\Http\Requests\StoreSaleRequest;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function index(Request $request): Response
    {
        $sales = Sale::query()
            ->with(['customer:id,name', 'payments:id,sale_id,method,amount'])
            ->withCount('items')
            ->when($request->string('status')->toString(), fn ($q, $status) => $q->where('status', $status))
            ->when($request->date('from'), fn ($q, $from) => $q->where('created_at', '>=', $from->startOfDay()))
            ->when($request->date('to'), fn ($q, $to) => $q->where('created_at', '<=', $to->endOfDay()))
            ->when($request->string('search')->toString(), function ($q, $search) {
                $id = (int) ltrim($search, '0#');
                $q->where(fn ($q) => $q
                    ->where('id', $id)
                    ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$search}%")));
            })
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('sales/index', [
            'sales' => $sales,
            'filters' => $request->only(['status', 'from', 'to', 'search']),
        ]);
    }

    public function store(StoreSaleRequest $request, CreateSale $createSale): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @phpstan-ignore argument.type (shape guaranteed by StoreSaleRequest) */
        $sale = $createSale->handle($user, $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Venda #{$sale->number} finalizada."]);

        return to_route('sales.show', $sale);
    }

    public function show(Sale $sale): Response
    {
        $sale->load(['customer', 'user:id,name', 'items', 'payments']);

        return Inertia::render('sales/show', [
            'sale' => $sale,
            'paymentMethods' => PaymentMethod::options(),
        ]);
    }

    public function cancel(Request $request, Sale $sale, CancelSale $cancelSale): RedirectResponse
    {
        $validated = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        /** @var User $user */
        $user = $request->user();

        $cancelSale->handle($sale, $user, $validated['reason'] ?? null);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Venda #{$sale->number} cancelada e itens devolvidos ao estoque."]);

        return to_route('sales.show', $sale);
    }

    public function returnItems(ReturnSaleItemsRequest $request, Sale $sale, ReturnSaleItems $returnSaleItems): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $returnSaleItems->handle($sale, $user, $request->validated('items'), $request->validated('notes'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Devolução registrada e estoque atualizado.']);

        return to_route('sales.show', $sale);
    }
}
