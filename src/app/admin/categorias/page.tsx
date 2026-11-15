'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import Link from 'next/link';

interface CategoriaDoc {
  id: string;
  nombre: string;
  slug: string;
  orden: number;
  subcategorias: string[];
}

export default function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState<CategoriaDoc[]>([]);
  const [cargando, setCargando] = useState(true);

  // Estados para nueva categoría
  const [nuevoId, setNuevoId] = useState('');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoOrden, setNuevoOrden] = useState('1');

  // Estados para editar subcategorías de una categoría específica
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<CategoriaDoc | null>(null);
  const [nuevaSubcatInput, setNuevaSubcatInput] = useState('');

  // Cargar categorías
  const cargarCategorias = async () => {
    try {
      setCargando(true);
      const querySnapshot = await getDocs(collection(db, 'configuracion_categorias'));
      const lista: CategoriaDoc[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        lista.push({
          id: docSnap.id,
          nombre: data.nombre || docSnap.id,
          slug: data.slug || docSnap.id,
          orden: data.orden || 1,
          subcategorias: data.subcategorias || [],
        });
      });
      // Ordenar por el campo orden
      lista.sort((a, b) => a.orden - b.orden);
      setCategorias(lista);
      if (lista.length > 0 && !categoriaSeleccionada) {
        setCategoriaSeleccionada(lista[0]);
      }
    } catch (error) {
      console.error('Error al cargar categorías:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarCategorias();
  }, []);

  // Crear una categoría principal nueva
  const handleCrearCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = nuevoId.toLowerCase().trim().replace(/\s+/g, '-');
    if (!slug || !nuevoNombre.trim()) {
      alert('Por favor ingresa un ID (slug) y un nombre válido.');
      return;
    }

    try {
      const docRef = doc(db, 'configuracion_categorias', slug);
      await setDoc(docRef, {
        nombre: nuevoNombre.trim(),
        slug: slug,
        orden: Number(nuevoOrden) || 1,
        subcategorias: [],
        actualizadoEn: serverTimestamp(),
      });

      alert('¡Categoría creada con éxito!');
      setNuevoId('');
      setNuevoNombre('');
      cargarCategorias();
    } catch (error) {
      console.error('Error al crear categoría:', error);
      alert('Ocurrió un error al crear la categoría.');
    }
  };

  // Agregar subcategoría a la categoría seleccionada
  const handleAgregarSubcategoria = async () => {
    if (!categoriaSeleccionada || !nuevaSubcatInput.trim()) return;

    const subcatTrim = nuevaSubcatInput.trim();
    if (categoriaSeleccionada.subcategorias.includes(subcatTrim)) {
      alert('Esta subcategoría ya existe en esta categoría.');
      return;
    }

    const subcategoriasActualizadas = [...categoriaSeleccionada.subcategorias, subcatTrim];

    try {
      const docRef = doc(db, 'configuracion_categorias', categoriaSeleccionada.id);
      await setDoc(docRef, { subcategorias: subcategoriasActualizadas }, { merge: true });

      // Actualizar estado local
      const catActualizada = { ...categoriaSeleccionada, subcategorias: subcategoriasActualizadas };
      setCategoriaSeleccionada(catActualizada);
      setCategorias(categorias.map((c) => (c.id === catActualizada.id ? catActualizada : c)));
      setNuevaSubcatInput('');
      alert('Subcategoría agregada con éxito.');
    } catch (error) {
      console.error('Error al agregar subcategoría:', error);
      alert('No se pudo guardar la subcategoría.');
    }
  };

  // Eliminar subcategoría
  const handleEliminarSubcategoria = async (subcatAEliminar: string) => {
    if (!categoriaSeleccionada) return;

    const subcategoriasActualizadas = categoriaSeleccionada.subcategorias.filter((s) => s !== subcatAEliminar);

    try {
      const docRef = doc(db, 'configuracion_categorias', categoriaSeleccionada.id);
      await setDoc(docRef, { subcategorias: subcategoriasActualizadas }, { merge: true });

      const catActualizada = { ...categoriaSeleccionada, subcategorias: subcategoriasActualizadas };
      setCategoriaSeleccionada(catActualizada);
      setCategorias(categorias.map((c) => (c.id === catActualizada.id ? catActualizada : c)));
    } catch (error) {
      console.error('Error al eliminar subcategoría:', error);
      alert('No se pudo eliminar la subcategoría.');
    }
  };

  // Eliminar categoría completa
  const handleEliminarCategoria = async (idCat: string) => {
    if (!confirm('¿Estás seguro de eliminar esta categoría principal?')) return;

    try {
      await deleteDoc(doc(db, 'configuracion_categorias', idCat));
      alert('Categoría eliminada.');
      cargarCategorias();
      setCategoriaSeleccionada(null);
    } catch (error) {
      console.error('Error al eliminar categoría:', error);
      alert('No se pudo eliminar la categoría.');
    }
  };

  if (cargando) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <p className="text-xs uppercase tracking-widest text-gray-400 animate-pulse">Cargando gestión de categorías...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FDFBF7] py-12 px-6 text-[#1A1A1A]">
      <div className="max-w-5xl mx-auto space-y-10">
        
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-gray-200 pb-6">
          <div>
            <span className="text-[10px] tracking-[0.3em] uppercase text-gray-500 block font-sans">
              PANEL DE ADMINISTRACIÓN
            </span>
            <h1 className="font-serif text-3xl">Gestión de Categorías y Subcategorías</h1>
          </div>
          <Link
            href="/admin/productos"
            className="text-xs uppercase tracking-widest text-gray-600 hover:text-black font-medium transition-colors"
          >
            ← Volver a Productos
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* COLUMNA IZQUIERDA: Listado y Creación de Categorías Principales */}
          <div className="md:col-span-5 space-y-6">
            
            {/* Formulario Nueva Categoría */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h2 className="font-serif text-lg border-b border-gray-100 pb-2">Nueva Categoría Principal</h2>
              
              <form onSubmit={handleCrearCategoria} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">ID / Slug (ej. salas, comedores)</label>
                  <input
                    type="text"
                    required
                    value={nuevoId}
                    onChange={(e) => setNuevoId(e.target.value)}
                    placeholder="ej. exteriores"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#8C6D53]"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Nombre Visible (ej. Exteriores)</label>
                  <input
                    type="text"
                    required
                    value={nuevoNombre}
                    onChange={(e) => setNuevoNombre(e.target.value)}
                    placeholder="ej. Muebles de Exterior"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#8C6D53]"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Orden en el Menú (número)</label>
                  <input
                    type="number"
                    required
                    value={nuevoOrden}
                    onChange={(e) => setNuevoOrden(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#8C6D53]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#1A1A1A] text-white py-3 rounded-xl uppercase tracking-widest font-semibold hover:bg-[#8C6D53] transition-colors"
                >
                  Crear Categoría
                </button>
              </form>
            </div>

            {/* Lista de Categorías */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h2 className="font-serif text-lg border-b border-gray-100 pb-2">Categorías Actuales</h2>
              
              <div className="space-y-2">
                {categorias.map((cat) => {
                  const esSeleccionada = categoriaSeleccionada?.id === cat.id;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => setCategoriaSeleccionada(cat)}
                      className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                        esSeleccionada ? 'border-[#8C6D53] bg-[#8C6D53]/5 font-semibold' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-serif">{cat.nombre}</p>
                        <span className="text-[10px] text-gray-400">/{cat.slug} · {cat.subcategorias.length} subcategorías</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEliminarCategoria(cat.id);
                        }}
                        className="text-red-500 hover:text-red-700 text-xs px-2 py-1 font-bold"
                      >
                        🗑️
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* COLUMNA DERECHA: Gestión de Subcategorías de la Categoría Seleccionada */}
          <div className="md:col-span-7">
            {categoriaSeleccionada ? (
              <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm space-y-6">
                
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C6D53] font-semibold">
                    Categoría Activa
                  </span>
                  <h2 className="font-serif text-2xl text-[#1A1A1A]">
                    {categoriaSeleccionada.nombre}
                  </h2>
                </div>

                {/* Agregar Subcategoría */}
                <div className="space-y-3 pt-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold">
                    Añadir nueva subcategoría
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nuevaSubcatInput}
                      onChange={(e) => setNuevaSubcatInput(e.target.value)}
                      placeholder="ej. Sofás Modulares"
                      className="flex-1 p-3 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#8C6D53]"
                    />
                    <button
                      type="button"
                      onClick={handleAgregarSubcategoria}
                      className="bg-[#1A1A1A] text-white px-5 py-3 rounded-xl text-xs uppercase tracking-wider font-semibold hover:bg-[#8C6D53] transition-colors"
                    >
                      Agregar
                    </button>
                  </div>
                </div>

                {/* Listado de Subcategorías existentes */}
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-gray-500">
                    Subcategorías registradas ({categoriaSeleccionada.subcategorias.length})
                  </h3>

                  {categoriaSeleccionada.subcategorias.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No hay subcategorías registradas en esta sección.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {categoriaSeleccionada.subcategorias.map((sub, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 bg-[#FAF9F6] border border-gray-200 px-3 py-2 rounded-xl text-xs font-medium"
                        >
                          <span>{sub}</span>
                          <button
                            type="button"
                            onClick={() => handleEliminarSubcategoria(sub)}
                            className="text-red-500 hover:text-red-700 font-bold ml-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="bg-white rounded-2xl p-12 border border-gray-100 shadow-sm text-center text-gray-400">
                <p className="text-sm">Selecciona una categoría de la izquierda para ver y editar sus subcategorías.</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </main>
  );
}