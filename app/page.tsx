"use client";

import { supabase } from "@/lib/supabase";

export default function Home() {
  const test = async () => {
    const { data, error } = await supabase.auth.getSession();
    console.log(data, error);
  };

  return (
    <button
      onClick={test}
      className="px-4 py-2 bg-black text-white rounded"
    >
      Supabase Test
    </button>
  );
}
