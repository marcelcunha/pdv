<?php

namespace App\Http\Controllers;

use App\Enums\SaleStatus;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $today = now()->startOfDay();
        $month = now()->startOfMonth();

        $completed = fn () => Sale::query()->where('status', SaleStatus::Completed);

        $todayTotal = (int) $completed()->where('created_at', '>=', $today)->sum('total');
        $todayCount = $completed()->where('created_at', '>=', $today)->count();
        $monthTotal = (int) $completed()->where('created_at', '>=', $month)->sum('total');
        $monthCount = $completed()->where('created_at', '>=', $month)->count();

        $monthReturns = (int) SaleItem::query()
            ->where('returned_quantity', '>', 0)
            ->whereHas('sale', fn ($q) => $q->where('status', SaleStatus::Completed)->where('created_at', '>=', $month))
            ->get(['total', 'quantity', 'returned_quantity'])
            ->sum(fn (SaleItem $item) => intdiv($item->total * $item->returned_quantity, $item->quantity));

        $paymentsByMethod = SalePayment::query()
            ->selectRaw('method, SUM(amount) as total')
            ->whereHas('sale', fn ($q) => $q->where('status', SaleStatus::Completed)->where('created_at', '>=', $month))
            ->groupBy('method')
            ->pluck('total', 'method')
            ->map(fn ($v) => (int) $v);

        return Inertia::render('dashboard', [
            'stats' => [
                'today_total' => $todayTotal,
                'today_count' => $todayCount,
                'month_total' => $monthTotal,
                'month_count' => $monthCount,
                'month_average' => $monthCount > 0 ? intdiv($monthTotal, $monthCount) : 0,
                'month_returns' => $monthReturns,
            ],
            'paymentsByMethod' => $paymentsByMethod,
            'lowStock' => Product::query()
                ->where('active', true)
                ->lowStock()
                ->orderBy('stock')
                ->limit(10)
                ->get(['id', 'name', 'sku', 'stock', 'min_stock']),
            'recentSales' => Sale::query()
                ->with('customer:id,name')
                ->latest('id')
                ->limit(8)
                ->get(['id', 'customer_id', 'total', 'status', 'created_at']),
        ]);
    }
}
