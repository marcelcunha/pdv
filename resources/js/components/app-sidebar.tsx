import { Link } from '@inertiajs/react';
import {
    LayoutGrid,
    Package,
    Receipt,
    ShoppingCart,
    Tags,
    Users,
    Warehouse,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import categories from '@/routes/categories';
import customers from '@/routes/customers';
import pos from '@/routes/pos';
import products from '@/routes/products';
import sales from '@/routes/sales';
import stock from '@/routes/stock';
import type { NavItem } from '@/types';

const salesNavItems: NavItem[] = [
    { title: 'PDV', href: pos.index(), icon: ShoppingCart },
    { title: 'Vendas', href: sales.index(), icon: Receipt },
    { title: 'Clientes', href: customers.index(), icon: Users },
];

const inventoryNavItems: NavItem[] = [
    { title: 'Produtos', href: products.index(), icon: Package },
    { title: 'Categorias', href: categories.index(), icon: Tags },
    { title: 'Estoque', href: stock.index(), icon: Warehouse },
];

const overviewNavItems: NavItem[] = [
    { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={pos.index()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain label="Vendas" items={salesNavItems} />
                <NavMain label="Estoque" items={inventoryNavItems} />
                <NavMain label="Visão geral" items={overviewNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
