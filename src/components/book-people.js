import {bookPeopleGraph} from './book-people-graph.js';
import {el,link,button} from '../dom.js';
const codes={genesis:['创','GEN'],exodus:['出','EXO'],leviticus:['利','LEV'],judges:['士','JDG'],'1-kings':['王上','1KI'],'2-kings':['王下','2KI'],daniel:['但','DAN']};
function referenceLink(reference){
  const [label,code]=codes[reference.bookId],range=reference.verseStart+(reference.verseStart===reference.verseEnd?'':'–'+reference.verseEnd);
  return link(`${label} ${reference.chapter}:${range} ↗`,`https://www.bible.com/bible/48/${code}.${reference.chapter}.${reference.verseStart}${reference.verseStart===reference.verseEnd?'':'-'+reference.verseEnd}`,'text-link');
}
export function bookPeople(data,book){
  const record=data.bookPeople.find(r=>r.bookId===book.id),host=el('section','book-people');
  if(!record){host.append(el('p','empty-state','本书卷的重要人物正在整理。'));return host;}
  host.append(el('p','muted',record.selectionNote));
  const search=el('input','book-people-search');search.type='search';search.placeholder='搜索人物、别名或身份';search.setAttribute('aria-label','搜索重要人物');
  const controls=el('div','book-people-controls'),switcher=el('div','book-people-switch');switcher.setAttribute('role','group');switcher.setAttribute('aria-label','人物展示方式');
  let graphMode=false;
  const graph=bookPeopleGraph(data,book,record.entries);graph.host.hidden=true;
  const listButton=button('人物列表',()=>setMode(false)),graphButton=button('家谱关系图',()=>setMode(true));
  function setMode(value){graphMode=value;scroller.hidden=value;graph.host.hidden=!value;listButton.setAttribute('aria-pressed',String(!value));graphButton.setAttribute('aria-pressed',String(value));render();}
  listButton.setAttribute('aria-pressed','true');graphButton.setAttribute('aria-pressed','false');switcher.append(listButton,graphButton);controls.append(search,switcher);
  const count=el('p','muted small');count.setAttribute('aria-live','polite');
  const scroller=el('div','guide-table-scroll book-people-scroll'),table=el('table','guide-name-table book-people-table');
  const caption=el('caption','muted small',book.name+' · 重要人物节选');
  const head=el('thead'),header=el('tr');
  for(const title of ['人物与别名','身份与关系','为什么记住他／她','关键经文']){const cell=el('th','',title);cell.scope='col';header.append(cell);}head.append(header);
  const body=el('tbody');table.append(caption,head,body);scroller.append(table);
  function aliases(entry,person){return [...new Set([person.name,...(person.aliases||[])])].filter(name=>name!==entry.displayName);}
  function render(){
    const query=search.value.trim().toLowerCase();
    const entries=record.entries.filter(entry=>{const person=data.peopleById.get(entry.personId);return [entry.displayName,person.name,...aliases(entry,person),entry.role,entry.thread,entry.importance,entry.note||''].join(' ').toLowerCase().includes(query);});
    graph.filter(new Set(entries.map(entry=>entry.personId)));
    count.textContent=graphMode?`本图精选 ${record.entries.length} 位 · 匹配 ${entries.length} 位（保留关系上下文）`:`本表精选 ${record.entries.length} 位 · 当前显示 ${entries.length} 位`;body.replaceChildren();
    for(const entry of entries){
      const person=data.peopleById.get(entry.personId),row=el('tr');row.dataset.personId=person.id;
      const name=el('th','book-person-identity');name.scope='row';name.append(el('span','book-person-name gender-'+(person.gender||'unknown'),entry.displayName));
      const otherNames=aliases(entry,person);if(otherNames.length)name.append(el('p','muted small','又名：'+otherNames.join('、')));
      const role=el('td','',entry.role),story=el('td');story.append(el('p','',entry.importance),el('p','muted small book-person-note',entry.thread));
      if(entry.note)story.append(el('p','muted small book-person-note',entry.note));
      const refs=el('td','book-person-refs');entry.references.forEach(r=>refs.append(referenceLink(r)));row.append(name,role,story,refs);body.append(row);
    }
    if(!entries.length){const row=el('tr'),cell=el('td','muted','没有找到匹配的人物。');cell.colSpan=4;row.append(cell);body.append(row);}
  }
  search.addEventListener('input',render);host.append(controls,count,scroller,graph.host,el('p','muted small','以主线和标志性意义为准，不按姓名出现次数排名；相关配角仍可在主题内容中查看。'));render();return host;
}
