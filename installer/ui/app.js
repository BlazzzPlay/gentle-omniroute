const names = { pi: 'Pi', shell: 'Gentle Shell', gpui: 'Gentle GPUI' };
const copy = {
  en: {
    heading: 'Where do you want to install OmniRoute?',
    login: 'After installation, sign in to OmniRoute in the app.',
    install: 'Install', recheck: 'Check again',
    ready: 'Ready', installed: 'Installed', missing: 'Not found',
    managed: 'Externally managed', unsupported: 'Not supported', conflict: 'Conflict',
    gpui: 'Registers OmniRoute in the native catalog for both GPUI and Gentle Shell.',
    checking: 'Looking for apps…', error: 'Could not check apps. Try again.',
    empty: 'No apps found.', installing: 'Installing…', failed: 'Install failed',
    stale: 'Check again', done: 'Check again to refresh app status.'
  },
  es: {
    heading: '¿Dónde quieres instalar OmniRoute?',
    login: 'Tras la instalación, inicia sesión en OmniRoute desde la aplicación.',
    install: 'Instalar', recheck: 'Volver a buscar',
    ready: 'Disponible', installed: 'Ya instalado', missing: 'No se encontró',
    managed: 'Gestión externa', unsupported: 'No compatible', conflict: 'Conflicto',
    gpui: 'Registra OmniRoute en el catálogo nativo para GPUI y Gentle Shell a la vez.',
    checking: 'Buscando aplicaciones…', error: 'No se pudieron detectar las aplicaciones. Inténtalo de nuevo.',
    empty: 'No se encontraron aplicaciones.', installing: 'Instalando…', failed: 'Error al instalar',
    stale: 'Volver a buscar', done: 'Vuelve a buscar para actualizar el estado de las aplicaciones.'
  }
};

const language = document.querySelector('#language');
const targets = document.querySelector('#targets');
const install = document.querySelector('#install');
const recheck = document.querySelector('#recheck');
const message = document.querySelector('#message');
language.value = /^es\b/i.test(navigator.language) ? 'es' : 'en';
let apps = [];
let phase = 'checking';

function updateControls() {
  const busy = phase === 'checking' || phase === 'installing';
  language.disabled = recheck.disabled = busy;
  install.disabled = busy || !apps.some(app => app.selected);
  for (const app of apps) {
    app.box.disabled = busy || app.state !== 'ready';
    app.box.checked = !!app.selected;
  }
}

function render() {
  const t = copy[language.value];
  document.documentElement.lang = language.value;
  document.querySelector('#heading').textContent = t.heading;
  document.querySelector('#login').textContent = t.login;
  recheck.textContent = t.recheck;
  install.textContent = t.install;
  targets.replaceChildren();
  for (const app of apps) {
    const row = document.querySelector('#row').content.firstElementChild.cloneNode(true);
    app.box = row.querySelector('input');
    row.dataset.state = app.state;
    row.querySelector('strong').textContent = names[app.id];
    row.querySelector('span').textContent = t[app.state];
    row.querySelector('code').textContent = app.path;
    if (app.id === 'gpui' && app.state === 'ready') row.querySelector('small').textContent = t.gpui;
    app.box.onchange = () => {
      app.selected = app.box.checked;
      // GPUI and Shell write the same catalog entry.
      if (app.selected && app.id !== 'pi') {
        for (const other of apps) {
          if (other !== app && other.id !== 'pi') other.selected = false;
        }
      }
      updateControls();
    };
    targets.append(row);
  }
  message.textContent = t[phase] || '';
  updateControls();
}

async function detect() {
  phase = 'checking';
  apps = [];
  render();
  try {
    apps = await window.__TAURI__.core.invoke('detect');
    phase = apps.length ? '' : 'empty';
  } catch {
    phase = 'error';
  }
  render();
}

install.onclick = async () => {
  phase = 'installing';
  for (const app of apps.filter(app => app.selected)) {
    app.state = 'installing';
    render();
    message.textContent = `${names[app.id]}: ${copy[language.value].installing}`;
    try {
      await window.__TAURI__.core.invoke('install', { id: app.id });
      app.state = 'installed';
    } catch {
      app.state = 'failed';
    }
    app.selected = false;
    if (app.id !== 'pi') {
      for (const other of apps) {
        if (other.id !== 'pi' && other.state === 'ready') {
          other.state = app.id === 'gpui' && app.state === 'installed' ? 'installed' : 'stale';
        }
      }
    }
  }
  phase = 'done';
  render();
  recheck.focus();
};

language.onchange = render;
recheck.onclick = detect;
detect();
