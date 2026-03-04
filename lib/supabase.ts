import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Esto te dirá en la consola del navegador si la key está llegando o no
console.log("URL detectada:", supabaseUrl);
console.log("Key detectada:", supabaseAnonKey?.substring(0, 10) + "..."); 

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("⚠️ Las variables de entorno no se cargaron correctamente.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);