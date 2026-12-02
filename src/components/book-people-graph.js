import {el,svg} from '../dom.js';

// Follow shared family records, stopping at the nearest selected ancestor.
export function importantRelationships(data,entries){
  const selected=new Set(entries.map(e=>e.personId)),edges=[],seen=new Set();
  for(const entry of entries){
    const queue=[{id:entry.personId,skipped:[],visited:new Set([entry.personId])}];
    while(queue.length){
      const step=queue.shift();
      for(const family of data.families.filter(f=>!f.overviewAlternativeTo&&f.children.includes(step.id))){
        for(const parent of family.parents){
          if(step.visited.has(parent))continue;
          if(selected.has(parent)){
            const key=parent+'>'+entry.personId;
            if(!seen.has(key)){seen.add(key);edges.push({from:parent,to:entry.personId,kind:'parent',skipped:step.skipped.slice().reverse()});}
          }else queue.push({id:parent,skipped:[...step.skipped,parent],visited:new Set([...step.visited,parent])});
        }
      }
    }
  }
  for(const family of data.families.filter(f=>!f.overviewAlternativeTo&&f.relationship==='夫妻')){
    const parents=family.parents.filter(id=>selected.has(id));
    if(parents.length===2&&!edges.some(e=>e.kind==='spouse'&&e.from===parents[0]&&e.to===parents[1]))edges.push({from:parents[0],to:parents[1],kind:'spouse',label:'夫妻',skipped:[]});
  }
  return edges;
}

export function bookPeopleGraph(data,book,entries){
  const host=el('div','people-graph-view'),details=el('div','people-graph-details');details.setAttribute('aria-live','polite');
  const edges=importantRelationships(data,entries);
  if(book.id==='exodus')edges.push(
    {from:'aaron',to:'moses',kind:'sibling',label:'兄弟 · 出 6:20',skipped:[]},
    {from:'moses',to:'joshua',kind:'other',label:'助手 · 出 24:13',skipped:[]},
    {from:'moses',to:'pharaoh-exodus',kind:'other',label:'交涉／对立 · 出 5–12',skipped:[]}
  );
  const byId=new Map(entries.map(e=>[e.personId,e])),positions=new Map();
  // Spouses share a generation; each selected person appears exactly once.
  const group=new Map(entries.map(e=>[e.personId,e.personId]));
  function root(id){return group.get(id)===id?id:root(group.get(id));}
  for(const edge of edges.filter(e=>e.kind==='spouse'))group.set(root(edge.to),root(edge.from));
  const ranks=new Map();
  function rank(id,visiting=new Set()){
    id=root(id);if(ranks.has(id))return ranks.get(id);if(visiting.has(id))return 0;
    const next=new Set([...visiting,id]);
    const parents=edges.filter(e=>e.kind==='parent'&&root(e.to)===id&&root(e.from)!==id);
    const value=parents.length?Math.max(...parents.map(e=>rank(e.from,next)+(e.skipped.length?2:1))):0;
    ranks.set(id,value);return value;
  }
  const rows=new Map();
  for(const entry of entries){const r=rank(entry.personId);if(!rows.has(r))rows.set(r,[]);rows.get(r).push(entry.personId);}
  let width=Math.max(560,...[...rows.values()].map(row=>row.length*156+64)),height=(Math.max(...rows.keys())+1)*138+48;
  for(const [r,row] of rows)row.forEach((id,i)=>positions.set(id,{x:width/2+(i-(row.length-1)/2)*156,y:48+r*138}));
  if(book.id==='genesis'&&positions.has('cain'))positions.get('cain').x=100;
  if(book.id==='exodus'){
    width=720;height=360;
    positions.set('aaron',{x:190,y:65});positions.set('moses',{x:470,y:65});
    positions.set('joshua',{x:190,y:275});positions.set('pharaoh-exodus',{x:550,y:275});
  }
  // Unconnected people have no recorded family connection in this selection.
  if(!edges.length){width=640;height=Math.ceil(entries.length/3)*130+50;entries.forEach((e,i)=>positions.set(e.personId,{x:110+(i%3)*210,y:60+Math.floor(i/3)*130}));}
  const canvas=svg('svg',{viewBox:`0 0 ${width} ${height}`,width,height,role:'group','aria-label':book.name+'重要人物关系图'});
  canvas.append(svg('title',{},book.name+' · 精简人物关系图'));
  const lines=svg('g',{'class':'people-graph-lines'}),nodes=svg('g');canvas.append(lines,nodes);
  const name=id=>byId.get(id)?.displayName||data.peopleById.get(id)?.name||id;
  function activate(node,action){node.setAttribute('tabindex','0');node.setAttribute('role','button');node.addEventListener('click',action);node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();action();}});}
  const pairs=edges.filter(e=>e.kind==='spouse');
  for(const edge of edges){
    const a=positions.get(edge.from),b=positions.get(edge.to);if(!a||!b)continue;
    let start={x:a.x,y:a.y+24},end={x:b.x,y:b.y-24};
    if(edge.kind==='spouse'||edge.kind==='sibling'){start={x:a.x+Math.sign(b.x-a.x)*62,y:a.y};end={x:b.x-Math.sign(b.x-a.x)*62,y:b.y};}
    if(edge.kind==='parent'){
      const pair=pairs.find(p=>p.from===edge.from||p.to===edge.from);
      if(pair){
        const partner=pair.from===edge.from?pair.to:pair.from;
        const matching=edges.find(e=>e.kind==='parent'&&e.from===partner&&e.to===edge.to&&e.skipped.join()===edge.skipped.join());
        if(matching){if(edge.from===pair.to)continue;start={x:(a.x+positions.get(partner).x)/2,y:a.y};}
      }
    }
    const mid=(start.y+end.y)/2;
    const path=edge.kind==='spouse'||edge.kind==='sibling'?`M${start.x},${start.y} H${end.x}`:`M${start.x},${start.y} V${mid} H${end.x} V${end.y}`;
    lines.append(svg('path',{d:path,'class':edge.kind==='other'?'non-family':''}));
    if(edge.label)lines.append(svg('text',{x:(start.x+end.x)/2,y:edge.kind==='spouse'||edge.kind==='sibling'?a.y-12:mid-12,'text-anchor':'middle','class':'people-graph-label'},edge.label));
    if(edge.skipped.length){
      const label=`${name(edge.from)} → ${edge.skipped.map(name).join(' → ')} → ${name(edge.to)}`;
      const marker=svg('g',{'class':'people-graph-gap','aria-label':label,transform:`translate(${start.x},${mid})`});
      const firstName=name(edge.skipped[0]);
      marker.classList.add('people-graph-person','gender-'+(data.peopleById.get(edge.skipped[0])?.gender||'unknown'));
      marker.append(svg('title',{},label),svg('rect',{x:-62,y:-24,width:124,height:48,rx:5}),svg('text',{'text-anchor':'middle',y:5},firstName));
      if(edge.skipped.length>1)marker.append(svg('text',{'text-anchor':'middle',y:46,'class':'people-graph-label'},`… 后续省略 ${edge.skipped.length-1} 代`));
      activate(marker,()=>{details.replaceChildren(el('strong','',`省略 ${edge.skipped.length} 代`),el('p','',label),el('p','muted small','顺序来自共用族谱资料；省略的是中间世代，不代表直接父子关系。'));});nodes.append(marker);
    }
  }
  const personNodes=[];
  for(const entry of entries){
    const p=positions.get(entry.personId),person=data.peopleById.get(entry.personId);
    const node=svg('g',{'class':'people-graph-person gender-'+(person.gender||'unknown'),transform:`translate(${p.x},${p.y})`,'aria-label':entry.displayName+'：'+entry.role,'data-person-id':entry.personId});
    node.append(svg('title',{},entry.role+'；'+entry.importance),svg('rect',{x:-62,y:-24,width:124,height:48,rx:5}),svg('text',{'text-anchor':'middle',y:5},entry.displayName));
    activate(node,()=>details.replaceChildren(el('strong','',entry.displayName),el('p','',entry.role),el('p','',entry.importance),el('p','muted small',entry.thread)));
    nodes.append(node);personNodes.push([entry.personId,node]);
  }
  const scroll=el('div','people-graph-scroll');scroll.append(canvas);
  host.append(el('p','muted small',edges.length?'实线表示亲属关系；虚线表示其他关系。点击人物看简介，远代连接只补首位祖先，其后的世代仍省略；悬停或点击该节点可查看完整传承链。':'当前精选人物之间没有已整理的亲属连线，分别展示，不推定他们属于同一家族。'),scroll,details);
  details.append(el('p','muted','点击人物查看身份和主线说明。'));
  return {host,filter(ids){for(const [id,node] of personNodes)node.classList.toggle('is-dimmed',!ids.has(id));}};
}
