const names = { pi: 'Pi', shell: 'Gentle Shell', gpui: 'Gentle Shell GPUI', shared: 'Gentle Shell + GPUI' };
const copy = {
  en: {
    heading: 'Where do you want to install OmniRoute?',
    login: 'After installation, sign in to OmniRoute in the app.',
    install: 'Install', recheck: 'Check again',
    ready: 'Ready', installed: 'Installed', missing: 'Not found',
    managed: 'Externally managed', unsupported: 'Not supported', conflict: 'Conflict',
    managedHelp: 'This installer cannot change managed Shell installations.',
    gpui: 'Registers OmniRoute in the native catalog for both GPUI and Gentle Shell.',
    shared: 'GPUI must use this shared Gentle Shell profile.',
    configure: 'Configure provider', opening: 'Opening Pi…',
    steps: 'Pi opens in a separate window. In Pi, select /login → OmniRoute, sign in, then restart GPUI. Look for models in the model picker. OmniRoute may not appear in Providers.',
    launched: 'Pi launch requested. Finish signing in there.',
    launchFailed: 'Could not open Pi. Check that Pi is installed and try again.',
    checking: 'Looking for apps…', error: 'Could not check apps. Try again.',
    empty: 'No apps found.', installing: 'Installing…', failed: 'Install failed',
    done: 'Check again to refresh app status.'
  },
  es: {
    heading: '¿Dónde quieres instalar OmniRoute?',
    login: 'Tras la instalación, inicia sesión en OmniRoute desde la aplicación.',
    install: 'Instalar', recheck: 'Volver a buscar',
    ready: 'Disponible', installed: 'Ya instalado', missing: 'No se encontró',
    managed: 'Gestión externa', unsupported: 'No compatible', conflict: 'Conflicto',
    managedHelp: 'Este instalador no puede modificar instalaciones administradas de Shell.',
    gpui: 'Registra OmniRoute en el catálogo nativo para GPUI y Gentle Shell a la vez.',
    shared: 'GPUI debe usar este perfil compartido de Gentle Shell.',
    configure: 'Configurar proveedor', opening: 'Abriendo Pi…',
    steps: 'Pi se abre en otra ventana. En Pi, selecciona /login → OmniRoute, inicia sesión y reinicia GPUI. Busca los modelos en el selector de modelos. Es posible que OmniRoute no aparezca en Proveedores.',
    launched: 'Se solicitó abrir Pi. Completa el inicio de sesión allí.',
    launchFailed: 'No se pudo abrir Pi. Comprueba que Pi esté instalado y vuelve a intentarlo.',
    checking: 'Buscando aplicaciones…', error: 'No se pudieron detectar las aplicaciones. Inténtalo de nuevo.',
    empty: 'No se encontraron aplicaciones.', installing: 'Instalando…', failed: 'Error al instalar',
    done: 'Vuelve a buscar para actualizar el estado de las aplicaciones.'
  }
};

const language = document.querySelector('#language');
const targets = document.querySelector('#targets');
const configure = document.querySelector('#configure');
const install = document.querySelector('#install');
const recheck = document.querySelector('#recheck');
const message = document.querySelector('#message');
language.value = /^es\b/i.test(navigator.language) ? 'es' : 'en';
let apps = [];
let phase = 'checking';

function updateControls() {
  const busy = phase === 'checking' || phase === 'installing' || phase === 'opening';
  language.disabled = recheck.disabled = configure.disabled = busy;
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
  const shared = apps.find(app => app.id === 'shared');
  configure.hidden = shared?.state !== 'installed';
  configure.textContent = t.configure;
  document.querySelector('#login').textContent = shared && apps.length === 1 ? '' : t.login;
  recheck.textContent = t.recheck;
  install.textContent = t.install;
  targets.replaceChildren();
  for (const app of apps) {
    const row = document.querySelector('#row').content.firstElementChild.cloneNode(true);
    app.box = row.querySelector('input');
    row.dataset.state = app.state;
    row.querySelector('strong').textContent = app.id === 'gpui' && !apps.some(a => a.id === 'shell') ? 'Gentle Shell + GPUI' : names[app.id];
    row.querySelector('span').textContent = t[app.state];
    row.querySelector('code').textContent = app.path;
    if (app.id === 'shared') {
      const help = row.querySelector('small');
      help.id = 'shared-help';
      help.textContent = configure.hidden ? t.shared : t.shared + ' ' + t.steps;
    }
    if (app.id === 'gpui' && app.state === 'ready') row.querySelector('small').textContent = t.gpui;
    if (app.id === 'shell' && app.state === 'managed') row.querySelector('small').textContent = t.managedHelp;
    app.box.onchange = () => {
      app.selected = app.box.checked;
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

  }
  phase = 'done';
  render();
  if (configure.hidden) recheck.focus();
  else configure.focus();
};

configure.onclick = async () => {
  const t = copy[language.value];
  phase = 'opening';
  message.textContent = t[phase];
  updateControls();
  try {
    await window.__TAURI__.core.invoke('configure', { id: 'shared' });
    phase = 'launched';
  } catch {
    phase = 'launchFailed';
  }
  message.textContent = t[phase];
  updateControls();
  configure.focus();
};

language.onchange = render;
recheck.onclick = detect;
detect();
