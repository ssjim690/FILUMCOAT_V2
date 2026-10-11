// Datos de ejemplo del catálogo.
// Cuando exista la API / base de datos, este archivo se reemplaza por el fetch.

import locero_casita from '@/assets/img/product/locero-2.jpg'
import locero_pared from '@/assets/img/product/locero_pared.jpg'
import champucera from '@/assets/img/product/champucera.jpg'
import champucera_doble from '@/assets/img/product/champucera-doble.jpg'
import portavasos from '@/assets/img/product/portavasos.webp'
import organizador_multiuso from '@/assets/img/product/organizador-multiuso.avif'
export const FILTER_ALL = 'all'

export const categories = ['Cocina', 'Baño', 'Habitación']

export const productTypes = ['Loceros', 'Portavasos', 'Champuceras', 'Multiusos']

const wholesalePacks = [
  { label: '12 ud. (1 Doc.)', units: 12 },
  { label: '24 ud. (2 Doc.)', units: 24 },
  { label: '36 ud. (3 Doc.)', units: 36 },
  { label: '48 ud. (4 Doc.)', units: 48 },
  { label: '60 ud. (5 Doc.)', units: 60 },
]

export const products = [
  {
    id: 'locero-casita',
    sku: 'LC-C2-01',
    name: 'Locero Casita',
    category: 'Cocina',
    type: 'Loceros',
    shortDescription:
      'Locero optimizado para mesón con diseño en forma de casita. Fabricado en alambre...',
    description:
      'Locero optimizado para mesón con diseño en forma de casita. Fabricado en alambre de alta resistencia y recubierto con nuestro acabado FilmCoat que repele la humedad, evita la corrosión y protege tu vajilla de rayones.',
    image: locero_casita,
    presentations: ['#2', '#3', '#4'],
    // Stock por presentación (ajustar con los datos reales de cada modelo)
    stockByPresentation: { '#2': 268, '#3': 156, '#4': 84 },
    wholesalePacks,
    minUnits: 12,
    stock: 268,
  },
  {
    id: 'locero-pared',
    sku: 'LC-P1-02',
    name: 'Locero Pared',
    category: 'Cocina',
    type: 'Loceros',
    shortDescription:
      'Locero diseñado especialmente para empotrar o colgar en la pared, ideal para...',
    description:
      'Locero diseñado especialmente para empotrar o colgar en la pared, ideal para optimizar el espacio de tu cocina. Fabricado en alambre de alta resistencia con acabado FilmCoat antihumedad y anticorrosivo.',
    image: locero_pared,
    presentations: ['#2', '#3', '#4'],
    stockByPresentation: { '#2': 156, '#3': 96, '#4': 48 },
    wholesalePacks,
    minUnits: 12,
    stock: 156,
  },
  {
    id: 'champucera',
    sku: 'CH-S1-01',
    name: 'Champucera',
    category: 'Baño',
    type: 'Champuceras',
    shortDescription:
      'Organizador de baño ideal para ducha. Permite almacenar múltiples botellas de...',
    description:
      'Organizador de baño ideal para ducha. Permite almacenar múltiples botellas de shampoo, acondicionador y jabón líquido. Fabricado en alambre con acabado FilmCoat que repele la humedad y evita la corrosión.',
    image: champucera,
    presentations: ['#1', '#2'],
    stockByPresentation: { '#1': 96, '#2': 60 },
    wholesalePacks,
    minUnits: 12,
    stock: 96,
  },
  {
    id: 'champucera-doble',
    sku: 'CH-D2-01',
    name: 'Champucera Doble',
    category: 'Baño',
    type: 'Champuceras',
    shortDescription:
      'Organizador de baño de doble nivel, perfecto para familias. Permite almacenar...',
    description:
      'Organizador de baño de doble nivel, perfecto para familias. Permite almacenar múltiples botellas de shampoo, acondicionador y jabón líquido en dos niveles independientes. Acabado FilmCoat antihumedad.',
    image: champucera_doble,
    presentations: ['#1', '#2'],
    stockByPresentation: { '#1': 84, '#2': 36 },
    wholesalePacks,
    minUnits: 12,
    stock: 84,
  },
  {
    id: 'portavasos-set',
    sku: 'PV-6P-01',
    name: 'Portavasos Set x6',
    category: 'Cocina',
    type: 'Portavasos',
    shortDescription:
      'Set de 6 portavasos metálicos resistentes al calor. Protege tus superficies de...',
    description:
      'Set de 6 portavasos metálicos resistentes al calor. Protege tus superficies de vasos y tazas calientes con un diseño minimalista que combina con cualquier decoración.',
    image: portavasos,
    presentations: ['#1'],
    stockByPresentation: { '#1': 480 },
    wholesalePacks,
    minUnits: 12,
    stock: 480,
  },
  {
    id: 'multiusos-organizador',
    sku: 'MU-OR-01',
    name: 'Organizador Multiusos',
    category: 'Habitación',
    type: 'Multiusos',
    shortDescription:
      'Organizador multiusos ideal para habitación. Perfecto para ordenar ropa, juguetes...',
    description:
      'Organizador multiusos ideal para habitación. Perfecto para ordenar ropa, juguetes o artículos personales. Estructura de alambre de alta resistencia con acabado Filumjar duradero.',
    image: organizador_multiuso,
    presentations: ['#1', '#2'],
    stockByPresentation: { '#1': 120, '#2': 72 },
    wholesalePacks,
    minUnits: 12,
    stock: 120,
  },
]