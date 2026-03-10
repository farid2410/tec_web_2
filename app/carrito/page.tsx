'use client';

import { useEffect, useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { User } from '@supabase/supabase-js';
import Link from 'next/link';
import styles from './carrito.module.css';

// Interfaces de TypeScript
interface DetallePedido {
  id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  productos: {
    nombre: string;
    imagen: string;
    marca: string;
  };
}

export default function CarritoPage() {
  const router = useRouter();

  // Estados generales
  const [user, setUser] = useState<User | null>(null);
  const [items, setItems] = useState<DetallePedido[]>([]);
  const [pedidoId, setPedidoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [procesando, setProcesando] = useState(false);

  // Estados del Formulario de Pago
  const [direccionEnvio, setDireccionEnvio] = useState('');
  const [metodoPago, setMetodoPago] = useState('');

  const supabase = useMemo(
    () => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), []
  );

  useEffect(() => {
    const fetchCarrito = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
<<<<<<< HEAD
        router.push('/home');
=======
        router.push('/login');
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
        return;
      }
      setUser(user);

      // Buscamos el carrito (pedido en estado 'pendiente')
      const { data, error } = await supabase
        .from('pedidos')
        .select(`
          id,
          pedidos_detalle (
            id,
            cantidad,
            precio_unitario,
            subtotal,
            productos ( nombre, imagen, marca )
          )
        `)
        .eq('usuario_id', user.id)
        .eq('estado', 'pendiente')
        .maybeSingle();

      if (error) console.error("Error al cargar carrito:", error);

      if (data && data.pedidos_detalle) {
        setPedidoId(data.id);
        setItems(data.pedidos_detalle as unknown as DetallePedido[]);
      }
      setLoading(false);
    };

    fetchCarrito();
  }, [supabase, router]);

  // Cálculo dinámico del total
  const totalGeneral = items.reduce((acc, item) => acc + Number(item.subtotal), 0);

  // Eliminar producto del carrito
  const handleRemoveItem = async (detalleId: number) => {
    const confirmacion = window.confirm("¿Deseas eliminar este producto del carrito?");
    if (!confirmacion) return;

    const { error } = await supabase
      .from('pedidos_detalle')
      .delete()
      .eq('id', detalleId);

    if (!error) {
      setItems(items.filter(item => item.id !== detalleId));
    } else {
      alert("Error al eliminar el producto.");
    }
  };

  // Procesar la compra (Checkout)
  const handleFinalizarCompra = async (e: React.FormEvent) => {
    e.preventDefault(); // Evita que la página se recargue

    if (!pedidoId || items.length === 0) {
      alert("Tu carrito está vacío.");
      return;
    }

    if (!direccionEnvio.trim() || !metodoPago) {
      alert("Por favor, completa la dirección de envío y el método de pago.");
      return;
    }

    setProcesando(true);

    try {
      // Actualizamos el registro en la tabla 'pedidos'
      const { error } = await supabase
        .from('pedidos')
        .update({
          estado: 'pagado', // Cambia el estado, cerrando el "carrito"
          total: totalGeneral,
          fecha: new Date().toISOString(),
          metodo_pago: metodoPago,
          direccion_envio: direccionEnvio
        })
        .eq('id', pedidoId);

      if (error) throw error;

      alert("¡Compra realizada con éxito! Tu pedido está siendo procesado.");
      router.push('/home'); // Redirigir al inicio o a una página de "Mis Pedidos"
      
    } catch (error: any) {
      console.error("Error al procesar:", error.message);
      alert("Hubo un error al procesar tu compra. Intenta nuevamente.");
    } finally {
      setProcesando(false);
    }
  };

  if (loading) return <div className={styles.loading}>Cargando tu carrito...</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button onClick={() => router.back()} className={styles.backBtn}>← Volver a la tienda</button>
        <h1>Tu Carrito de Compras</h1>
      </header>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <p>Tu carrito está vacío en este momento.</p>
          <Link href="/home" className={styles.shopBtn}>Explorar Productos</Link>
        </div>
      ) : (
        <div className={styles.content}>
          {/* LISTA DE PRODUCTOS */}
          <div className={styles.list}>
            {items.map((item) => (
              <div key={item.id} className={styles.itemCard}>
                <img src={item.productos.imagen} alt={item.productos.nombre} />
                <div className={styles.itemInfo}>
                  <h3>{item.productos.nombre}</h3>
                  <p>{item.productos.marca}</p>
                  <span className={styles.priceTag}>Bs. {item.precio_unitario} x {item.cantidad}</span>
                </div>
                <div className={styles.itemTotal}>
                  <p className={styles.subtotalText}>Bs. {item.subtotal}</p>
                  <button onClick={() => handleRemoveItem(item.id)} className={styles.deleteBtn}>
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* FORMULARIO Y RESUMEN DE PAGO */}
          <aside className={styles.summary}>
            <h2>Resumen del Pedido</h2>
            
            <div className={styles.summaryRow}>
              <span>Subtotal:</span>
              <span>Bs. {totalGeneral}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>Costo de Envío:</span>
              <span>Gratis</span>
            </div>
            <hr className={styles.divider} />
            <div className={`${styles.summaryRow} ${styles.total}`}>
              <span>Total a Pagar:</span>
              <span>Bs. {totalGeneral}</span>
            </div>

            <form onSubmit={handleFinalizarCompra} className={styles.checkoutForm}>
              <div className={styles.formGroup}>
                <label htmlFor="direccion">Dirección de Envío (link de maps) :</label>
                <textarea 
                  id="direccion"
                  placeholder="Ej: Av. Principal 123, Zona Sur..."
                  value={direccionEnvio}
                  onChange={(e) => setDireccionEnvio(e.target.value)}
                  rows={3}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="metodo">Método de Pago:</label>
                <select 
                  id="metodo"
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value)}
                  required
                >
                  <option value="" disabled>Selecciona un método...</option>
                  <option value="Efectivo al recibir">Efectivo al recibir</option>
                  <option value="Transferencia Bancaria">Transferencia Bancaria</option>
                  <option value="Pago por QR">Pago por QR</option>
                  <option value="Tarjeta de Crédito/Débito">Tarjeta de Crédito/Débito</option>
                </select>
              </div>

              <button 
                type="submit" 
                className={styles.checkoutBtn}
                disabled={procesando}
              >
                {procesando ? 'Procesando pago...' : 'Confirmar y Pagar'}
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}