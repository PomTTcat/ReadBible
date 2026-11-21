import { el, link } from '../dom.js';

export function topicPage(main, book, topic, intro) {
  main.append(link(`← ${book.name}主题目录`, `#/book/${book.id}`, 'breadcrumb'));
  const article = el('article', 'topic-page');
  article.append(intro(topic.reference, topic.title, topic.subtitle));
  const nav = el('nav', 'sample-links'); nav.setAttribute('aria-label', '主题内导航');
  for (const [id, title] of [['overview','主题概览'],['plagues','十灾经过'],['chapters','章节概括'],['insights','主题解读'],['questions','思考与应用']]) {
    const control = el('button', 'button', title); control.type = 'button';
    control.onclick = () => document.getElementById(`topic-${id}`).scrollIntoView({behavior:'smooth'});
    nav.append(control);
  }
  article.append(nav);
  function section(id, title) {
    const node = el('section', 'chapter-outline'); node.id = `topic-${id}`;
    node.append(el('h2', '', title)); article.append(node); return node;
  }
  function blocks(host, items) {
    for (const item of items) {
      const block = el('div', 'outline-section');
      block.append(el('h3', '', item.title), el('p', '', item.text), el('p', 'muted small', item.reference));
      host.append(block);
    }
  }
  const overview = section('overview', '主题概览');
  overview.append(el('p', '', topic.summary)); blocks(overview, topic.background);
  const plagues = section('plagues', '十灾经过');
  plagues.append(el('p', 'muted', '按叙事顺序展开，每一灾同时观察发生的事与法老的回应。'));
  for (const plague of topic.plagues) {
    const card = el('details', 'topic-plague'); card.open = plague.number === 1;
    card.append(el('summary', '', `${String(plague.number).padStart(2,'0')} · ${plague.title}`), el('p', 'muted small', plague.reference), el('p', '', plague.summary), el('h3', '', '法老与人的回应'), el('p', '', plague.response));
    blocks(card, plague.stages || []);
    if (plague.illustration) {
      const { src, source, credit, alt, license = '公共领域', licenseUrl } = plague.illustration;
      const figure = el('figure');
      const image = el('img');
      image.src = src;
      image.alt = alt;
      image.loading = 'lazy';
      image.style.cssText = 'display:block;max-width:100%;max-height:32rem;height:auto';
      const caption = el('figcaption', 'muted small', `${credit} · `);
      caption.append(licenseUrl ? link(license, licenseUrl, 'text-link') : license, ' · ', link('图片来源 ↗', source, 'text-link'));
      image.addEventListener('error', () => { image.hidden = true; });
      figure.append(image, caption);
      card.append(figure);
    }
    plagues.append(card);
  }
  blocks(section('chapters', '相关章节概括'), topic.chapters);
  blocks(section('insights', '主题解读'), topic.insights);
  blocks(section('questions', '思考与应用'), topic.questions);
  const notes = section('sources', '阅读说明与经文来源');
  for (const note of topic.notes) notes.append(el('p', 'muted small', note));
  for (let chapter = 7; chapter <= 12; chapter++) notes.append(link(`出埃及记 第${chapter}章 · 阅读经文 ↗`, `https://www.bible.com/bible/48/EXO.${chapter}.CUNPSS`, 'text-link topic-source'));
  main.append(article);
}
