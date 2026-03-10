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
  const [addedId, setAddedId] = useState<number | null>(null);
  const [navScrolled, setNavScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  const isAdmin = user?.email === 'fexen80441@bultoc.com';

  // Detectar scroll para cambiar estilo del navbar
  useEffect(() => {
    const handleScroll = () => setNavScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
        router.push('/');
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
        const { data: nuevoPedido, error: errorCrear } = await supabase
          .from('pedidos')
          .insert([{ usuario_id: user.id, estado: 'pendiente', total: 0 }])
          .select().single();

        if (errorCrear) throw errorCrear;
        pedidoId = nuevoPedido.id;
      }

      const { data: detalleExistente, error: errorBusqueda } = await supabase
        .from('pedidos_detalle')
        .select('id, cantidad')
        .eq('pedido_id', pedidoId)
        .eq('producto_id', producto.id)
        .maybeSingle();

      if (errorBusqueda) throw errorBusqueda;

      if (detalleExistente) {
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

      await fetchCartCount(user.id);

      // Feedback visual: mostrar "¡Añadido!" brevemente
      setAddedId(producto.id);
      setTimeout(() => setAddedId(null), 1500);

    } catch (err) {
      console.error('Error al añadir al carrito:', err);
    } finally {
      setAddingId(null);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setMenuOpen(false);
  };

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loadingInner}>
          <span className={styles.loadingLogo}>CruzUrban</span>
          <div className={styles.loadingBar}><div className={styles.loadingBarFill} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>

      {/* ── NAVBAR ── */}
      <nav className={`${styles.navbar} ${navScrolled ? styles.navbarScrolled : ''}`}>
        <div className={styles.navLeft}>
          <span className={styles.logo} onClick={() => router.push('/home')}>
            Cruz<span className={styles.logoAccent}>Urban</span>
          </span>
          <div className={`${styles.navLinks} ${menuOpen ? styles.navLinksOpen : ''}`}>
            <Link href="/categorias">Categorías</Link>
            <span onClick={() => scrollToSection('ubicacion')}>Ubicación</span>
            <span onClick={() => scrollToSection('redes')}>Redes</span>
          </div>
        </div>

        <div className={styles.navRight}>
          {isAdmin && (
            <div className={styles.adminSection}>
              <Link href="/pedidos">Pedidos</Link>
              <Link href="/estadisticas">Estadísticas</Link>
              <Link href="/inventario">Inventario</Link>
            </div>
          )}

          <Link href="/carrito" className={styles.cartLink}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </svg>
            {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
          </Link>

          <span className={styles.userEmail}>{user?.email}</span>
          <button onClick={handleLogout} className={styles.logoutBtn}>Salir</button>

          {/* Hamburguesa móvil */}
          <button
            className={styles.hamburger}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menú"
          >
            <span className={menuOpen ? styles.barOpen : ''} />
            <span className={menuOpen ? styles.barOpen : ''} />
            <span className={menuOpen ? styles.barOpen : ''} />
          </button>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <p className={styles.heroLabel}>Colección 2026</p>
          <h2 className={styles.heroTitle}>
            Moda Urbana<br />
            <span className={styles.heroTitleOutline}>sin límites</span>
          </h2>
          <p className={styles.heroSub}>Lo mejor del streetwear minimal, directo a vos.</p>
          <div className={styles.heroCtas}>
            <button className={styles.heroBtn} onClick={() => scrollToSection('productos')}>
              Ver Productos
            </button>
            <Link href="/categorias" className={styles.heroBtnSecondary}>
              Explorar categorías →
            </Link>
          </div>
        </div>
        <div className={styles.heroDecor} aria-hidden="true">
          <div className={styles.heroDot} />
          <div className={styles.heroDot} />
          <div className={styles.heroDot} />
        </div>
      </section>

      {/* ── PRODUCTOS ── */}
      <section id="productos" className={styles.productsSection}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>Catálogo</span>
          <h3>Productos Destacados</h3>
        </div>

        {productos.length === 0 ? (
          <p className={styles.emptyState}>No hay productos disponibles por el momento.</p>
        ) : (
          <div className={styles.productsGrid}>
            {productos.map((producto) => (
              <article key={producto.id} className={styles.card}>
                {producto.categorias && (
                  <span className={styles.categoryBadge}>{producto.categorias.nombre}</span>
                )}
                <div className={styles.imageWrapper}>
                  <img
                    src={producto.imagen}
                    alt={producto.nombre}
                    className={styles.productImg}
                    loading="lazy"
                  />
                </div>
                <div className={styles.cardBody}>
                  <span className={styles.brandTag}>{producto.marca}</span>
                  <h4>{producto.nombre}</h4>
                  <p className={styles.price}>Bs. {producto.precio.toLocaleString('es-BO')}</p>
                  <button
                    className={`${styles.buyBtn} ${addedId === producto.id ? styles.buyBtnSuccess : ''}`}
                    disabled={addingId === producto.id}
                    onClick={() => handleAddToCart(producto)}
                  >
                    {addingId === producto.id
                      ? 'Añadiendo...'
                      : addedId === producto.id
                        ? '✓ ¡Añadido!'
                        : 'Añadir al carrito'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ── UBICACIÓN + REDES ── */}
      <section className={styles.infoBottom}>
        <div id="ubicacion" className={styles.infoBox}>
          <div className={styles.mapContainer}>
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3807.6534273575!2d-66.1884734!3d-17.3562304!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x93e375d045952e9b%3A0xc49c95d3a54b655a!2sAv.%20Sim%C3%B3n%20L%C3%B3pez%20%26%20Beijing%2C%20Cochabamba!5e0!3m2!1ses!2sbo!4v1710000000000!5m2!1ses!2sbo"
              width="100%"
              height="200"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Ubicación de CruzUrban"
            />
          </div>
          <div className={styles.infoContent}>
            <span className={styles.sectionLabel}>📍 Nuestra Ubicación</span>
            <p>Visítanos en nuestra tienda física y probate las mejores prendas de la colección.</p>
            <div className={styles.detail}>
              <strong>Dirección</strong>
              Av. Simón López y Beijing, Cochabamba, Bolivia.
            </div>
            <div className={styles.detail}>
              <strong>Horarios</strong>
              Lunes a Sábado · 09:00 – 19:00 hrs.
            </div>
          </div>
        </div>

        <div id="redes" className={styles.infoBox}>
          <div className={styles.infoContent}>
            <span className={styles.sectionLabel}>📱 Redes Sociales</span>
            <p>Entérate de nuestros lanzamientos y descuentos exclusivos antes que nadie.</p>
            <div className={styles.socialGrid}>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className={styles.socialCard}>
                <span className={styles.socialIcon}>📸</span>
                <span>Instagram</span>
              </a>
              <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className={styles.socialCard}>
                <span className={styles.socialIcon}>🎵</span>
                <span>TikTok</span>
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className={styles.socialCard}>
                <span className={styles.socialIcon}>📘</span>
                <span>Facebook</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className={styles.footer}>
        <span className={styles.footerLogo}>CruzUrban</span>
        <span className={styles.footerCopy}>© 2026 UrbanStyle — Minimal Streetwear</span>
      </footer>
    </div>
  );
}