'use client';

import { useEffect, useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { User } from '@supabase/supabase-js';
import Link from 'next/link';
import styles from './pedidos.module.css';

interface ProductoInfo {
  nombre: string;
  marca: string;
}

interface DetallePedido {
  id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  productos: ProductoInfo;
}

interface Pedido {
  id: number;
  usuario_id: string;
  fecha: string;
  total: number;
  estado: string;
  metodo_pago: string;
  direccion_envio: string;
  pedidos_detalle: DetallePedido[];
}

export default function AdministrarPedidosPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = useMemo(
    () => createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ), []
  );

  useEffect(() => {
    const fetchPedidos = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
<<<<<<< HEAD
      // Verificación de seguridad básica
=======
      // Verificación de seguridad básica (puedes mejorarla con RLS en Supabase)
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
      if (!user || user.email !== 'fexen80441@bultoc.com') {
        alert("Acceso denegado. Solo para administradores.");
        router.push('/home');
        return;
      }
      
      setUser(user);

      // Traemos todos los pedidos que YA fueron pagados o procesados
      const { data, error } = await supabase
        .from('pedidos')
        .select(`
          id,
          usuario_id,
          fecha,
          total,
          estado,
          metodo_pago,
          direccion_envio,
          pedidos_detalle (
            id,
            cantidad,
            precio_unitario,
            subtotal,
            productos ( nombre, marca )
          )
        `)
        .neq('estado', 'pendiente') // Excluimos los carritos abandonados
        .order('fecha', { ascending: false }); // Los más recientes primero

      if (error) {
        console.error("Error al cargar pedidos:", error);
      } else {
        setPedidos(data as unknown as Pedido[]);
      }
      setLoading(false);
    };

    fetchPedidos();
  }, [supabase, router]);

  // Función para que el admin cambie el estado del pedido
  const handleActualizarEstado = async (pedidoId: number, nuevoEstado: string) => {
    const { error } = await supabase
      .from('pedidos')
      .update({ estado: nuevoEstado })
      .eq('id', pedidoId);

    if (error) {
      alert("Error al actualizar el estado.");
    } else {
      // Actualizamos el estado local para ver el cambio instantáneamente
      setPedidos(pedidos.map(p => 
        p.id === pedidoId ? { ...p, estado: nuevoEstado } : p
      ));
    }
  };

  if (loading) return <div className={styles.loading}>Cargando panel de pedidos...</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button onClick={() => router.push('/home')} className={styles.backBtn}>← Volver a la Tienda</button>
        <h1>Gestión de Pedidos (Admin)</h1>
      </header>

      {pedidos.length === 0 ? (
        <div className={styles.empty}>No hay pedidos registrados aún.</div>
      ) : (
        <div className={styles.grid}>
          {pedidos.map((pedido) => (
            <div key={pedido.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Pedido #{pedido.id}</h2>
                <span className={styles.date}>
                  {new Date(pedido.fecha).toLocaleDateString('es-BO', { 
                    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                  })}
                </span>
              </div>

              <div className={styles.infoGrid}>
<<<<<<< HEAD
                {/* AQUI MOSTRAMOS EL ID ORIGINAL (El código UUID) */}
                <div className={styles.infoBlock}>
                  <strong>Cliente (ID):</strong>
                  <p className={styles.userId} title={pedido.usuario_id}>
                    {pedido.usuario_id.split('-')[0]}... 
=======
                <div className={styles.infoBlock}>
                  <strong>Cliente (ID):</strong>
                  <p className={styles.userId} title={pedido.usuario_id}>
                    {pedido.usuario_id.split('-')[0]}... {/* Mostramos solo el inicio del UUID */}
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
                  </p>
                </div>
                <div className={styles.infoBlock}>
                  <strong>Método de Pago:</strong>
                  <p>{pedido.metodo_pago}</p>
                </div>
                <div className={styles.infoBlock}>
                  <strong>Dirección:</strong>
                  <p>{pedido.direccion_envio}</p>
                </div>
              </div>

              <div className={styles.productsList}>
                <strong>Productos:</strong>
                <ul>
                  {pedido.pedidos_detalle.map(detalle => (
                    <li key={detalle.id}>
<<<<<<< HEAD
                      {detalle.cantidad}x {detalle.productos?.nombre || 'Producto'} 
=======
                      {detalle.cantidad}x {detalle.productos.nombre} 
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
                      <span className={styles.itemSubtotal}> (Bs. {detalle.subtotal})</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.cardFooter}>
                <div className={styles.totalBlock}>
                  <span>Total:</span>
                  <strong>Bs. {pedido.total}</strong>
                </div>

                <div className={styles.actions}>
                  <label htmlFor={`estado-${pedido.id}`}>Estado:</label>
                  <select 
                    id={`estado-${pedido.id}`}
                    value={pedido.estado}
                    onChange={(e) => handleActualizarEstado(pedido.id, e.target.value)}
                    className={`${styles.statusSelect} ${styles[pedido.estado]}`}
                  >
                    <option value="pagado">Pagado (Por enviar)</option>
                    <option value="enviado">Enviado (En camino)</option>
                    <option value="entregado">Entregado (Finalizado)</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}