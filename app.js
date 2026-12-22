const { chapters, foods, order } = window.thaalData;
const chapterNav = document.querySelector('#chapter-nav');
const verseContainer = document.querySelector('#verses');
const foodList = document.querySelector('#food-list');
const foodCount = document.querySelector('#food-count');
const emptyList = document.querySelector('#empty-list');
const search = document.querySelector('#search');
const chapterFilter = document.querySelector('#chapter-filter');
const pendingOnly = document.querySelector('#pending-only');
const dialog = document.querySelector('#photo-dialog');
const photo = document.querySelector('#dish-image');
const dishNote = document.querySelector('#dish-note');
const source = document.querySelector('#dish-source');
const reference = document.querySelector('#dish-reference');
const extraReference = document.querySelector('#dish-reference-extra');

function setDishLink(link, url) {
  link.hidden = !url;
  if (url) link.href = url;
  else link.removeAttribute('href');
}

function openDish(id) {
  const food = foods[id];
  document.querySelector('#dish-title').textContent = food.name;
  document.querySelector('#dish-meta').textContent = food.category;
  const details = [];
  if (food.note) details.push(food.note);
  if (!food.file) details.push('આ નામ માટે ચકાસેલો ફોટો હજી મળ્યો નથી.');
  if (food.generated) details.push('AIથી બનાવેલી રજૂઆત.');
  dishNote.textContent = details.join(' ');
  dishNote.hidden = !details.length;
  photo.hidden = !food.file;
  photo.alt = food.name;
  if (food.file) photo.src = food.file;
  else photo.removeAttribute('src');
  setDishLink(source, food.source);
  setDishLink(reference, food.reference === food.source ? '' : food.reference);
  setDishLink(extraReference, food.referenceExtra);
  dialog.showModal();
}

photo.addEventListener('error', () => {
  photo.hidden = true;
  dishNote.hidden = false;
  dishNote.textContent = 'ફોટો ખોલી શકાયો નથી.';
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});

const chapterFoodIds = new Map();
const chapterPanels = new Map();
chapters.forEach((chapter, index) => {
  const chapterId = 'thaal-' + (index + 1);
  const anchor = document.createElement('a');
  anchor.href = '#' + chapterId;
  anchor.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== anchor.hash) history.pushState(null, '', anchor.hash);
    showLinkedChapter(false);
  });
  const number = document.createElement('span');
  number.textContent = 'થાળ ' + chapter.number;
  const name = document.createElement('strong');
  name.textContent = chapter.title;
  anchor.append(number, name);
  chapterNav.append(anchor);
  chapterFilter.add(new Option('થાળ ' + chapter.number + ' · ' + chapter.title, chapterId));

  const group = document.createElement('section');
  group.className = 'chapter';
  group.id = chapterId;
  const heading = document.createElement('h2');
  heading.textContent = chapter.title;
  heading.id = chapterId + '-title';
  group.setAttribute('aria-labelledby', heading.id);
  const header = document.createElement('header');
  header.className = 'chapter-heading';
  const subtitle = document.createElement('p');
  subtitle.className = 'eyebrow';
  subtitle.textContent = 'થાળ ' + chapter.number + (chapter.description ? ' · ' + chapter.description : '');
  header.append(subtitle, heading);
  group.append(header);
  if (index === 0) group.append(document.querySelector('#first-thaal-jumps').content.cloneNode(true));
  const used = new Set();
  const chapterTerms = new Map();

  for (const verse of chapter.verses) {
    const row = document.createElement('article');
    row.className = 'verse';
    row.id = (index === 0 ? 'verse-' : chapterId + '-verse-') + verse.key;
    const label = document.createElement('span');
    label.className = 'verse-number';
    label.textContent = verse.number;
    const lines = document.createElement('p');
    let start = 0;
    for (const [offset, length, id] of chapter.mentions[verse.key] || []) {
      lines.append(verse.text.slice(start, offset));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'word';
      button.textContent = verse.text.slice(offset, offset + length);
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', () => openDish(id));
      lines.append(button);
      start = offset + length;
      used.add(id);
      const terms = chapterTerms.get(id) || new Set();
      terms.add(button.textContent);
      chapterTerms.set(id, terms);
    }
    lines.append(verse.text.slice(start));
    row.append(label, lines);
    group.append(row);
  }
  if (index === 0 && foods['146']) used.add('146');
  const pager = document.createElement('nav');
  pager.className = 'chapter-pager';
  pager.setAttribute('aria-label', 'બીજો થાળ વાંચો');
  for (const [neighbor, label] of [[index - 1, '← પાછલો થાળ'], [index + 1, 'આગળનો થાળ →']]) {
    if (!chapters[neighbor]) continue;
    const link = document.createElement('a');
    link.href = '#thaal-' + (neighbor + 1);
    if (neighbor > index) link.className = 'chapter-next';
    link.textContent = label;
    pager.append(link);
  }
  group.append(pager);
  chapterFoodIds.set(chapterId, { used, chapterTerms });
  chapterPanels.set(chapterId, { anchor, group });
  verseContainer.append(group);
});

let activeChapterId;
function showLinkedChapter(scrollToTarget) {
  const targetId = location.hash.slice(1);
  const chapterMatch = targetId.match(/^(thaal-\d+)(?:-verse-.+)?$/);
  const linkedChapterId = chapterMatch?.[1];
  let chapterId = activeChapterId || 'thaal-1';
  if (chapterPanels.has(linkedChapterId)) chapterId = linkedChapterId;
  if (!targetId || targetId.startsWith('verse-')) chapterId = 'thaal-1';
  if (chapterId === activeChapterId) return;
  activeChapterId = chapterId;
  for (const [id, { anchor, group }] of chapterPanels) {
    const active = id === chapterId;
    group.hidden = !active;
    if (active) anchor.setAttribute('aria-current', 'true');
    else anchor.removeAttribute('aria-current');
  }
  if (scrollToTarget && (linkedChapterId || targetId.startsWith('verse-'))) {
    requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView());
  }
}
showLinkedChapter(true);
window.addEventListener('hashchange', () => showLinkedChapter(true));

const cards = order.map(id => {
  const food = foods[id];
  const button = document.createElement('button');
  button.className = 'food-card';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  if (food.file) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.src = food.file;
    button.append(image);
  } else {
    const empty = document.createElement('span');
    empty.className = 'card-empty';
    empty.textContent = 'ફોટો બાકી';
    button.append(empty);
  }
  const name = document.createElement('strong');
  name.textContent = food.name;
  button.append(name);
  button.addEventListener('click', () => openDish(id));
  foodList.append(button);
  const aliases = [...chapterFoodIds.values()].flatMap(({ chapterTerms }) => [...(chapterTerms.get(id) || [])]);
  return { id, button, terms: [food.name, food.query || '', ...aliases].join(' ').normalize().toLowerCase() };
});

function filterGallery() {
  const query = search.value.trim().normalize().toLowerCase();
  const chapter = chapterFoodIds.get(chapterFilter.value);
  let visible = 0;
  for (const { id, button, terms } of cards) {
    button.hidden = Boolean((chapter && !chapter.used.has(id)) || !terms.includes(query) || (pendingOnly.checked && foods[id].file));
    if (!button.hidden) visible++;
  }
  emptyList.hidden = visible > 0;
  foodList.hidden = visible === 0;
  foodCount.textContent = galleryNumber.format(visible) + ' વાનગીઓ';
  foodList.scrollTop = 0;
}
const galleryNumber = new Intl.NumberFormat('gu-u-nu-gujr');
search.addEventListener('input', filterGallery);
chapterFilter.addEventListener('change', filterGallery);
pendingOnly.addEventListener('change', filterGallery);
filterGallery();
