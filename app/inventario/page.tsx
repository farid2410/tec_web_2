'use client';

import { useEffect, useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import styles from './inventario.module.css';

interface Categoria {
  id: number;
  nombre: string;
}

interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  marca: string;
  imagen: string;
  estado: string;
  categoria_id: number;
  categorias: { nombre: string } | null;
}

export default function InventarioPage() {

  const router = useRouter();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [marca, setMarca] = useState('');
  const [imagen, setImagen] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [guardando, setGuardando] = useState(false);

  const supabase = useMemo(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    ),
    []
  );

  /* =========================
      CARGAR PRODUCTOS
  ========================== */

  const fetchProductos = async () => {
    const { data, error } = await supabase
      .from('productos')
      .select('id, nombre, descripcion, precio, stock, marca, imagen, categoria_id, estado, categorias(nombre)')
      .order('id', { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    if (data) {
      setProductos(data as unknown as Producto[]);
    }
  };

  /* =========================
      INIT
  ========================== */

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (user?.email !== 'fexen80441@bultoc.com') {
        router.push('/');
        return;
      }

      const { data: catData } = await supabase
        .from('categorias')
        .select('id, nombre');

      if (catData) {
        setCategorias(catData as Categoria[]);
      }

      await fetchProductos();
      setLoading(false);
    };

    init();
  }, [router, supabase]);

  /* =========================
      GUARDAR / ACTUALIZAR PRODUCTO
  ========================== */

  const handleGuardarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);

    const datosProducto = {
      nombre,
      descripcion,
      precio: parseFloat(precio),
      stock: parseInt(stock),
      marca,
      imagen,
      categoria_id: parseInt(categoriaId),
      estado: 'activo'
    };

    let errorDb;

    if (editandoId) {
      const { error } = await supabase.from('productos').update(datosProducto).eq('id', editandoId);
      errorDb = error;
    } else {
      const { error } = await supabase.from('productos').insert([datosProducto]);
      errorDb = error;
    }

    if (errorDb) {
      alert("Error al guardar: " + errorDb.message);
    } else {
      alert(editandoId ? "Producto actualizado correctamente" : "Producto agregado correctamente");
      cancelarEdicion();
      await fetchProductos();
    }

    setGuardando(false);
  };

  /* =========================
      ACCIONES DE LA TABLA
  ========================== */

  const cargarParaEditar = (producto: Producto) => {
    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setDescripcion(producto.descripcion || '');
    setPrecio(producto.precio.toString());
    setStock(producto.stock.toString());
    setMarca(producto.marca);
    setImagen(producto.imagen || '');
    setCategoriaId(producto.categoria_id ? producto.categoria_id.toString() : '');
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setNombre('');
    setDescripcion('');
    setPrecio('');
    setStock('');
    setMarca('');
    setImagen('');
    setCategoriaId('');
  };

  const handleReducirStock = async (id: number, stockActual: number) => {
    const input = window.prompt(`¿Cuánto stock deseas eliminar de este producto?\n(Stock actual: ${stockActual})`);
    
    if (!input) return; 

    const cantidadRestar = parseInt(input);

    if (isNaN(cantidadRestar) || cantidadRestar <= 0) {
      alert("Por favor, ingresa un número válido mayor a 0.");
      return;
    }

    if (cantidadRestar > stockActual) {
      alert("No puedes eliminar más stock del que tienes actualmente.");
      return;
    }

    const nuevoStock = stockActual - cantidadRestar;

    const { error } = await supabase
      .from('productos')
      .update({ stock: nuevoStock })
      .eq('id', id);

    if (error) {
      alert("Error al actualizar el stock: " + error.message);
    } else {
      await fetchProductos();
    }
  };

  const productosFiltrados = productos.filter((p) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      p.nombre.toLowerCase().includes(term) ||
      p.marca.toLowerCase().includes(term) ||
      (p.categorias?.nombre || '').toLowerCase().includes(term)
    );
  });

  /* =========================
      LOADING
  ========================== */

  if (loading) {
    return (
      <div className={styles.loading}>
        Cargando panel de inventario...
      </div>
    );
  }

  /* =========================
      UI
  ========================== */

  return (
    <div className={styles.container}>

      <header className={styles.header}>
        <button onClick={() => router.push('/home')} className={styles.backBtn}>
          ← Volver
        </button>
        <h1>Gestión de Inventario</h1>
      </header>

      <div className={styles.grid}>

        {/* FORMULARIO */}
        <div className={styles.formContainer}>

          <h3>{editandoId ? 'Editar Producto' : 'Añadir Nuevo Producto'}</h3>

          <form onSubmit={handleGuardarProducto} className={styles.form}>

            <div className={styles.inputGroup}>
              <label>Nombre del Producto</label>
              <input required value={nombre} onChange={(e) => setNombre(e.target.value)} className={styles.input} />
            </div>

            <div className={styles.row}>
              <div className={styles.inputGroup}>
                <label>Precio (Bs.)</label>
                <input required type="number" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} className={styles.input} />
              </div>
              <div className={styles.inputGroup}>
                <label>Stock</label>
                <input required type="number" value={stock} onChange={(e) => setStock(e.target.value)} className={styles.input} />
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.inputGroup}>
                <label>Marca</label>
                <input required value={marca} onChange={(e) => setMarca(e.target.value)} className={styles.input} />
              </div>
              <div className={styles.inputGroup}>
                <label>Categoría</label>
                <select required value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className={styles.input}>
                  <option value="">Seleccione...</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.inputGroup}>
              <label>URL de la Imagen</label>
              <input required type="url" placeholder="https://..." value={imagen} onChange={(e) => setImagen(e.target.value)} className={styles.input} />
            </div>

            <div className={styles.inputGroup}>
              <label>Descripción</label>
              <textarea rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={styles.input} />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button type="submit" disabled={guardando} className={styles.submitBtn} style={{ flex: 1 }}>
                {guardando ? 'Guardando...' : (editandoId ? 'Actualizar Producto' : 'Guardar Producto')}
              </button>
              
              {editandoId && (
                <button type="button" onClick={cancelarEdicion} className={styles.submitBtn} style={{ background: '#e74c3c', flex: 1 }}>
                  Cancelar
                </button>
              )}
            </div>

          </form>
        </div>

        {/* TABLA */}
        <div className={styles.tableContainer}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ margin: 0, border: 'none', padding: 0 }}>
              Productos Registrados ({productosFiltrados.length})
            </h3>
            
            <input 
              type="text" 
              placeholder="🔍 Buscar producto..." 
              className={styles.input}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '250px' }}
            />
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Producto</th>
                <th>Marca</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Precio</th>
                <th style={{ textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {productosFiltrados.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td><strong>{p.nombre}</strong></td>
                  <td>{p.marca}</td>
                  <td>{p.categorias?.nombre || 'N/A'}</td>
                  <td>
                    <span className={p.stock > 5 ? styles.stockOk : styles.stockLow}>
                      {p.stock}
                    </span>
                  </td>
                  <td>Bs. {p.precio}</td>
                  
                  <td style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                    <button 
                      onClick={() => cargarParaEditar(p)}
                      style={{ background: '#111', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                      title="Editar Producto"
                    >
                      ✏️ Editar
                    </button>
                    <button 
                      onClick={() => handleReducirStock(p.id, p.stock)}
                      style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                      title="Reducir Stock"
                    >
                      - Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
      </div>
    </div>
  );
}