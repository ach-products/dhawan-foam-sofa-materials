// Addresses people type, bookmark or guess, and where each one should lead.
const PLACES: Record<string, string> = {
  home: '/', index: '/', 'index.html': '/', category: '/', categories: '/',
  product: '/products', shop: '/products', catalogue: '/products', catalog: '/products', cart: '/products', enquiry: '/products', search: '/products',
  signin: '/login', 'admin/login': '/admin-login', adminlogin: '/admin-login',
  'admin/home': '/admin', 'admin/dashboard': '/admin', dashboard: '/admin',
  'admin/products': '/admin?view=products', 'admin/enquiries': '/admin?view=enquiries', 'admin/more': '/admin?view=more',
  'admin/guide': '/admin?view=guide', 'admin/import': '/admin?view=import', 'admin/categories': '/admin?view=more',
};

export function rightAddress(pathname: string): string | null {
  const path = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  return Object.hasOwn(PLACES, path) ? PLACES[path]! : null;
}
