// Páginas vistas para GoSquared y Google Tag Manager.
// La app usa rutas con # y no recarga la página, así que avisamos cada cambio de pantalla.
// Los ids (conversaciones, etc.) se reemplazan para no enviar datos de nadie.
function cleanPath() {
  const raw = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  return raw.split('/').map((p) => (/^[a-z0-9]{15}$/.test(p) ? ':id' : p)).join('/') || '/';
}

let last = '';
function pageview() {
  const path = cleanPath();
  if (path === last) return;
  last = path;
  const title = document.title;
  try { window._gs?.('track', path, title); } catch {}
  try { window.dataLayer?.push({ event: 'virtual_pageview', page_path: path, page_title: title, page_location: location.origin + path }); } catch {}
}

export function startAnalytics() {
  // La primera vista ya la cuentan GoSquared y GTM al cargar; desde aquí solo los cambios de pantalla.
  last = cleanPath();
  window.addEventListener('hashchange', pageview);
}
