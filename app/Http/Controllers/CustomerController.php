<?php

namespace App\Http\Controllers;

use App\Http\Requests\CustomerRequest;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('customers/index', [
            'customers' => Customer::query()
                ->search($request->string('search')->toString())
                ->withCount('sales')
                ->orderBy('name')
                ->paginate(20)
                ->withQueryString(),
            'filters' => $request->only('search'),
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        return response()->json(
            Customer::query()
                ->search($request->string('q')->toString())
                ->orderBy('name')
                ->limit(10)
                ->get(['id', 'name', 'cpf', 'phone']),
        );
    }

    public function create(): Response
    {
        return Inertia::render('customers/form', ['customer' => null]);
    }

    public function store(CustomerRequest $request): RedirectResponse|JsonResponse
    {
        $customer = Customer::create($request->validated());

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($customer, 201);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cliente cadastrado.']);

        return to_route('customers.show', $customer);
    }

    public function show(Customer $customer): Response
    {
        return Inertia::render('customers/show', [
            'customer' => $customer,
            'sales' => $customer->sales()
                ->withCount('items')
                ->latest()
                ->paginate(15),
            'stats' => [
                'total_spent' => (int) $customer->sales()->where('status', 'completed')->sum('total'),
                'sales_count' => $customer->sales()->where('status', 'completed')->count(),
            ],
        ]);
    }

    public function edit(Customer $customer): Response
    {
        return Inertia::render('customers/form', ['customer' => $customer]);
    }

    public function update(CustomerRequest $request, Customer $customer): RedirectResponse
    {
        $customer->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cliente atualizado.']);

        return to_route('customers.show', $customer);
    }

    public function destroy(Customer $customer): RedirectResponse
    {
        $customer->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cliente excluído.']);

        return to_route('customers.index');
    }
}
