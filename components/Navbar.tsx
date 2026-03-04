"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  

  useEffect(() => {
    // 1. Verificamos si ya hay alguien logueado al cargar la página
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };

    getSession();

    // 2. Escuchamos en tiempo real si el usuario entra o sale
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null); // Si entra, user tiene datos. Si sale, es null.
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh(); // Limpia el estado de la página actual
    router.push("/login"); 
  };

  return (
    <nav className="flex justify-between items-center p-4 bg-white shadow-md border-b">
      <div 
        className="font-black text-2xl text-[#1089d3] cursor-pointer" 
        onClick={() => router.push('/')}
      >
        PRO_STORE
      </div>

      <div className="flex items-center gap-6">
        {/* NAVEGACIÓN GENERAL */}
        <Link href="/" className="text-gray-600 font-medium hover:text-[#1089d3]">Inicio</Link>
        
        {/* LÓGICA DE DESAPARICIÓN DEL LOGIN */}
        {!user ? (
          // SI NO HAY USUARIO: Muestra el botón de entrar
          <Link 
            href="/login" 
            className="bg-[#1089d3] text-white px-6 py-2 rounded-full font-bold hover:bg-[#12b1d1] transition-all"
          >
            Login
          </Link>
        ) : (
          // SI HAY USUARIO: El botón de login DESAPARECE y muestra esto
          <div className="flex items-center gap-4 animate-in fade-in duration-500">
            <div className="text-right">
              <p className="text-[10px] text-gray-400 font-bold uppercase">Sesión activa</p>
              <p className="text-sm font-bold text-gray-700">
                {/* Mostramos el usuario guardado en Auth */}
                {user.user_metadata?.usuario || user.email}
              </p>
            </div>
            
            <button 
              onClick={handleLogout}
              className="bg-red-50 text-red-500 p-2 rounded-lg hover:bg-red-500 hover:text-white transition-colors"
              title="Cerrar Sesión"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}