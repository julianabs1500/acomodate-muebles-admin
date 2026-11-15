'use client';

import { useState, useEffect, use } from 'react';
import { doc, getDoc, updateDoc, serverTimestamp, getDocs, collection } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { db, storage } from '@/app/lib/firebase';

interface CategoriaDoc {
  id: string;
  nombre: string;
  slug: string;
  subcategorias: string[];
}

interface ColorItem {
  nombre: string;
  codigoHex: string;
}

export default function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const { id } = resolvedParams;
  const router = useRouter();

  // Estados para categorías dinámicas
  const [categoriasLista, setCategoriasLista] = useState<CategoriaDoc[]>([]);
  const [subcategoriasDisponibles, setSubcategoriasDisponibles] = useState<string[]>([]);

  // Campos básicos
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [subcategoria, setSubcategoria] = useState('');
  const [precio, setPrecio] = useState('');
  const [descripcion, setDescripcion] = useState('');

  // Medidas y Materiales
  const [alto, setAlto] = useState('');
  const [ancho, setAncho] = useState('');
  const [profundidad, setProfundidad] = useState('');
  const [estructura, setEstructura] = useState('');
  const [tapiz, setTapiz] = useState('');
  const [patas, setPatas] = useState('');

  // Colores
  const [coloresLista, setColoresLista] = useState<ColorItem[]>([]);
  const [colorNombreInput, setColorNombreInput] = useState('');
  const [colorHexInput, setColorHexInput] = useState('#8C6D53');

  // Imágenes de materiales / texturas
  const [imagenesMaterialesActuales, setImagenesMaterialesActuales] = useState<string[]>([]);
  const [materialesFilesNuevos, setMaterialesFilesNuevos] = useState<File[]>([]);
  const [previewsMaterialesNuevos, setPreviewsMaterialesNuevos] = useState<string[]>([]);

  // Archivos e imágenes existentes
  const [imagenPrincipalActual, setImagenPrincipalActual] = useState('');
  const [imagenPrincipalFile, setImagenPrincipalFile] = useState<File | null>(null);
  const [previewPrincipal, setPreviewPrincipal] = useState<string | null>(null);

  const [imagenesAmbientesActuales, setImagenesAmbientesActuales] = useState<string[]>([]);
  const [nuevasAmbientesFiles, setNuevasAmbientesFiles] = useState<File[]>([]);
  const [previewsNuevasAmbientes, setPreviewsNuevasAmbientes] = useState<string[]>([]);

  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState('');

  const inputEstilo = "w-full border border-gray-200 rounded-xl p-3 text-sm text-[#1A1A1A] font-medium placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:border-[#8C6D53] bg-white";
  const inputPequenoEstilo = "w-full border border-gray-200 rounded-lg p-2.5 text-sm text-[#1A1A1A] font-medium placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:border-[#8C6D53] bg-white";

  // 1. Cargar las categorías dinámicas y luego los datos del producto
  useEffect(() => {
    async function inicializarDatos() {
      try {
        setCargandoDatos(true);

        // A. Cargar categorías de Firestore
        const catSnapshot = await getDocs(collection(db, 'configuracion_categorias'));
        const cats: CategoriaDoc[] = [];
        catSnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          cats.push({
            id: docSnap.id,
            nombre: data.nombre || docSnap.id,
            slug: data.slug || docSnap.id,
            subcategorias: data.subcategorias || [],
          });
        });
        setCategoriasLista(cats);

        // B. Cargar el producto a editar
        const docRef = doc(db, 'productos', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setNombre(data.nombre || '');
          const catProducto = data.categoria || (cats[0] ? cats[0].slug : '');
          setCategoria(catProducto);
          setSubcategoria(data.subcategoria || '');
          setPrecio(data.precio ? String(data.precio) : '');
          setDescripcion(data.descripcion || '');

          // Asignar subcategorías correspondientes a la categoría del producto
          const catEncontrada = cats.find((c) => c.slug === catProducto);
          if (catEncontrada) {
            setSubcategoriasDisponibles(catEncontrada.subcategorias);
          }

          if (data.medidas) {
            setAlto(data.medidas.alto || '');
            setAncho(data.medidas.ancho || '');
            setProfundidad(data.medidas.profundidad || '');
          }

          if (data.materiales) {
            setEstructura(data.materiales.estructura || '');
            setTapiz(data.materiales.tapiz || '');
            setPatas(data.materiales.patas || '');
          }

          if (data.colores && Array.isArray(data.colores)) {
            setColoresLista(data.colores);
          }

          setImagenPrincipalActual(data.imagen || '');
          setPreviewPrincipal(data.imagen || '');
          setImagenesAmbientesActuales(data.imagenes || []);
          setImagenesMaterialesActuales(data.imagenesMateriales || []);
        } else {
          alert('El producto no existe.');
          router.push('/admin/productos');
        }
      } catch (error) {
        console.error('Error al inicializar datos del producto:', error);
      } finally {
        setCargandoDatos(false);
      }
    }

    if (id) {
      inicializarDatos();
    }
  }, [id, router]);

  // 2. Actualizar subcategorías cuando el admin cambie la categoría principal
  const handleCambioCategoria = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const slugSeleccionado = e.target.value;
    setCategoria(slugSeleccionado);
    const catEncontrada = categoriasLista.find((c) => c.slug === slugSeleccionado);
    if (catEncontrada) {
      setSubcategoriasDisponibles(catEncontrada.subcategorias);
      setSubcategoria(catEncontrada.subcategorias[0] || '');
    } else {
      setSubcategoriasDisponibles([]);
      setSubcategoria('');
    }
  };

  const handlePrincipalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagenPrincipalFile(file);
      setPreviewPrincipal(URL.createObjectURL(file));
    }
  };

  const handleAmbientesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setNuevasAmbientesFiles((prev) => [...prev, ...newFiles]);
      const newPreviews = newFiles.map((file) => URL.createObjectURL(file));
      setPreviewsNuevasAmbientes((prev) => [...prev, ...newPreviews]);
    }
  };

  const eliminarFotoAmbienteActual = (index: number) => {
    setImagenesAmbientesActuales((prev) => prev.filter((_, i) => i !== index));
  };

  const eliminarFotoNuevaAmbiente = (index: number) => {
    setNuevasAmbientesFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewsNuevasAmbientes((prev) => prev.filter((_, i) => i !== index));
  };

  const agregarColor = () => {
    if (!colorNombreInput.trim()) {
      alert('Por favor ingresa un nombre para el color.');
      return;
    }
    setColoresLista((prev) => [
      ...prev,
      { nombre: colorNombreInput.trim(), codigoHex: colorHexInput.trim() || '#000000' }
    ]);
    setColorNombreInput('');
  };

  const eliminarColor = (index: number) => {
    setColoresLista((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMaterialesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setMaterialesFilesNuevos((prev) => [...prev, ...newFiles]);
      const newPreviews = newFiles.map((file) => URL.createObjectURL(file));
      setPreviewsMaterialesNuevos((prev) => [...prev, ...newPreviews]);
    }
  };

  const eliminarFotoMaterialActual = (index: number) => {
    setImagenesMaterialesActuales((prev) => prev.filter((_, i) => i !== index));
  };

  const eliminarFotoMaterialNuevo = (index: number) => {
    setMaterialesFilesNuevos((prev) => prev.filter((_, i) => i !== index));
    setPreviewsMaterialesNuevos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subcategoria) {
      alert('Por favor selecciona una subcategoría.');
      return;
    }

    try {
      setCargando(true);
      setMensajeEstado('Actualizando información...');

      let urlPrincipal = imagenPrincipalActual;

      if (imagenPrincipalFile) {
        setMensajeEstado('Subiendo nueva foto principal...');
        const mainStorageRef = ref(storage, `productos/principal_${Date.now()}_${imagenPrincipalFile.name}`);
        await uploadBytes(mainStorageRef, imagenPrincipalFile);
        urlPrincipal = await getDownloadURL(mainStorageRef);
      }

      const urlsNuevasAmbientes: string[] = [];
      if (nuevasAmbientesFiles.length > 0) {
        setMensajeEstado(`Subiendo ${nuevasAmbientesFiles.length} nuevas fotos de galería...`);
        for (let i = 0; i < nuevasAmbientesFiles.length; i++) {
          const file = nuevasAmbientesFiles[i];
          const ambStorageRef = ref(storage, `productos/ambientes_${Date.now()}_${file.name}`);
          await uploadBytes(ambStorageRef, file);
          const urlAmb = await getDownloadURL(ambStorageRef);
          urlsNuevasAmbientes.push(urlAmb);
        }
      }

      const galeriaFinal = [...imagenesAmbientesActuales, ...urlsNuevasAmbientes];

      const urlsNuevosMateriales: string[] = [];
      if (materialesFilesNuevos.length > 0) {
        setMensajeEstado(`Subiendo ${materialesFilesNuevos.length} nuevas texturas...`);
        for (let i = 0; i < materialesFilesNuevos.length; i++) {
          const file = materialesFilesNuevos[i];
          const matStorageRef = ref(storage, `productos/materiales_${Date.now()}_${file.name}`);
          await uploadBytes(matStorageRef, file);
          const urlMat = await getDownloadURL(matStorageRef);
          urlsNuevosMateriales.push(urlMat);
        }
      }

      const materialesFinales = [...imagenesMaterialesActuales, ...urlsNuevosMateriales];

      const objetoMedidas = {
        alto: alto.trim(),
        ancho: ancho.trim(),
        profundidad: profundidad.trim(),
      };

      const objetoMateriales = {
        estructura: estructura.trim(),
        tapiz: tapiz.trim(),
        patas: patas.trim(),
      };

      setMensajeEstado('Guardando cambios en Firestore...');
      const docRef = doc(db, 'productos', id);
      await updateDoc(docRef, {
        nombre: nombre.trim(),
        categoria: categoria.toLowerCase(),
        subcategoria: subcategoria.trim(),
        precio: Number(precio),
        descripcion: descripcion.trim() || '',
        medidas: objetoMedidas,
        materiales: objetoMateriales,
        colores: coloresLista,
        imagenesMateriales: materialesFinales,
        imagen: urlPrincipal,
        imagenes: galeriaFinal.length > 0 ? galeriaFinal : [urlPrincipal],
        actualizadoEn: serverTimestamp(),
      });

      alert('¡Mueble actualizado con éxito!');
      router.push('/admin/productos');
    } catch (error) {
      console.error('Error al actualizar el producto:', error);
      alert('Ocurrió un error al intentar actualizar el producto.');
    } finally {
      setCargando(false);
      setMensajeEstado('');
    }
  };

  if (cargandoDatos) {
    return (
      <main className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <p className="text-xs uppercase tracking-widest text-gray-400 animate-pulse">Cargando datos del mueble...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FDFBF7] py-12 px-6">
      <div className="max-w-4xl mx-auto">
        
        <div className="flex items-center justify-between mb-8 border-b border-gray-200 pb-6">
          <div>
            <span className="text-[10px] tracking-[0.3em] uppercase text-gray-500 block font-sans">
              CATÁLOGO ADMIN
            </span>
            <h1 className="font-serif text-3xl text-[#1A1A1A]">Editar Mueble</h1>
          </div>
          <Link
            href="/admin/productos"
            className="text-xs uppercase tracking-widest text-gray-600 hover:text-black font-medium transition-colors"
          >
            ← Volver a Productos
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm space-y-8">
          
          {/* 1. INFORMACIÓN PRINCIPAL */}
          <div className="space-y-6">
            <h2 className="font-serif text-lg text-[#1A1A1A] border-b border-gray-100 pb-2">
              1. Información Principal
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-2 font-semibold">
                  Nombre del Mueble *
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className={inputEstilo}
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-2 font-semibold">
                  Precio ($) *
                </label>
                <input
                  type="number"
                  required
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  className={inputEstilo}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-2 font-semibold">
                  Categoría Principal *
                </label>
                <select
                  value={categoria}
                  onChange={handleCambioCategoria}
                  className={`${inputEstilo} capitalize`}
                >
                  {categoriasLista.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-2 font-semibold">
                  Subcategoría *
                </label>
                <select
                  required
                  value={subcategoria}
                  onChange={(e) => setSubcategoria(e.target.value)}
                  className={inputEstilo}
                >
                  {subcategoriasDisponibles.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. FOTOGRAFÍA E IMÁGENES */}
          <div className="space-y-6 pt-4 border-t border-gray-100">
            <h2 className="font-serif text-lg text-[#1A1A1A] border-b border-gray-100 pb-2">
              2. Fotografía e Imágenes
            </h2>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-3 font-semibold">
                Foto Principal (Portada del catálogo)
              </label>

              <div className="flex items-center gap-6">
                <label className="relative flex flex-col items-center justify-center w-40 h-40 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#8C6D53] cursor-pointer transition-colors overflow-hidden flex-shrink-0">
                  {previewPrincipal ? (
                    <Image
                      src={previewPrincipal}
                      alt="Preview Principal"
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="text-center p-4">
                      <span className="text-2xl block mb-1">📷</span>
                      <span className="text-[11px] text-gray-500 font-sans uppercase tracking-wider font-medium">
                        Seleccionar
                      </span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePrincipalChange}
                    className="hidden"
                  />
                </label>
                <span className="text-xs text-gray-400">Sube una nueva foto solo si deseas reemplazar la portada actual.</span>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-3 font-semibold">
                Galería de Ambientes
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {imagenesAmbientesActuales.map((url, idx) => (
                  <div key={`actual-${idx}`} className="relative w-full h-32 rounded-xl overflow-hidden border border-gray-200 group bg-gray-50">
                    <Image src={url} alt={`Ambiente ${idx}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => eliminarFotoAmbienteActual(idx)}
                      className="absolute top-2 right-2 bg-red-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {previewsNuevasAmbientes.map((prevUrl, idx) => (
                  <div key={`nueva-${idx}`} className="relative w-full h-32 rounded-xl overflow-hidden border border-[#8C6D53] group bg-gray-50">
                    <Image src={prevUrl} alt={`Nueva ${idx}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => eliminarFotoNuevaAmbiente(idx)}
                      className="absolute top-2 right-2 bg-red-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                <label className="flex flex-col items-center justify-center w-full h-32 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300 hover:border-[#8C6D53] cursor-pointer transition-colors">
                  <span className="text-2xl text-gray-500 mb-1">+</span>
                  <span className="text-[10px] text-gray-600 uppercase tracking-wider font-medium">Agregar Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleAmbientesChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 3. ESPECIFICACIONES TÉCNICAS */}
          <div className="space-y-6 pt-4 border-t border-gray-100">
            <h2 className="font-serif text-lg text-[#1A1A1A] border-b border-gray-100 pb-2">
              3. Especificaciones Técnicas
            </h2>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#1A1A1A] mb-2 font-semibold">
                Descripción General
              </label>
              <textarea
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className={inputEstilo}
              />
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-[#1A1A1A] font-bold">
                Medidas (Dimensiones)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Alto</label>
                  <input
                    type="text"
                    value={alto}
                    onChange={(e) => setAlto(e.target.value)}
                    className={inputPequenoEstilo}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Ancho</label>
                  <input
                    type="text"
                    value={ancho}
                    onChange={(e) => setAncho(e.target.value)}
                    className={inputPequenoEstilo}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Profundidad</label>
                  <input
                    type="text"
                    value={profundidad}
                    onChange={(e) => setProfundidad(e.target.value)}
                    className={inputPequenoEstilo}
                  />
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-[#1A1A1A] font-bold">
                Materiales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Estructura</label>
                  <input
                    type="text"
                    value={estructura}
                    onChange={(e) => setEstructura(e.target.value)}
                    className={inputPequenoEstilo}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Tapiz / Tela</label>
                  <input
                    type="text"
                    value={tapiz}
                    onChange={(e) => setTapiz(e.target.value)}
                    className={inputPequenoEstilo}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Patas / Base</label>
                  <input
                    type="text"
                    value={patas}
                    onChange={(e) => setPatas(e.target.value)}
                    className={inputPequenoEstilo}
                  />
                </div>
              </div>
            </div>

          </div>

          {/* 4. OPCIONALES: COLORES Y MUESTRAS DE MATERIALES */}
          <div className="space-y-6 pt-4 border-t border-gray-100">
            <h2 className="font-serif text-lg text-[#1A1A1A] border-b border-gray-100 pb-2">
              4. Opciones de Color y Muestras de Materiales (Opcional)
            </h2>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-[#1A1A1A] font-bold">
                Paleta de Colores Disponibles
              </h3>
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="w-full sm:flex-1">
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Nombre del Color</label>
                  <input
                    type="text"
                    value={colorNombreInput}
                    onChange={(e) => setColorNombreInput(e.target.value)}
                    placeholder="Ej. Gris Perla"
                    className={inputPequenoEstilo}
                  />
                </div>
                <div className="w-full sm:w-32">
                  <label className="block text-[11px] text-gray-700 font-medium mb-1">Selector / Hex</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={colorHexInput}
                      onChange={(e) => setColorHexInput(e.target.value)}
                      className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer bg-white p-1"
                    />
                    <input
                      type="text"
                      value={colorHexInput}
                      onChange={(e) => setColorHexInput(e.target.value)}
                      className={inputPequenoEstilo}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={agregarColor}
                  className="w-full sm:w-auto bg-[#1A1A1A] text-white px-5 py-2.5 rounded-lg text-xs uppercase tracking-wider font-semibold hover:bg-[#8C6D53] transition-colors"
                >
                  + Agregar Color
                </button>
              </div>

              {coloresLista.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {coloresLista.map((col, index) => (
                    <div 
                      key={index} 
                      className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-[#1A1A1A]"
                    >
                      <span 
                        className="w-4 h-4 rounded-full border border-gray-300 shadow-sm flex-shrink-0" 
                        style={{ backgroundColor: col.codigoHex }} 
                      />
                      <span className="font-medium">{col.nombre}</span>
                      <button
                        type="button"
                        onClick={() => eliminarColor(index)}
                        className="text-red-500 hover:text-red-700 ml-1 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-[#1A1A1A] font-bold">
                Imágenes de Muestras de Materiales / Telas
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {imagenesMaterialesActuales.map((url, idx) => (
                  <div key={`mat-actual-${idx}`} className="relative w-full h-28 rounded-xl overflow-hidden border border-gray-200 group bg-white">
                    <Image src={url} alt={`Material actual ${idx}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => eliminarFotoMaterialActual(idx)}
                      className="absolute top-2 right-2 bg-red-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {previewsMaterialesNuevos.map((prevUrl, idx) => (
                  <div key={`mat-nuevo-${idx}`} className="relative w-full h-28 rounded-xl overflow-hidden border border-[#8C6D53] group bg-white">
                    <Image src={prevUrl} alt={`Material nuevo ${idx}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => eliminarFotoMaterialNuevo(idx)}
                      className="absolute top-2 right-2 bg-red-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                <label className="flex flex-col items-center justify-center w-full h-28 bg-white rounded-xl border-2 border-dashed border-gray-300 hover:border-[#8C6D53] cursor-pointer transition-colors shadow-sm">
                  <span className="text-xl text-gray-500 mb-1">+</span>
                  <span className="text-[10px] text-gray-600 uppercase tracking-wider font-medium">Subir Textura</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMaterialesChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

          </div>

          {mensajeEstado && (
            <p className="text-xs font-semibold text-[#8C6D53] bg-[#FDFBF7] p-3 rounded-xl border border-gray-200 text-center animate-pulse">
              ⏳ {mensajeEstado}
            </p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-[#1A1A1A] text-white hover:bg-[#8C6D53] transition-colors py-4 rounded-xl text-xs uppercase tracking-widest font-semibold disabled:bg-gray-400 cursor-pointer shadow-sm"
          >
            {cargando ? 'Actualizando Mueble...' : 'Guardar Cambios del Mueble'}
          </button>
        </form>

      </div>
    </main>
  );
}