import Link from 'next/link';

export default function AdminSidebar() {
  const menuItems = [
    { name: 'Dashboard', href: '/admin', icon: '📊' },
    { name: 'Productos', href: '/admin/productos', icon: '📦' },
    { name: 'Pedidos/Ventas', href: '/admin/pedidos', icon: '💰' },
    { name: 'Categorías', href: '/admin/categorias', icon: '📁' },
    { name: 'Regresar a Tienda', href: '/', icon: '🏠' },
  ];

  return (
    <aside className="w-full md:w-64 bg-slate-900 h-auto md:min-h-screen p-6 text-white">
      <div className="mb-10 text-xl font-bold text-blue-400">Panel Admin</div>
      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => (
          <Link 
            key={item.name} 
            href={item.href}
            className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <span>{item.icon}</span>
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}