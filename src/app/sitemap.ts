import type { MetadataRoute } from 'next';
import { products } from '@/content/products';

const base = 'https://vortexsystem.org';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', '/systems', '/autonomy', '/autonomy/flightcloud', '/autonomy/onboard-ai', '/missions', '/company', '/partner'];
  return [...pages, ...products.map((p) => `/systems/${p.slug}`)].map((page) => ({ url: `${base}${page}` }));
}
