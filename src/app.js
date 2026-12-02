import { bookPeople } from './components/book-people.js';
import { topicPage, topicView, topicIndex } from './components/topic.js';
import { chapterRecords } from './components/chapter-records.js';
import { readingGuide } from './components/reading-guide.js';
import { loadData } from './data.js';
import { el, button, link } from './dom.js';
import { mapLibrary } from './components/map-library.js';
import { journey } from './components/journey.js';
import { genealogy } from './components/genealogy.js';
import { eventMap } from './components/event-map.js';
import { objectDimensions } from './components/object-dimensions.js';
import { illustratedSequence } from './components/illustrated-sequence.js';

const app = document.getElementById('app');
try {
  const data = await loadData();
  const header = el('header', 'site-header');
  const brand = link('ReadBible', '#/', 'brand');
  brand.append(el('span', '', '经文与脉络'));
  const nav = el('nav', 'main-nav'); nav.setAttribute('aria-label', '主导航');
  nav.append(link('书卷目录', '#/'), link('主题阅读', '#/topics'), link('人物关系', '#/people'), link('地图资料', '#/maps'), link('历史地图', '#/atlas'));
  header.append(brand, nav, el('span', 'prototype-label', '探索原型 · 01'));
  const main = el('main'); main.id = 'main';
  const footer = el('footer', '', 'ReadBible / 阅读经文，看见脉络。资料与图表仍在整理，示意内容以标注为准。');
  app.replaceChildren(header, main, footer);
  const familyConfig = data.figuresById.get('genesis-4-family');
  const mapConfig = data.figuresById.get('kingdoms-map');
  function intro(kicker, title, description) {
    const block = el('div', 'page-intro');
    block.append(el('p', 'eyebrow', kicker), el('h1', '', title), el('p', 'intro-description', description));
    return block;
  }
  function home() {
    main.append(intro('READBIBLE', '书卷目录', '选择书卷，按主题阅读。'));
    const books = el('div', 'book-grid');
    for (const book of data.catalog) {
      const item = link('', `#/book/${book.id}`, 'book-card');
      const count=data.topics.filter(t=>t.bookId===book.id).length;
      item.append(el('span','eyebrow',book.section),el('h2','',book.name),el('span','small book-status',count?count+' 个主题 →':'主题整理中'));
      books.append(item);
    }
    main.append(books);
  }
  function bookPage(book) {
    main.append(link('← 书卷目录','#/','breadcrumb'),intro(book.section,book.name,'选择主题，查看相关经文、图表与阅读线索。'));
    const topics=data.topics.filter(t=>t.bookId===book.id);
    const grid=el('div','book-grid');
    for(const topic of topics){
      const card=link('','#/topics/'+topic.id,'book-card');
      card.append(el('span','eyebrow',topic.reference||topic.scope),el('h2','',topic.title),el('p','muted',topic.subtitle));grid.append(card);
    }
    if(!topics.length)grid.append(el('p','empty-state','本书卷的主题正在整理。'));
    main.append(grid);
    if(data.bookPeople.some(record=>record.bookId===book.id)){
      const peopleEntry=el('div','book-people-entry');
      peopleEntry.append(link('重要人物表 →','#/book/'+book.id+'/people','button'));
      main.append(peopleEntry);
    }
  }
  function appendFigures(host,content,options={}){
    for(const id of content.figureIds){
      const config=data.figuresById.get(id);
      if(config.kind==='genealogy')host.append(genealogy(data,config));
      else if(config.kind==='chapter-records')host.append(chapterRecords(data,config));
      else if(config.kind==='reading-guide')host.append(readingGuide(data,{...config,topicMode:options.topicMode}));
      else if(config.kind==='journey')host.append(journey(data,config));
      else if(config.kind==='event-map')host.append(eventMap(data,config,content.eventId));
      else if(config.kind==='object-dimensions')host.append(objectDimensions(data,config));
      else if(config.kind==='illustrated-sequence'){
        const view=illustratedSequence(data,config);host.append(view);if(view.versionControls)host.append(view.versionControls);
      }else throw new Error('未知图表类型：'+config.kind);
    }
  }
  function resourceTopic(topic,book,partId){
    main.append(link('← '+book.name+'主题目录','#/book/'+book.id,'breadcrumb'),intro(topic.scope,topic.title,topic.subtitle));
    const host=el('div','topic-view'),nav=el('nav','topic-nav');nav.setAttribute('aria-label','主题内容');
    const selected=topic.resourceGroups.find(g=>g.id===partId)||topic.resourceGroups[0];
    for(const group of topic.resourceGroups){const a=link(group.title,'#/topics/'+topic.id+'?section='+group.id,'button');if(group===selected)a.setAttribute('aria-current','page');nav.append(a);}
    host.append(nav,el('h2','',selected.title));
    for(const number of selected.chapterNumbers){
      const content=data.chapters.find(c=>c.bookId===book.id&&c.number===number);
      host.append(el('p','muted',content.summary));appendFigures(host,content,{topicMode:true});
      if(content.sections?.length){const outline=el('section','chapter-outline');outline.append(el('h2','','阅读线索'));for(const item of content.sections){const block=el('div','outline-section');block.append(el('h3','',item.title),el('p','muted',item.text));outline.append(block);}host.append(outline);}
      const sources=el('section','chapter-sources');sources.append(el('h2','','经文与资料来源'));
      for(const note of content.notes||[])sources.append(el('p','muted small',note));
      for(const source of content.sources||[])sources.append(link(source.title+' ↗',source.url,'text-link'));host.append(sources);
    }
    for(const a of host.querySelectorAll('a')){
      const match=a.getAttribute('href')?.match(/^#\/book\/([^/]+)\/(\d+)$/);
      if(!match)continue;
      for(const candidate of data.topics.filter(t=>t.bookId===match[1]&&t.resourceGroups)){
        const group=candidate.resourceGroups.find(g=>g.chapterNumbers.includes(Number(match[2])));
        if(group){a.href='#/topics/'+candidate.id+'?section='+group.id;break;}
      }
    }
    main.append(host);
  }
  function renderTopic(topic,sectionId){
    const book=data.catalog.find(b=>b.id===topic.bookId);
    if(topic.resourceGroups)resourceTopic(topic,book,sectionId);
    else if(topic.plagues)topicPage(main,book,topic,intro);
    else main.append(link('← '+book.name+'主题目录','#/book/'+book.id,'breadcrumb'),intro(topic.scope,topic.title,topic.subtitle),topicView(data,topic,sectionId));
  }
  function chapterPage(book, number) {
    const content = data.chapters.find(c => c.bookId === book.id && c.number === number);
    main.append(link(`← ${book.name}目录`, `#/book/${book.id}`, 'breadcrumb'));
    const shell = el('div', 'chapter-layout');
    const sidebar = el('aside', 'chapter-sidebar');
    const label = el('label', '', '切换章节');label.htmlFor = 'chapter-picker';
    const select = el('select');select.id = 'chapter-picker';
    for (let n = 1; n <= book.chapters; n++) { const option = el('option', '', `第 ${n} 章`);option.value=n;option.selected=n===number;select.append(option); }
    select.onchange = () => { location.hash = `#/book/${book.id}/${select.value}`; };
    sidebar.append(el('h2', '', book.name), label, select, el('p', 'muted small', '图表引用共用资料，同一人物可以跨章节查看。'));
    const article = el('article');
    article.append(intro(`CHAPTER ${String(number).padStart(2, '0')}`, content?.title || `${book.name} 第${number}章`, content?.summary || '这一章的资料尚未整理。可以继续浏览目录，或先查看已有的交互样本。'));
    if (content) {
      if(book.id==='exodus'&&number===25)article.append(link('继续按主题读：帐幕、院子与祭司衣袍 →','#/topics/tabernacle','sample-card'));
      appendFigures(article,content);
      const relatedMaps = data.mapLibrary.filter(record => record.chapters.some(c => c.bookId === book.id && c.number === number));
      if (relatedMaps.length) {
        const resources = el('section', 'chapter-map-resources');
        resources.append(el('h2', '', '地图参考资料'));
        for (const record of relatedMaps) {
          const entry = link('', '#/maps?map=' + record.id, 'chapter-map-link');
          const label = el('span', '', record.title);
          label.append(el('small', 'muted', record.language + ' · 查看原图与来源 →'), el('small', 'muted', record.creator + ' · ' + record.license));
          entry.append(label);resources.append(entry);
        }
        article.append(resources);
      }
      if (content.sections?.length) {
        const outline = el('section', 'chapter-outline');
        outline.append(el('h2', '', '本章结构'));
        for (const section of content.sections) {
          const block = el('div', 'outline-section');
          block.append(el('h3', '', section.title), el('p', 'muted', section.text));
          outline.append(block);
        }
        article.append(outline);
      }
      if (content.notes?.length || content.sources?.length) {
        const sources = el('section', 'chapter-sources');
        sources.append(el('h2', '', '阅读说明与来源'));
        for (const note of content.notes || []) sources.append(el('p', 'muted small', note));
        for (const source of content.sources || []) sources.append(link(source.title + ' ↗', source.url, 'text-link'));
        if (content.processing) sources.append(el('p', 'muted small', `处理状态：已做原型 · ${content.processing.review}`));
        article.append(sources);
      }
    } else {
      const empty = el('div', 'empty-state');
      empty.append(el('h2', '', '等待加入经文脉络'), el('p', 'muted', '这里会放入本章的人物关系、地图与文本结构。'), link('先看创世记 4章 →', '#/book/genesis/4', 'text-link'), link('或看历史地图 →', '#/atlas', 'text-link'));
      article.append(empty);
    }
    const pager = el('nav', 'chapter-pager');pager.setAttribute('aria-label', '前后章节');
    if (number > 1) pager.append(link('← 上一章', `#/book/${book.id}/${number-1}`, 'button'));
    if (number < book.chapters) pager.append(link('下一章 →', `#/book/${book.id}/${number+1}`, 'button'));
    article.append(pager);shell.append(sidebar, article);main.append(shell);
  }
  function render() {
    main.replaceChildren();
    const [path, query = ''] = (location.hash.slice(1) || '/').split('?');
    const params = new URLSearchParams(query);
    const parts = path.split('/').filter(Boolean);
    if (!parts.length) home();
    else if (parts[0] === 'book') {
      const book = data.catalog.find(b => b.id === parts[1]);
      const number = Number(parts[2]);
      if (book && parts.length === 2) bookPage(book);
      else if(book&&parts.length===3&&parts[2]==='people')main.append(link('← '+book.name+'主题目录','#/book/'+book.id,'breadcrumb'),intro(book.section,book.name+' · 重要人物表','抓住本书的主线人物与具有标志性意义的人物。'),bookPeople(data,book));
      else if (book && parts.length === 4 && parts[2] === 'topic' && data.topics.some(t => t.bookId === book.id && t.id === parts[3])) renderTopic(data.topics.find(t => t.bookId === book.id && t.id === parts[3]),params.get('section'));
      else if (book && parts.length === 3 && Number.isInteger(number) && number >= 1 && number <= book.chapters) chapterPage(book, number);
      else main.append(intro('404', '没有找到这个章节', '请从书卷目录重新选择。'), link('返回目录', '#/', 'text-link'));
    } else if(parts[0]==='topics'){
      if(parts.length===1)main.append(intro('TOPICS','主题阅读','从一个主题出发，串起相关经文、图表与参考图片。'),topicIndex(data));
      else{const topic=data.topics.find(t=>t.id===parts[1]);if(topic)renderTopic(topic,params.get('section'));else main.append(intro('404','没有找到这个主题','请返回主题目录。'),link('返回主题目录','#/topics','text-link'));}
    } else if (parts[0] === 'people') {
      main.append(intro('PEOPLE & RELATIONSHIPS', '人物可以跨越章节，资料只维护一份。', '全局视图目前接入创世记第4、5、10、11、25、28–30章样本。展开连接处，沿家族分支继续阅读。'), genealogy(data, familyConfig, { global:true, focusId:params.get('focus'), returnHash:params.get('from') }));
    } else if (parts[0] === 'maps') {
      main.append(intro('MAP LIBRARY', '地图资料', '查找地图参考资料，点击链接到原网站查看。保留来源、署名和许可说明。'), mapLibrary(data, params.get('map')));
    } else if (parts[0] === 'atlas') {
      main.append(intro('PLACES & EVENTS', '拖动时间，看叙事向前推进。', '每一个节点同步更新区域状态、地点与事件说明，也能回到对应章节。'), eventMap(data, mapConfig));
    } else main.append(intro('404', '页面尚不存在', '请返回书卷目录。'), link('返回目录', '#/', 'text-link'));
    nav.querySelectorAll('a').forEach(a => { const active = a.hash === '#/' ? !parts.length || parts[0] === 'book' : a.hash === `#/${parts[0]}`; if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current'); });
    const heading = main.querySelector('h1');
    document.title = `${heading?.textContent || '经文与脉络'} · ReadBible`;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);render();
} catch (error) {
  app.replaceChildren(el('div', 'loading', `资料加载失败：${error.message}。请通过 npm run dev 打开项目。`));
}
