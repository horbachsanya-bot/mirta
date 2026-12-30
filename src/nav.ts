// The menus of the shop and of the clinic. The widget chooser on Today lists the same sections.
import { LayoutGrid, ShoppingBag, Kanban, MessageCircle, Users, Package, Wallet, BarChart3, CalendarDays, ListChecks, Building2, Send, FileText, FileSignature, Receipt, CreditCard, ConciergeBell, TrendingUp, Boxes, Warehouse, ClipboardCheck, ArrowLeftRight, Percent, Inbox, AlarmClock, Activity as Pulse } from 'lucide-react'
import type { Route } from './ui'

export type NavItem = { id: Route; label: string; icon: typeof LayoutGrid; group?: string }
export const SHOP_NAV: NavItem[] = [
  { id: 'home', label: 'Today', icon: LayoutGrid },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'orders', label: 'Orders', icon: ShoppingBag, group: 'Sales' },
  { id: 'pipeline', label: 'Pipeline', icon: Kanban },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'sequences', label: 'Message sequences', icon: Send },
  { id: 'products', label: 'Products', icon: Package, group: 'Catalog' },
  { id: 'stock', label: 'Stock levels', icon: Boxes },
  { id: 'warehouses', label: 'Warehouses', icon: Warehouse },
  { id: 'stocktake', label: 'Stock-taking', icon: ClipboardCheck },
  { id: 'transfers', label: 'Transfers', icon: ArrowLeftRight },
  { id: 'promos', label: 'Promotions', icon: Percent },
  { id: 'proposals', label: 'Proposals', icon: FileText, group: 'Documents' },
  { id: 'contracts', label: 'Contracts', icon: FileSignature },
  { id: 'invoices', label: 'Invoices', icon: Receipt },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'services', label: 'Services', icon: ConciergeBell },
  { id: 'forecast', label: 'Forecast', icon: TrendingUp, group: 'Insights' },
  { id: 'finance', label: 'Money', icon: Wallet },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'activity', label: 'Activity', icon: Pulse },
]
export const CLINIC_NAV: NavItem[] = [
  { id: 'c-home', label: 'Today', icon: LayoutGrid },
  { id: 'c-calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'c-chats', label: 'Messages', icon: MessageCircle },
  { id: 'c-requests', label: 'Requests', icon: Inbox },
  { id: 'c-reminders', label: 'Reminders', icon: AlarmClock },
  { id: 'c-patients', label: 'Patients', icon: Users },
  { id: 'c-analytics', label: 'Analytics', icon: BarChart3, group: 'Insights' },
]
