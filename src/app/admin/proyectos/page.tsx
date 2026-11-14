'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import Link from 'next/link';
import Image from 'next/image';
import { db } from '@/app/lib/firebase';

interface Proyecto {
  id: string;
  titulo: string;
  subtitulo: string;
  categoria: string;
  imagen: string;
  esBannerPrincipal?: boolean;
}

export default function ListaProyectosPage() {
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [cargando, setCargando] = useState(true);

  const obtenerProyectos = async () => {
    try {
      setCargando(true);
      const q = query(collection(db, 'proyectos'), orderBy('creadoEn', 'desc'));
      const querySnapshot = await getDocs(q);
      const lista: Proyecto[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        lista.push({
          id: docSnap.id,
          titulo: data.titulo || '',
          subtitulo: data.subtitulo || '',
          categoria: data.categoria || '',
          imagen: data.imagen || '',
          esBannerPrincipal: data.esBannerPrincipal || false,
        });
      });
      setProyectos(lista);
    } catch (error) {
      console.error('Error al cargar proyectos:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    obtenerProyectos();
  }, []);

  const eliminarProyecto = async (id: string, titulo: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar el proyecto "${titulo}"?`)) return;

    try {
      await deleteDoc(doc(db, 'proyectos', id));
      setProyectos((prev) => prev.filter((p) => p.id !== id));
      alert('Proyecto eliminado con éxito.');
    } catch (error) {
      console.error('Error al eliminar:', error);
      alert('Hubo un error al intentar eliminar el proyecto.');
    }
  };

  return (
    <main className="min-h-screen bg-[#FDFBF7] py-12 px-6">
      <div className="max-w-5xl mx-auto">
        
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 border-b border-gray-200 pb-6">
          <div>
            <span className="text-[10px] tracking-[0.3em] uppercase text-gray-500 block font-sans">
              PANEL DE ADMINISTRACIÓN
            </span>
            <h1 className="font-serif text-3xl text-[#1A1A1A]">Gestión de Proyectos</h1>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="text-xs uppercase tracking-widest text-gray-600 hover:text-black font-medium transition-colors"
            >
              ← Volver al Dashboard
            </Link>
            <Link
              href="/admin/proyectos/nuevo"
              className="bg-[#1A1A1A] text-white px-5 py-3 rounded-xl text-xs uppercase tracking-widest font-semibold hover:bg-[#8C6D53] transition-colors shadow-sm"
            >
              + Nuevo Proyecto
            </Link>
          </div>
        </div>

        {/* Listado */}
        {cargando ? (
          <div className="text-center py-20">
            <p className="text-xs uppercase tracking-widest text-gray-500 animate-pulse">Cargando proyectos...</p>
          </div>
        ) : proyectos.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm space-y-4">
            <p className="text-sm text-gray-600 font-medium">No hay proyectos registrados todavía.</p>
            <Link
              href="/admin/proyectos/nuevo"
              className="inline-block text-xs uppercase tracking-widest text-[#8C6D53] font-semibold hover:underline"
            >
              Crea tu primer proyecto aquí →
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="divide-y divide-gray-100">
              {proyectos.map((proyecto) => (
                <div key={proyecto.id} className="p-4 sm:p-6 flex items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
                  
                  {/* Info básica + Imagen */}
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                      {proyecto.imagen && (
                        <Image src={proyecto.imagen} alt={proyecto.titulo} fill className="object-cover" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-serif text-base text-[#1A1A1A] font-medium">{proyecto.titulo}</h2>
                        {proyecto.esBannerPrincipal && (
                          <span className="bg-[#8C6D53]/10 text-[#8C6D53] text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold">
                            Banner Principal
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{proyecto.subtitulo}</p>
                      <span className="inline-block bg-gray-100 text-gray-600 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md mt-2 font-medium">
                        {proyecto.categoria}
                      </span>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <Link
                      href={`/admin/proyectos/${proyecto.id}`}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-[#1A1A1A] rounded-xl text-xs uppercase tracking-wider font-semibold transition-colors"
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      onClick={() => eliminarProyecto(proyecto.id, proyecto.titulo)}
                      className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs uppercase tracking-wider font-semibold transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}