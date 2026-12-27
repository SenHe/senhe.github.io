'use strict';
const nav = document.querySelector('#nav');
const menu = document.querySelector('.menu');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
function updateNav() {
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= window.innerHeight * .28) active = i;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3) active = sections.length - 1;
  links.forEach((link, i) => {
    if (active === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', updateNav);
updateNav();

const filters = document.querySelector('#filters');
const topics = [...filters.querySelectorAll('button')];
const search = filters.querySelector('input');
const papers = [...document.querySelectorAll('.paper')];
// Keep the original author order, including in previews and search results.
const publicationData = new Map();
for (const paper of papers) {
  const key = paper.id.slice(4);
  const full = paper.querySelector('.authors');
  const names = full.textContent.split(', ');
  const entry = { full, search: (paper.textContent + ' ' + key).toLowerCase() };
  publicationData.set(paper, entry);
  if (names.length <= 7) continue;

  const short = document.createElement('p');
  short.className = 'authors summary-authors';
  let last = -1;
  names.forEach((name, i) => {
    if (i >= 3 && i !== names.length - 1 && name !== 'Sen He') return;
    if (last >= 0) short.append(i > last + 1 ? ' … ' : ', ');
    if (name === 'Sen He') {
      const emphasis = document.createElement('strong');
      emphasis.textContent = name;
      short.append(emphasis);
    } else {
      short.append(name);
    }
    last = i;
  });

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toggle-authors';
  full.id = 'authors-' + key;
  toggle.setAttribute('aria-controls', full.id);
  full.before(short);
  full.after('  ', toggle);
  entry.show = expanded => {
    full.hidden = !expanded;
    short.hidden = expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Show fewer' : 'All ' + names.length + ' authors';
    toggle.setAttribute('aria-label', toggle.textContent + ' · ' + paper.querySelector('h4').textContent);
  };
  entry.show(false);
  entry.preview = short.textContent.toLowerCase();
  toggle.addEventListener('click', () => entry.show(full.hidden));
}
const empty = document.querySelector('#empty');
let topic = 'all';
function filterPapers() {
  const words = search.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const paper of papers) {
    const entry = publicationData.get(paper);
    const content = entry.search;
    paper.hidden = !(topic === 'all' || paper.dataset.topics.includes(topic)) || !words.every(word => content.includes(word));
    if (paper.hidden) {
      if (entry.openedBySearch) {
        entry.show(false);
        entry.openedBySearch = false;
      }
      continue;
    }
    count++;
    if (entry.show) {
      const authors = entry.full.textContent.toLowerCase();
      const match = words.some(word => word && authors.includes(word) && !entry.preview.includes(word));
      if (match || entry.openedBySearch) entry.show(match);
      entry.openedBySearch = match;
    }
  }
  document.querySelectorAll('.year').forEach(year => { year.hidden = !year.querySelector('.paper:not([hidden])'); });
  topics.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
  empty.hidden = count !== 0;
  document.querySelector('#matches').textContent = count + (count === 1 ? ' publication' : ' publications');
  updateNav();
}
topics.forEach(button => button.addEventListener('click', () => {
  topic = button.dataset.topic;
  filterPapers();
}));
search.addEventListener('input', filterPapers);
function resetPapers() {
  search.value = '';
  topic = 'all';
  filterPapers();
}
empty.querySelector('button').addEventListener('click', () => { resetPapers(); search.focus(); });
document.querySelector('.featured .minor-link').addEventListener('click', resetPapers);
filters.hidden = false;

const detail = document.querySelector('#detail');
const demo = detail.querySelector('.demo');
const descriptions = {
  tuna2: 'Tuna-2 represents images as patches of pixels. It uses this representation to interpret images and to generate new ones like the two shown here.',
  saber: 'Saber learns from videos paired with text. During training, it uses partially masked frames as references to learn which details to preserve in a new scene.',
  onestory: 'These four shots play side by side so you can compare how OneStory preserves the cat’s appearance as the scene changes.',
  vton: 'The left panel shows the original photo. The middle panel shows the garment, and the right panel shows the virtual try-on result.'
};
function openDetail(key) {
  const paper = document.getElementById('pub-' + key);
  const title = paper.querySelector('h4').textContent;
  detail.querySelector('.venue').replaceChildren(...Array.from(paper.querySelector('.venue').childNodes, node => node.cloneNode(true)));
  detail.querySelector('h2').textContent = title;
  detail.querySelector('.summary').textContent = descriptions[key] || '';
  detail.querySelector('.authors').replaceChildren(...Array.from(publicationData.get(paper).full.childNodes, node => node.cloneNode(true)));
  detail.querySelector('.sources').replaceChildren(...Array.from(paper.querySelectorAll('.sources a'), node => node.cloneNode(true)));
  demo.replaceChildren();
  const base = 'assets/projects/';
  if (key === 'tuna2') {
    const gallery = document.createElement('div');
    gallery.className = 'gallery';
    for (const [image, label] of [['flower', 'Portrait with yellow flowers'], ['space', 'Earth seen through a spacecraft window']]) {
      const button = document.createElement('button');
      const img = new Image();
      img.src = base + image + '.webp';
      img.alt = label;
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label','Enlarge ' + label);
      button.addEventListener('click', () => {
        const expanded = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', String(!expanded));
        button.setAttribute('aria-label', (expanded ? 'Enlarge ' : 'Reduce ') + label);
      });
      button.append(img);
      gallery.append(button);
    }
    demo.append(gallery);
  } else if (paper.querySelector('use').getAttribute('href') === '#play') {
    const video = document.createElement('video');
    const mediaDir = ['onestory','vton'].includes(key) ? 'research-media/' : base;
    video.src = mediaDir + key + '.mp4';
    video.controls = true;
    video.playsInline = true;
    video.loop = true;
    video.muted = true;
    video.setAttribute('aria-label', title + ' — silent research demo');
    video.poster = mediaDir + key + '.webp';
    video.className = 'clip-' + key;
    demo.append(video);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {});
  } else {
    const img = new Image();
    img.src = base + key + '.webp';
    img.alt = title + ' — paper figure';
    demo.append(img);
  }
  detail.showModal();
  detail.scrollTop = 0;
}
document.querySelectorAll('[data-open]').forEach(trigger => {
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !detail.showModal) return;
    e.preventDefault();
    openDetail(trigger.dataset.open);
  });
});
detail.querySelector('.close').addEventListener('click', () => detail.close());
detail.addEventListener('click', e => { if (e.target === detail) detail.close(); });
detail.addEventListener('close', () => {
  demo.querySelector('video')?.pause();
  demo.replaceChildren();
});
