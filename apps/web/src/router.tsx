import { DEFAULT_LANGUAGE } from '@pachamama/shared';
import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { PageSkeleton } from '@/components/public/page-skeleton';
import { LanguageLayout } from '@/layouts/language-layout';
import { RootLayout } from '@/layouts/root-layout';
import { HomePage } from '@/pages/home-page';
import { PublicPageRoute } from '@/pages/public-page-route';

// The staff panel is split into its own chunks (ADR 0018): the public site never downloads it.
// The home page stays eager on purpose: it is the first screen of most visits, so a lazy chunk
// would only add a request to the critical path (its below-the-fold blocks load with LazySection).
const named = <K extends string>(load: () => Promise<Record<K, ComponentType>>, key: K) =>
  lazy(() => load().then((m) => ({ default: m[key] })));
const AdminLayout = named(() => import('@/layouts/admin-layout'), 'AdminLayout');
const EventFormPage = named(() => import('@/pages/admin/events/event-form-page'), 'EventFormPage');
const EventsPage = named(() => import('@/pages/admin/events/events-page'), 'EventsPage');
const ProductFormPage = named(
  () => import('@/pages/admin/shop/shop-form-pages'),
  'ProductFormPage',
);
const ShopAdminPage = named(() => import('@/pages/admin/shop/shop-admin-page'), 'ShopAdminPage');
const ShopCategoryFormPage = named(
  () => import('@/pages/admin/shop/shop-form-pages'),
  'ShopCategoryFormPage',
);
const LoginPage = named(() => import('@/pages/admin/login-page'), 'LoginPage');
const DashboardPage = named(() => import('@/pages/admin/dashboard-page'), 'DashboardPage');
const CategoriesPage = named(() => import('@/pages/admin/menu/categories-page'), 'CategoriesPage');
const CategoryFormPage = named(
  () => import('@/pages/admin/menu/category-form-page'),
  'CategoryFormPage',
);
const DishFormPage = named(() => import('@/pages/admin/menu/dish-form-page'), 'DishFormPage');
const DishesPage = named(() => import('@/pages/admin/menu/dishes-page'), 'DishesPage');
const ReservationDetailPage = named(
  () => import('@/pages/admin/reservations/reservation-detail-page'),
  'ReservationDetailPage',
);
const ReservationsPage = named(
  () => import('@/pages/admin/reservations/reservations-page'),
  'ReservationsPage',
);
const ReservationSettingsPage = named(
  () => import('@/pages/admin/reservations/settings-page'),
  'ReservationSettingsPage',
);

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<PageSkeleton />}>{node}</Suspense>;
}

const pageRoutes: RouteObject[] = [
  { path: '/', element: <Navigate to={`/${DEFAULT_LANGUAGE}`} replace /> },
  // Panel del personal (sin prefijo de idioma; usa el idioma activo de i18n).
  { path: '/admin/login', element: withSuspense(<LoginPage />) },
  {
    path: '/admin',
    element: withSuspense(<AdminLayout />),
    children: [
      { index: true, element: withSuspense(<DashboardPage />) },
      { path: 'menu/categories', element: withSuspense(<CategoriesPage />) },
      { path: 'menu/categories/new', element: withSuspense(<CategoryFormPage />) },
      { path: 'menu/categories/:id', element: withSuspense(<CategoryFormPage />) },
      { path: 'menu/dishes', element: withSuspense(<DishesPage />) },
      { path: 'menu/dishes/new', element: withSuspense(<DishFormPage />) },
      { path: 'menu/dishes/:id', element: withSuspense(<DishFormPage />) },
      { path: 'events', element: withSuspense(<EventsPage />) },
      { path: 'events/new', element: withSuspense(<EventFormPage />) },
      { path: 'events/:id', element: withSuspense(<EventFormPage />) },
      { path: 'shop', element: withSuspense(<ShopAdminPage />) },
      { path: 'shop/categories/new', element: withSuspense(<ShopCategoryFormPage />) },
      { path: 'shop/categories/:id', element: withSuspense(<ShopCategoryFormPage />) },
      { path: 'shop/products/new', element: withSuspense(<ProductFormPage />) },
      { path: 'shop/products/:id', element: withSuspense(<ProductFormPage />) },
      { path: 'reservations', element: withSuspense(<ReservationsPage />) },
      // Antes de `:id`, para que "settings" no se tome como un id.
      { path: 'reservations/settings', element: withSuspense(<ReservationSettingsPage />) },
      { path: 'reservations/:id', element: withSuspense(<ReservationDetailPage />) },
    ],
  },
  {
    path: '/:lang',
    element: <LanguageLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ':slug', element: <PublicPageRoute /> },
      // Unknown public page: back to the home page of the same language.
      { path: '*', element: <Navigate to=".." relative="path" replace /> },
    ],
  },
  { path: '*', element: <Navigate to={`/${DEFAULT_LANGUAGE}`} replace /> },
];

// Pathless root: every new page opens at the top (back/forward left to the browser).
export const routes: RouteObject[] = [{ element: <RootLayout />, children: pageRoutes }];

export const router = createBrowserRouter(routes);
