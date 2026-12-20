/* Products: the chew size guide and the flavour picker are built here from the catalogue data
   (B2B catalogue v5, pages 3–5), so every instance on the page shares one source.
   Also drives the Spotlight tabs. */
(() => {
  const section = document.getElementById('products');
  if (!section) return;

  // SKU grading chart (p5) matched to the dog weight guide (p4). `len` is the grade's mid length in cm.
  const GRADES = [
    { name: 'Ex Small', weight: '25–35 g', length: '5–6 cm', len: 5.5, yield: '~29–40', dogs: 'Up to 6.8 kg', breeds: 'Chihuahua, Toy Poodle, Papillon' },
    { name: 'Small', weight: '40–55 g', length: '6–9 cm', len: 7.5, yield: '~18–25', dogs: 'Up to 6.8 kg', breeds: 'Shih Tzu, Maltese, Yorkshire Terrier' },
    { name: 'Med', weight: '65–80 g', length: '12–14 cm', len: 13, yield: '~12–15', dogs: 'Up to 15.8 kg', breeds: 'Beagle, Cavalier King Charles Spaniel, French Bulldog' },
    { name: 'Large', weight: '90–120 g', length: '13–17 cm', len: 15, yield: '~8–11', dogs: 'Up to 25 kg', breeds: 'Border Collie, Siberian Husky, Australian Shepherd' },
    { name: 'XL', weight: '145–160 g', length: '15–18 cm', len: 16.5, yield: '~6–7', dogs: 'Over 25 kg', breeds: 'Golden Retriever, Labrador Retriever, German Shepherd' },
    { name: 'XXL', weight: '175–200 g', length: '16–20 cm', len: 18, yield: '~5–6', dogs: 'Over 36 kg', breeds: 'Great Dane, Mastiff' },
  ];
  const DEFAULT_GRADE = 2;

  // Flavour range (p3)
  const FLAVOURS = [
    { name: 'Regular', img: 'regular', tag: 'Original cheese recipe' },
    { name: 'Strawberry', img: 'strawberry', tag: 'Naturally sweet' },
    { name: 'Blueberry', img: 'blueberry', tag: 'Berry antioxidants' },
    { name: 'Pumpkin', img: 'pumpkin', tag: 'Pumpkin fibre' },
    { name: 'Mint', img: 'mint', tag: 'Fresh mint' },
    { name: 'Coconut', img: 'coconut', tag: 'Natural coconut oils' },
    { name: 'Turmeric', img: 'turmeric', tag: 'Golden turmeric root' },
    { name: 'Ashwagandha', img: 'ashwagandha', tag: 'Herbal infusion' },
    { name: 'Flax Seeds', img: 'flax', tag: 'Fibre and omega-3' },
    { name: 'Peanut Butter', img: 'peanut', tag: 'Roasted peanut flavour' },
  ];

  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  /* Size guide: a segmented control of grades, a 20 cm ruler the chew grows along, and the grade's stats */
  section.querySelectorAll('[data-sizer]').forEach(root => {
    root.classList.add('sizer');
    const grades = el('div', 'sizer-grades');
    grades.setAttribute('role', 'group');
    grades.setAttribute('aria-label', 'Chew size');
    const btns = GRADES.map((g, i) => {
      const b = el('button', 'grade', g.name);
      b.type = 'button';
      b.addEventListener('click', () => pick(i));
      grades.append(b);
      return b;
    });

    const ruler = el('div', 'ruler');
    ruler.setAttribute('aria-hidden', 'true');
    ruler.innerHTML =
      '<div class="ruler-bed"><img class="ruler-chew" src="assets/chew.webp" alt="" width="2014" height="381" draggable="false"></div>' +
      '<div class="ruler-scale">' + [0, 5, 10, 15, 20].map(cm => `<span style="left:${cm / 20 * 100}%">${cm}${cm === 20 ? ' cm' : ''}</span>`).join('') + '</div>';

    const stats = el('dl', 'sizer-stats');
    const rows = ['Weight', 'Length', 'Pieces per kg', 'Dog weight'].map(label => {
      const d = el('div');
      d.append(el('dt', '', label));
      const dd = el('dd');
      d.append(dd);
      stats.append(d);
      return dd;
    });
    const breeds = el('p', 'sizer-breeds');
    const live = el('div');
    live.setAttribute('aria-live', 'polite');
    live.append(stats, breeds);
    live.style.display = 'contents';

    const body = el('div', 'sizer-body');
    body.append(grades, ruler, live);
    root.append(body);

    function pick(i) {
      const g = GRADES[i];
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      ruler.style.setProperty('--len', g.len);
      [g.weight, g.length, g.yield, g.dogs].forEach((v, k) => { rows[k].textContent = v; });
      breeds.innerHTML = `<b>Example breeds:</b> ${g.breeds}`;
    }
    pick(DEFAULT_GRADE);
  });

  /* Flavour showcase: a static list, each flavour's key ingredient in a small round photo, its name and its benefit */
  const FLV_DIR = 'assets/products/flavours/';
  section.querySelectorAll('[data-flavours]').forEach(root => {
    const list = el('ul', 'flv-list');
    list.setAttribute('role', 'list');
    FLAVOURS.forEach(f => {
      list.append(el('li', 'flv-item',
        `<img class="flv-pic" src="${FLV_DIR}${f.img}.webp" alt="" width="160" height="160" loading="lazy" decoding="async" draggable="false">` +
        `<span class="flv-text"><span class="flv-name">${f.name}</span><span class="flv-benefit">${f.tag}</span></span>`));
    });
    root.append(list);
  });

  /* Spotlight tabs: manual activation on click, roving focus with the arrow keys */
  const tablist = section.querySelector('.spot-tabs');
  if (tablist) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const select = (i, focus) => {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', e => {
        const k = e.key;
        let n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = tabs.length - 1;
        if (n === null) return;
        e.preventDefault();
        select(n, true);
      });
    });
    /* In-panel links that open another tab, e.g. "See all 10 flavours" */
    section.querySelectorAll('.spot-jump[data-goto]').forEach(b => {
      b.addEventListener('click', () => {
        const i = tabs.findIndex(t => t.id === b.dataset.goto);
        if (i >= 0) select(i, true);
      });
    });
  }
})();
