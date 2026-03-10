'use client';

import { useEffect, useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import styles from './estadisticas.module.css';

// Interfaces estables para TypeScript
interface DetalleVenta {
  cantidad: number;
  productos: { nombre: string } | null;
  pedidos: { estado: string } | null;
}

interface DatosGrafica {
  nombre: string;
  ventas: number;
}

export default function EstadisticasPage() {
  const router = useRouter();
  const [datosVentas, setDatosVentas] = useState<DatosGrafica[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = useMemo(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ), []);

  useEffect(() => {
    const cargarEstadisticas = async () => {
      // 1. Validar que solo el administrador pueda ver esto
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email !== 'fexen80441@bultoc.com') {
        router.push('/');
        return;
      }

      // 2. Traer todos los detalles de pedidos cuyo estado sea 'entregado'
      // Usamos un inner join con pedidos para asegurar que solo contamos ventas finalizadas
      const { data, error } = await supabase
        .from('pedidos_detalle')
        .select(`
          cantidad,
          productos ( nombre ),
          pedidos!inner ( estado )
        `)
        .eq('pedidos.estado', 'entregado'); // <-- CAMBIO AQUI: Ahora filtra por 'entregado'

      if (error) {
        console.error("Error cargando estadísticas:", error);
        setLoading(false);
        return;
      }

      // 3. Procesar los datos: Agrupar cantidades por producto
      const mapaVentas = new Map<string, number>();
      
      (data as unknown as DetalleVenta[]).forEach((item) => {
        const nombreProducto = item.productos?.nombre || 'Producto Desconocido';
        const cantidadActual = mapaVentas.get(nombreProducto) || 0;
        mapaVentas.set(nombreProducto, cantidadActual + item.cantidad);
      });

      // 4. Convertir el mapa en un Array, ordenarlo de mayor a menor venta
      const arrayVentas = Array.from(mapaVentas, ([nombre, ventas]) => ({
        nombre,
        ventas
      })).sort((a, b) => b.ventas - a.ventas);

      setDatosVentas(arrayVentas);
      setLoading(false);
    };

    cargarEstadisticas();
  }, [router, supabase]);

  if (loading) return <div className={styles.loading}>Procesando métricas...</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button onClick={() => router.push('/home')} className={styles.backBtn}>← Volver</button>
        <div>
          <h1>Métricas de Ventas</h1>
          <p className={styles.subtitle}>Productos más vendidos (Solo pedidos entregados/finalizados)</p>
        </div>
      </header>

      {datosVentas.length === 0 ? (
        <div className={styles.emptyState}>
          Aún no hay ventas registradas o entregadas para generar estadísticas.
        </div>
      ) : (
        <div className={styles.grid}>
          
          {/* GRÁFICA DE BARRAS */}
          <div className={styles.chartCard}>
            <h3>Top Productos (Unidades Vendidas)</h3>
            <div className={styles.chartWrapper}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={datosVentas} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaeaea" />
                  <XAxis dataKey="nombre" tick={{ fill: '#888', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#888', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#f4f4f4' }} 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="ventas" fill="#111" radius={[6, 6, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* TABLA DE DATOS */}
          <div className={styles.tableCard}>
            <h3>Desglose de Ventas</h3>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Posición</th>
                  <th>Producto</th>
                  <th className={styles.textRight}>Unidades Vendidas</th>
                </tr>
              </thead>
              <tbody>
                {datosVentas.map((item, index) => (
                  <tr key={index}>
                    <td>
                      <span className={index < 3 ? styles.topRank : styles.normalRank}>
                        #{index + 1}
                      </span>
                    </td>
                    <td><strong>{item.nombre}</strong></td>
                    <td className={styles.textRight}>{item.ventas} u.</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      )}
    </div>
  );
}