'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import styles from './usuarios.module.css';

// Interfaz adaptada a la respuesta real de Supabase Auth
interface UsuarioAuth {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string;
}

export default function UsuariosAdminPage() {
  const [usuarios, setUsuarios] = useState<UsuarioAuth[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    const verificarYcargar = async () => {
      // 1. Verificación de Seguridad
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email !== 'fexen80441@bultoc.com') {
        router.push('/home');
        return;
      }

      // 2. Llamada a nuestra API Segura en el servidor
      try {
        const response = await fetch('/api/usuarios');
        
        // Verificamos si la respuesta es realmente JSON para evitar el error "Unexpected token '<'"
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
          const data = await response.json();
          
          if (response.ok) {
            setUsuarios(data);
          } else {
            console.error("Error cargando usuarios:", data.error);
            setErrorMsg(data.error || "Error de base de datos en Supabase");
          }
        } else {
          console.error("La API no devolvió un JSON válido. Revisa el servidor.");
          setErrorMsg("Error del servidor: La respuesta no es JSON válido.");
        }
      } catch (error) {
        console.error("Error de red:", error);
        setErrorMsg("Error de red al intentar conectar con la API.");
      }
      
      setLoading(false);
    };

    verificarYcargar();
  }, [router, supabase]);

  if (loading) return <div className={styles.loading}>Cargando usuarios del sistema...</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button onClick={() => router.push('/home')} className={styles.backBtn}>← Volver a la Tienda</button>
        <h1>Gestión de Accesos (Supabase Auth)</h1>
        <p>Mostrando usuarios registrados en el sistema.</p>
      </header>

      {errorMsg ? (
        <div style={{ color: 'red', padding: '20px', background: '#fee', borderRadius: '8px' }}>
          <strong>Error:</strong> {errorMsg}
          <p style={{ fontSize: '0.85rem', marginTop: '10px', color: '#333' }}>
            Asegúrate de que la variable <code>SUPABASE_SERVICE_ROLE_KEY</code> en tu archivo <code>.env.local</code> sea la correcta (NO la clave pública anónima).
          </p>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          <table className={styles.userTable}>
            <thead>
              <tr>
                <th>ID Supabase</th>
                <th>Email</th>
                <th>Fecha Registro</th>
                <th>Último Acceso</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontSize: '0.8rem', color: '#666' }}>{u.id}</td>
                  <td style={{ fontWeight: 'bold' }}>{u.email}</td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>{u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString() : 'Nunca'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      <p style={{ marginTop: '20px', fontSize: '0.9rem', color: '#666' }}>
        * Por políticas estrictas de seguridad de Supabase, la eliminación y suspensión de correos se gestiona directamente desde el Dashboard de Supabase.
      </p>
    </div>
  );
}