'use client';

import { useState, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import './login.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();

  // 1. Validamos que las variables existan antes de inicializar para evitar que 'auth' sea undefined
  const supabase = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      console.error("Faltan las variables de entorno de Supabase.");
      return null;
    }

    return createBrowserClient(url, key);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Si el cliente no se inicializó correctamente, detenemos la ejecución
    if (!supabase) {
      alert("Error de configuración: Verifica tu archivo .env.local");
      return;
    }

    setLoading(true);

    try {
      // 2. Usamos el método signInWithPassword directamente sobre supabase.auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        alert("Error: " + error.message);
        setLoading(false);
      } else if (data?.user) {
        router.push('/home'); 
        router.refresh();
      }
    } catch (err) {
      console.error("Error en la petición:", err);
      setLoading(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="container">
        <div className="heading">Sign In</div>
        <form className="form" onSubmit={handleLogin}>
          <input
            required
            className="input"
            type="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            required
            className="input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
<<<<<<< HEAD
          
=======
          <span className="forgot-password">
            <a href="#">Forgot Password ?</a>
          </span>
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
          <button 
            className="login-button" 
            type="submit" 
            disabled={loading}
          >
            {loading ? "Verificando..." : "Sign In"}
          </button>
        </form>

        <div className="social-account-container">
<<<<<<< HEAD
          <span className="title">
            <a href="registro">Crear cuenta</a>
          </span>
=======
          <span className="title">Or Sign in with</span>
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
          <div className="social-accounts">
            {/* ... Iconos sociales ... */}
          </div>
        </div>
        <span className="agreement">
<<<<<<< HEAD
          <a href="#">Acuerdo de licencia de usuario</a>
=======
          <a href="#">Learn user licence agreement</a>
>>>>>>> 09705b5ef8f29b3fac8a118095fc06c0caca9ac8
        </span>
      </div>
    </div>
  );
}