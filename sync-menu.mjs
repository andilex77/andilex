// Récupère le catalogue public de angiescupcakes77.com et écrit menu.json pour le menu iPad.
// Usage : node sync-menu.mjs            -> télécharge le catalogue à jour
//         node sync-menu.mjs --offline  -> reconstruit depuis shopify-products.json
// Lancé automatiquement chaque nuit par .github/workflows/sync.yml.
import fs from 'node:fs';

const config = JSON.parse(fs.readFileSync('menu-config.json', 'utf8'));
const SNAPSHOT = 'shopify-products.json';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê' };
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

// Texte de fiche produit -> 3 paragraphes max, sans les consignes propres à la boutique en ligne.
const ONLINE_ONLY = /panier|accessoires|boutique en ligne|autre article|champ texte|passer nous voir|43 rue du chemin|chers clients|nous avons le plaisir/i;
function toParagraphs(html) {
  const text = decode(
    (html || '')
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  );
  return text
    .split('\n')
    .map((l) =>
      l
        .replace(/\s+/g, ' ')
        .replace(/\(\s*disponible sur la boutique en ligne\s*\)/gi, '')
        .replace(/En vente sur la boutique\s*!?/gi, '')
        .replace(/Pour les couleurs métalliques[^.]*\./gi, '')
        .replace(/([a-zé])([A-Z])/g, '$1. $2')
        .trim()
    )
    .filter((l) => l.length > 2 && !ONLINE_ONLY.test(l))
    .slice(0, 3);
}

const img = (src, w) => (src ? src + (src.includes('?') ? '&' : '?') + 'width=' + w : null);

// Sépare les options qui changent le prix (lignes du tableau) de celles qui ne le changent pas (pastilles).
function priceTable(p, variants) {
  const n = p.options.length;
  const isDefault = n === 1 && /^default/i.test(p.options[0].values[0] || '');
  if (isDefault || !variants.length) return { rows: [], choices: [] };
  const affects = p.options.map((_, i) => {
    const seen = new Map();
    for (const v of variants) {
      const key = v.options.filter((_, j) => j !== i).join('|');
      if (!seen.has(key)) seen.set(key, new Set());
      seen.get(key).add(v.price);
    }
    return [...seen.values()].some((s) => s.size > 1);
  });
  const choices = p.options
    .map((o, i) => ({ name: o.name, values: o.values }))
    .filter((o, i) => !affects[i] && o.values.length > 1);
  const priced = p.options.map((o, i) => i).filter((i) => affects[i]);
  const rows = [];
  if (priced.length) {
    const order = (v) => priced.map((i) => p.options[i].values.indexOf(v.options[i]));
    const byLabel = new Map();
    for (const v of variants) {
      const label = priced.map((i) => v.options[i]).join(' · ');
      if (!byLabel.has(label)) byLabel.set(label, { label, price: v.price, sort: order(v) });
    }
    rows.push(
      ...[...byLabel.values()]
        .sort((a, b) => a.sort.reduce((d, x, k) => d || x - b.sort[k], 0))
        .map(({ label, price }) => ({ label, price }))
    );
  }
  return { rows, rowsTitle: priced.map((i) => p.options[i].name).join(" · "), choices };
}

const PHOTO = /\.(jpe?g|png|webp|avif)$/i;
const listPhotos = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => PHOTO.test(f)).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).map((f) => encodeURI(`${dir}/${f}`))
    : [];
const localPhotos = (handle) => listPhotos(`produits/${handle}`);

function readOccasions() {
  if (!fs.existsSync('occasions')) return [];
  const order = config.occasionsOrder || [];
  const rank = (t) => (order.includes(t) ? order.indexOf(t) : order.length);
  return fs
    .readdirSync('occasions', { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => ({
      title: d.name.normalize('NFC'),
      images: fs
        .readdirSync(`occasions/${d.name}`)
        .filter((f) => PHOTO.test(f))
        .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))
        .map((f) => encodeURI(`occasions/${d.name}/${f}`)),
    }))
    .filter((o) => o.images.length)
    .sort((a, b) => rank(a.title) - rank(b.title) || a.title.localeCompare(b.title, 'fr'));
}

function buildMenu(products) {
  const order = config.categories.map((c) => c.id);
  const items = [];
  for (const p of products) {
    const category = config.categoryOf[p.handle];
    if (!category || config.hidden.includes(p.handle)) continue;
    const variants = p.variants
      .filter((v) => v.available !== false)
      .map((v) => ({
        options: [v.option1, v.option2, v.option3].filter((o) => o != null),
        price: Math.round(parseFloat(v.price) * 100),
      }));
    if (!variants.length) continue; // rupture totale : on ne l'affiche pas
    const quote = config.quoteOnly.includes(p.handle);
    const { rows, rowsTitle = "", choices } = quote ? { rows: [], choices: p.options.map((o) => ({ name: o.name, values: o.values })) } : priceTable(p, variants);
    items.push({
      handle: p.handle,
      title: config.titles?.[p.handle] || decode(p.title).replace(/\s*:\s*demandez un devis/i, '').replace(/\s*-\s*Flower biscuits/i, ''),
      category,
      minute: config.minuteProducts.includes(p.handle),
      quote,
      fromPrice: quote ? 0 : Math.min(...variants.map((v) => v.price)),
      description: toParagraphs(p.body_html),
      rows,
      rowsTitle,
      choices,
      // photos ajoutées dans produits/<handle>/ : affichées avant celles de Shopify
      image: localPhotos(p.handle)[0] || img(p.images[0]?.src, 700),
      images: [...localPhotos(p.handle), ...p.images.slice(0, 6).map((i) => img(i.src, 1200))],
      url: `https://${config.shop.domain}/products/${p.handle}`,
    });
  }
  // Galeries par occasion : un dossier par occasion dans occasions/, pas de prix (sur commande)
  for (const o of readOccasions()) {
    items.push({
      handle: 'occ-' + o.title.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: o.title, category: 'occasions', occasion: true, minute: false, quote: false,
      fromPrice: 0, description: [config.occasionText?.[o.title] || 'Des créations aux couleurs de votre événement, préparées sur commande.'],
      rows: [], choices: [], image: o.images[0], images: o.images,
    });
  }
  items.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  return { updatedAt: new Date().toISOString(), categories: config.categories, items };
}

let raw = null;
if (!process.argv.includes('--offline')) {
  try {
    const url = `https://${config.shop.domain}/collections/${config.shop.collection}/products.json?limit=250`;
    const res = await fetch(url, { headers: { 'user-agent': 'angies-menu-ipad/1.0' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    raw = await res.text();
    if (!JSON.parse(raw).products?.length) throw new Error('catalogue vide');
    fs.writeFileSync(SNAPSHOT, raw);
  } catch (e) {
    console.warn(`[menu] catalogue en ligne indisponible (${e.message}), snapshot local utilisé`);
    raw = null;
  }
}
raw ??= fs.readFileSync(SNAPSHOT, 'utf8');
const menu = buildMenu(JSON.parse(raw).products);

// Ne réécrit pas menu.json si seul l'horodatage change (évite un commit par nuit pour rien).
const strip = (m) => JSON.stringify({ ...m, updatedAt: 0 });
const prev = fs.existsSync('menu.json') ? JSON.parse(fs.readFileSync('menu.json', 'utf8')) : null;
if (prev && strip(prev) === strip(menu)) {
  console.log(`[menu] aucun changement (${menu.items.length} produits)`);
} else {
  fs.writeFileSync('menu.json', JSON.stringify(menu, null, 1));
  console.log(`[menu] ${menu.items.length} produits -> menu.json`);
}

// Horaires pour l'écran de vitrine (tv.html) : lus sur la page d'accueil de la boutique, où le thème Shopify
// les publie (snippets/ouvertures-exceptionnelles.liquid -> var horaires / horairesExc). En cas d'échec on garde l'ancien fichier.
// Les dates de "horaires_exceptions" (menu-config.json) passent par-dessus : [] = fermé, [[10,0,13,0]] = ouvert 10h–13h.
const prevH = fs.existsSync('horaires.json') ? fs.readFileSync('horaires.json', 'utf8').replace(/\r\n/g, '\n') : '';
let hours = prevH ? JSON.parse(prevH) : null;
if (!process.argv.includes('--offline')) {
  try {
    const res = await fetch(`https://${config.shop.domain}/`, { headers: { 'user-agent': 'angies-menu-ipad/1.0' } });
    const html = await res.text();
    const weekly = html.match(/var horaires=(\{.*?\});/)?.[1];
    const exc = html.match(/var horairesExc=(\{.*?\});/)?.[1];
    if (!weekly) throw new Error('horaires introuvables sur la page');
    // clés numériques sans guillemets ({3:[...]}) -> JSON valide
    const json = (s) => JSON.parse(s.replace(/([{,])(\d+):/g, '$1"$2":'));
    hours = { weekly: json(weekly), exceptions: exc ? json(exc) : {} };
  } catch (e) {
    console.warn(`[horaires] site illisible, anciens horaires gardés (${e.message})`);
  }
}
if (hours) {
  hours.exceptions = { ...hours.exceptions, ...config.horaires_exceptions };
  const out = JSON.stringify(hours, null, 1);
  if (prevH !== out) { fs.writeFileSync('horaires.json', out); console.log('[horaires] horaires.json mis à jour'); }
  else console.log('[horaires] aucun changement');
}
