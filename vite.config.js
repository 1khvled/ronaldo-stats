import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

function cleanEnRouting() {
  const handler = (req, res, next) => {
    let url = req.url.split('?')[0];
    const query = req.url.includes('?') ? '?' + req.url.split('?')[1] : '';
    const langMatch = url.match(/^\/(es|pt|fr|ro|uz|ar)(\/.*)?$/);
    if (langMatch) {
      const lang = langMatch[1];
      const rest = (langMatch[2] || '').replace(/^\/+/, '');
      if (!rest) {
        req.url = `/${lang}/index.html` + query;
      } else if (rest.startsWith('src/') || rest.startsWith('assets/') || rest.startsWith('data/') || rest.startsWith('fonts/') || rest.startsWith('img/') || rest.includes('.')) {
        req.url = `/${rest}` + query;
      } else {
        const slug = rest.replace(/\.html$/, '');
        req.url = `/${lang}/${slug}.html` + query;
      }
    } else if (url === '/en' || url === '/en/') {
      req.url = '/' + query;
    } else if (url.startsWith('/en/')) {
      const rest = url.slice(4);
      if (rest.startsWith('src/') || rest.startsWith('assets/') || rest.startsWith('data/') || rest.startsWith('fonts/') || rest.startsWith('img/') || rest.includes('.')) {
        req.url = '/' + rest + query;
      } else {
        const slug = rest.replace(/\.html$/, '');
        req.url = '/' + slug + '.html' + query;
      }
    } else if (!url.includes('.') && url !== '/') {
      req.url = url + '.html' + query;
    }
    next();
  };
  return {
    name: 'clean-en-routing',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    }
  };
}

const langs = ["es","pt","fr","ro","uz","ar"];
const subpages = [
  'index',
  'dashboard',
  'goalsbyseason',
  'goalsbyyear',
  'timeline',
  'trophies',
  'ronaldo-vs-messi',
  'real-madrid',
  'champions-league',
  'gear'
];

const rollupInput = {
  main: resolve(root, 'index.html'),
  goalsbyyear: resolve(root, 'goalsbyyear.html'),
  goalsbyseason: resolve(root, 'goalsbyseason.html'),
  dashboard: resolve(root, 'dashboard.html'),
  timeline: resolve(root, 'timeline.html'),
  trophies: resolve(root, 'trophies.html'),
  real_madrid: resolve(root, 'real-madrid.html'),
  ronaldo_vs_messi: resolve(root, 'ronaldo-vs-messi.html'),
  champions_league: resolve(root, 'champions-league.html'),
  gear: resolve(root, 'gear.html'),
  advertise: resolve(root, 'advertise.html'),
  about: resolve(root, 'about.html'),
  methodology: resolve(root, 'methodology.html'),
  privacy: resolve(root, 'privacy.html'),
  contact: resolve(root, 'contact.html'),
  hat_tricks: resolve(root, 'hat-tricks.html'),
  al_nassr: resolve(root, 'al-nassr.html'),
  manchester_united: resolve(root, 'manchester-united.html'),
  portugal: resolve(root, 'portugal.html'),
  road_to_1000: resolve(root, 'road-to-1000.html'),
  tactical_evolution: resolve(root, 'tactical-evolution.html'),
  free_kicks_penalties: resolve(root, 'free-kicks-penalties.html'),
  ucl_knockout_dominance: resolve(root, 'ucl-knockout-dominance.html'),
  longevity_after_30: resolve(root, 'longevity-after-30.html')
};

for (const l of langs) {
  for (const s of subpages) {
    const key = `${l}_${s.replace(/-/g, '_')}`;
    rollupInput[key] = resolve(root, `${l}/${s}.html`);
  }
}

export default defineConfig({
  base: '/',
  appType: 'mpa',
  plugins: [cleanEnRouting()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: rollupInput
    }
  }
});