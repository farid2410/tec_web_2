'use client';

import { useEffect, useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { User } from '@supabase/supabase-js';
import Link from 'next/link';
import styles from './categorias.module.css';

interface Categoria {
  id: number;
  nombre: string;
}

interface Producto {
  id: number;
  nombre: string;
  precio: number;
  imagen: string;
  marca: string;
  estado: string;
  categorias: Categoria | null;
}

export default function CategoriasPage() {

  const router = useRouter();

  const supabase = useMemo(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), []
  );

  const [user, setUser] = useState<User | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categoriaActiva, setCategoriaActiva] = useState<number | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const isAdmin = user?.email === 'fexen80441@bultoc.com';

  /* ======================================
        OBTENER CANTIDAD DEL CARRITO
  ====================================== */

  const fetchCartCount = async (userId: string) => {

    const { data } = await supabase
      .from('pedidos')
      .select('id, pedidos_detalle ( cantidad )')
      .eq('usuario_id', userId)
      .eq('estado', 'pendiente')
      .maybeSingle();

    if (!data?.pedidos_detalle) {
      setCartCount(0);
      return;
    }

    const total = data.pedidos_detalle.reduce(
      (acc: number, item: any) => acc + item.cantidad,
      0
    );

    setCartCount(total);
  };

  /* ======================================
            CARGA INICIAL
  ====================================== */

  useEffect(() => {

    const init = async () => {

      const { data: { user }, error } = await supabase.auth.getUser();

      if (error || !user) {
        router.push('/');
        return;
      }

      setUser(user);

      await fetchCartCount(user.id);

      const { data: catData } = await supabase
        .from('categorias')
        .select('id,nombre');

      if (catData) setCategorias(catData);

      const { data: prodData, error: prodError } = await supabase
        .from('productos')
        .select(`
          id,
          nombre,
          precio,
          imagen,
          marca,
          estado,
          categorias ( id, nombre )
        `)
        .eq('estado', 'activo');

      if (!prodError && prodData) {
        setProductos(prodData as Producto[]);
      }

      setLoading(false);
    };

    init();

  }, [router, supabase]);

  /* ======================================
        FILTRO + BUSQUEDA OPTIMIZADA
  ====================================== */

  const productosFiltrados = useMemo(() => {

    let resultado = [...productos];

    if (categoriaActiva !== null) {
      resultado = resultado.filter(
        p => p.categorias?.id === categoriaActiva
      );
    }

    if (!searchTerm.trim()) return resultado;

    const term = searchTerm.toLowerCase().trim();

    resultado = resultado.filter(p =>
      p.nombre.toLowerCase().includes(term) ||
      p.marca.toLowerCase().includes(term)
    );

    resultado.sort((a, b) => {

      const aName = a.nombre.toLowerCase();
      const bName = b.nombre.toLowerCase();

      if (aName === term) return -1;
      if (bName === term) return 1;

      if (aName.startsWith(term)) return -1;
      if (bName.startsWith(term)) return 1;

      return 0;
    });

    return resultado;

  }, [productos, categoriaActiva, searchTerm]);

  /* ======================================
            AÑADIR AL CARRITO
  ====================================== */

  const handleAddToCart = async (producto: Producto) => {

    if (!user) return router.push('/');

    try {

      setAddingId(producto.id);

      let { data: pedido } = await supabase
        .from('pedidos')
        .select('id')
        .eq('usuario_id', user.id)
        .eq('estado', 'pendiente')
        .maybeSingle();

      let pedidoId = pedido?.id;

      if (!pedidoId) {

        const { data: nuevoPedido, error } = await supabase
          .from('pedidos')
          .insert([
            {
              usuario_id: user.id,
              estado: 'pendiente',
              total: 0
            }
          ])
          .select()
          .single();

        if (error) throw error;

        pedidoId = nuevoPedido.id;
      }

      const { data: detalle } = await supabase
        .from('pedidos_detalle')
        .select('id,cantidad')
        .eq('pedido_id', pedidoId)
        .eq('producto_id', producto.id)
        .maybeSingle();

      if (detalle) {

        const nuevaCantidad = detalle.cantidad + 1;

        await supabase
          .from('pedidos_detalle')
          .update({
            cantidad: nuevaCantidad,
            subtotal: nuevaCantidad * producto.precio
          })
          .eq('id', detalle.id);

      } else {

        await supabase
          .from('pedidos_detalle')
          .insert([
            {
              pedido_id: pedidoId,
              producto_id: producto.id,
              cantidad: 1,
              precio_unitario: producto.precio,
              subtotal: producto.precio
            }
          ]);
      }

      await fetchCartCount(user.id);

    } catch (error) {

      console.error('Error carrito:', error);

    } finally {

      setAddingId(null);

    }
  };

  /* ======================================
            LOGOUT
  ====================================== */

  const handleLogout = async () => {

    await supabase.auth.signOut();
    router.push('/');

  };

  /* ======================================
            LOADING
  ====================================== */

  if (loading) {
    return (
      <div className={styles.loading}>
        Cargando colecciones...
      </div>
    );
  }

  /* ======================================
            UI
  ====================================== */

  return (
    <div className={styles.container}>

      {/* NAVBAR */}

      <nav className={styles.navbar}>

        <div className={styles.navLeft}>

          <h1
            className={styles.logo}
            onClick={() => router.push('/home')}
          >
            CruzUrban
          </h1>

          <div className={styles.navLinks}>
            <Link href="/home">Inicio</Link>
            <Link href="/categorias" style={{ fontWeight: 800 }}>
              Categorías
            </Link>
            <Link href="/ubicacion">Ubicación</Link>
          </div>

        </div>

        <div className={styles.navRight}>

          {isAdmin && (
            <div className={styles.adminSection}>
              <Link href="/inventario">Inventario</Link>
              <Link href="/pedidos">Pedidos</Link>
            </div>
          )}

          <Link href="/carrito">
            <div className={styles.cartContainer}>
              🛒 {cartCount > 0 && (
                <span className={styles.badge}>{cartCount}</span>
              )}
            </div>
          </Link>

          <button
            onClick={handleLogout}
            className={styles.logoutBtn}
          >
            Salir
          </button>

        </div>

      </nav>

      {/* CONTENIDO */}

      <div className={styles.content}>

        <header className={styles.pageHeader}>
          <h2>Explorar Categorías</h2>
          <p>Encuentra tu estilo filtrando por nuestras colecciones</p>
        </header>

        {/* BUSCADOR */}

        <div className={styles.searchContainer}>
          <span className={styles.searchIcon}>🔍</span>

          <input
            type="text"
            placeholder="Buscar productos o marcas..."
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* FILTROS */}

        <div className={styles.filtersWrapper}>

          <button
            className={categoriaActiva === null
              ? styles.filterBtnActive
              : styles.filterBtn}
            onClick={() => setCategoriaActiva(null)}
          >
            Todas
          </button>

          {categorias.map(cat => (
            <button
              key={cat.id}
              className={
                categoriaActiva === cat.id
                  ? styles.filterBtnActive
                  : styles.filterBtn
              }
              onClick={() => setCategoriaActiva(cat.id)}
            >
              {cat.nombre}
            </button>
          ))}

        </div>

        {/* PRODUCTOS */}

        <div className={styles.productsGrid}>

          {productosFiltrados.length === 0 ? (

            <div className={styles.emptyState}>
              {searchTerm
                ? `No encontramos "${searchTerm}"`
                : 'No hay productos disponibles'}
            </div>

          ) : (

            productosFiltrados.map(producto => (

              <div key={producto.id} className={styles.card}>

                {producto.categorias &&
                  <span className={styles.categoryBadge}>
                    {producto.categorias.nombre}
                  </span>
                }

                <div className={styles.imageWrapper}>
                  <img
                    src={producto.imagen}
                    alt={producto.nombre}
                    className={styles.productImg}
                  />
                </div>

                <div className={styles.cardBody}>

                  <span className={styles.brandTag}>
                    {producto.marca}
                  </span>

                  <h4>{producto.nombre}</h4>

                  <p className={styles.price}>
                    Bs. {producto.precio}
                  </p>

                  <button
                    className={styles.buyBtn}
                    disabled={addingId === producto.id}
                    onClick={() => handleAddToCart(producto)}
                  >
                    {addingId === producto.id
                      ? 'Añadiendo...'
                      : 'Añadir al carrito'}
                  </button>

                </div>

              </div>

            ))

          )}

        </div>

      </div>

    </div>
  );
}