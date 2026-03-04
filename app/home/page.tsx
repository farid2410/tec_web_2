'use client';

import { useEffect, useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { User } from '@supabase/supabase-js';
import Link from 'next/link';
import styles from './home.module.css';

interface Categoria {
  nombre: string;
}

interface Producto {
  id: number;
  nombre: string;
  precio: number;
  imagen: string;
  marca: string;
  descripcion: string;
  estado: string;
  categorias: Categoria | null;
}

export default function HomePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cartCount, setCartCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  const isAdmin = user?.email === 'fexen80441@bultoc.com';

  const fetchCartCount = async (userId: string) => {
    const { data } = await supabase
      .from('pedidos')
      .select(`id, pedidos_detalle ( cantidad )`)
      .eq('usuario_id', userId)
      .eq('estado', 'pendiente')
      .maybeSingle();

    if (data?.pedidos_detalle) {
      const total = (data.pedidos_detalle as { cantidad: number }[])
        .reduce((acc, item) => acc + item.cantidad, 0);
      setCartCount(total);
    } else {
      setCartCount(0);
    }
  };

  useEffect(() => {
    const init = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error || !user) {
        router.push('/login');
        return;
      }

      setUser(user);
      await fetchCartCount(user.id);

      const { data: productosData, error: productosError } = await supabase
        .from('productos')
        .select(`
          id, nombre, precio, imagen, marca, descripcion, estado,
          categorias ( nombre )
        `)
        .eq('estado', 'activo');

      if (productosError) console.error(productosError.message);
      else setProductos((productosData as Producto[]) || []);

      setLoading(false);
    };

    init();
  }, [router, supabase]);

  /* ============================================================
     LÓGICA CORREGIDA: ADD TO CART (Incrementar Cantidad)
  ============================================================ */
  const handleAddToCart = async (producto: Producto) => {
    if (!user) return router.push('/login');

    try {
      setAddingId(producto.id);

      // 1. Obtener o crear el pedido 'pendiente' (el carrito)
      let { data: pedido } = await supabase
        .from('pedidos')
        .select('id')
        .eq('usuario_id', user.id)
        .eq('estado', 'pendiente')
        .maybeSingle();

      let pedidoId = pedido?.id;

      if (!pedidoId) {
        const { data: nuevoPedido, error: errorCrear } = await supabase
          .from('pedidos')
          .insert([{ usuario_id: user.id, estado: 'pendiente', total: 0 }])
          .select().single();
        
        if (errorCrear) throw errorCrear;
        pedidoId = nuevoPedido.id;
      }

      // 2. BUSCAR SI EL PRODUCTO YA ESTÁ EN EL CARRITO
      const { data: detalleExistente, error: errorBusqueda } = await supabase
        .from('pedidos_detalle')
        .select('id, cantidad')
        .eq('pedido_id', pedidoId)
        .eq('producto_id', producto.id)
        .maybeSingle();

      if (errorBusqueda) throw errorBusqueda;

      if (detalleExistente) {
        // 3. SI EXISTE: Actualizar cantidad y subtotal
        const nuevaCantidad = detalleExistente.cantidad + 1;
        const { error: errorUpdate } = await supabase
          .from('pedidos_detalle')
          .update({
            cantidad: nuevaCantidad,
            subtotal: nuevaCantidad * producto.precio
          })
          .eq('id', detalleExistente.id);

        if (errorUpdate) throw errorUpdate;
      } else {
        // 4. SI NO EXISTE: Insertar nueva fila
        const { error: errorInsert } = await supabase
          .from('pedidos_detalle')
          .insert([{
            pedido_id: pedidoId,
            producto_id: producto.id,
            cantidad: 1,
            precio_unitario: producto.precio,
            subtotal: producto.precio
          }]);

        if (errorInsert) throw errorInsert;
      }

      // 5. Actualizar el contador visual
      await fetchCartCount(user.id);

    } catch (err) {
      console.error("Error al añadir al carrito:", err);
    } finally {
      setAddingId(null);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) return <div className={styles.loading}>Cargando catálogo...</div>;

  return (
    <div className={styles.container}>
      <nav className={styles.navbar}>
        <div className={styles.navLeft}>
          <h1 className={styles.logo} onClick={() => router.push('/home')}>CruzUrban</h1>
          <div className={styles.navLinks}>
            <Link href="/categorias">Categorías</Link>
            <Link href="/ubicacion">Ubicación</Link>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Redes</a>
          </div>
        </div>

        <div className={styles.navRight}>
          {isAdmin && (
            <div className={styles.adminSection}>
              <Link href="/usuarios">Usuarios</Link>
              <Link href="/estadisticas">Estadísticas</Link>
              <Link href="/pedidos">Pedidos</Link>
            </div>
          )}

          <Link href="/carrito">
            <div className={styles.cartContainer}>
              🛒 {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
            </div>
          </Link>

          <span className={styles.userEmail}>{user?.email}</span>
          <button onClick={handleLogout} className={styles.logoutBtn}>Salir</button>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h2>Nueva Colección 2026</h2>
          <p>Lo mejor de la moda urbana minimal.</p>
          <button className={styles.heroBtn} onClick={() => document.getElementById('productos')?.scrollIntoView({ behavior: 'smooth' })}>
            Ver Productos
          </button>
        </div>
      </section>

      <section id="productos" className={styles.productsSection}>
        <h3>Productos Destacados</h3>
        <div className={styles.productsGrid}>
          {productos.map((producto) => (
            <div key={producto.id} className={styles.card}>
              {producto.categorias && <span className={styles.categoryBadge}>{producto.categorias.nombre}</span>}
              <div className={styles.imageWrapper}>
                <img src={producto.imagen} alt={producto.nombre} className={styles.productImg} />
              </div>
              <div className={styles.cardBody}>
                <span className={styles.brandTag}>{producto.marca}</span>
                <h4>{producto.nombre}</h4>
                <p className={styles.price}>Bs. {producto.precio}</p>
                <button 
                  className={styles.buyBtn} 
                  disabled={addingId === producto.id}
                  onClick={() => handleAddToCart(producto)}
                >
                  {addingId === producto.id ? 'Añadiendo...' : 'Añadir al carrito'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className={styles.footer}>
        © 2026 UrbanStyle — Minimal Streetwear
      </footer>
    </div>
  );
}