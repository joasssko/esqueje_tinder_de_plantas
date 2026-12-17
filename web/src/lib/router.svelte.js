// Router mínimo por hash (#/ruta/param). Evita depender de reglas de reescritura en el servidor.
export const route = $state({ path: '/', parts: [] });

function read() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const path = raw.split('?')[0];
  route.path = path;
  route.parts = path.split('/').filter(Boolean);
}
window.addEventListener('hashchange', () => {
  read();
  window.scrollTo(0, 0);
});
read();

export function go(path) {
  location.hash = '#' + path;
}
