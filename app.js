{
'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>(b%36).toString(36)).join('');
const r3=n=>Math.round((n+Number.EPSILON)*1000)/1000;
const nf=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}),rs=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const rsc=v=>v>=1e4?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(v):rs.format(v);
const num=v=>{v=String(v??'').replace(/R\$|\s/g,'');if(!v)return 0;if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(v))v=v.replace(/\./g,'');return /^-?\d*\.?\d+$|^-?\d+\.$/.test(v)?r3(+v):NaN};
const cru=n=>n?String(n).replace('.',','):'';
const hora=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const meia=(d=0)=>{const x=new Date();x.setHours(0,0,0,0);x.setDate(x.getDate()-d);return x.getTime()};
const diaTxt=t=>{const d=new Date(t);d.setHours(0,0,0,0);const n=d.getTime();if(n===meia())return'Hoje';if(n===meia(1))return'Ontem';return d.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'})};
const pl=(n,s,p)=>nf.format(n)+' '+(n===1?s:p);
const UN={un:'unidade',cx:'caixa',pct:'pacote',par:'par',rolo:'rolo',resma:'resma',kit:'kit',saco:'saco',kg:'quilo',g:'grama',L:'litro',ml:'mililitro',m:'metro','m²':'metro quadrado'};
const FRAC=new Set(['kg','g','L','ml','m','m²']);
const I=(p,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICO={prateleiras:'<path d="M5 3v18M19 3v18M5 10h14M5 18h14M9 10V6h5v4M10 18v-4h5v4"/>',painel:'<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',itens:'<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',historico:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',relatorios:'<path d="M5 20V10M12 20V4M19 20v-7"/>',e:'<path d="M12 4v14M6 12l6 6 6-6"/>',s:'<path d="M12 20V6M6 12l6-6 6 6"/>',a:'<path d="M5 12l5 5L19 7"/>',x:'<path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10"/>',mov:'<path d="M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4"/>',fechar:'<path d="M6 6l12 12M18 6 6 18"/>',cam:'<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>',lapis:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>'};
ICO.i=ICO.e;
const TIPO={e:'Entrada',s:'Saída',a:'Contagem',i:'Saldo inicial',x:'Estorno'};
const caixa=`<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M14 26h92v64H14z" fill="#c99a66"/><path d="M78 26h28v64H78z" fill="#b5844f"/><path d="M10 14h100v14H10z" fill="#d9ad7a"/><path d="M52 14h16v30H52z" fill="#efd9b4"/><path d="M22 60h30v20H22z" fill="#fff"/><path d="M26 66h22M26 73h14" stroke="#8b6a45" stroke-width="3"/></svg>`;
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp|svg\+xml)[;,]/.test(s);
const img=it=>okImg(it?.thumb)?`<img src="${esc(it.thumb)}" alt="" loading="lazy">`:caixa;
const pref={get(k){try{return localStorage.getItem('almox.'+k)}catch{return null}},set(k,v){try{localStorage.setItem('almox.'+k,v)}catch{}}};

/* ---------- dados ---------- */
const S={itens:new Map,lotes:new Map,locais:new Map,cfg:{},modo:'',ad:null,vistos:{itens:0,movs:0,locais:0},conf:{itens:0,movs:0},erro:'',lento:false,podeEscrever:true,uid:null,user:null,nomes:{}};
let D={locais:[],loc:new Map,itens:[],movs:[],est:new Set,porItem:new Map};
let sess={id:'',m:[]},fila=Promise.resolve();
const espera=ms=>new Promise(r=>setTimeout(r,ms));

function memoria(semente){
  const d=new Map(Object.entries(semente));let cb;
  const emite=p=>{const c=p.split('/')[0];if(c==='fotos')return;
    if(c==='config')return cb('cfg',d.get('config/geral')||{},true);
    cb(c,new Map([...d].filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>[k.slice(c.length+1),v])),true)};
  return{inicia(f){cb=f;['itens/','movs/','locais/','config/'].forEach(emite)},para(){cb=()=>{}},
    async put(p,v){v=structuredClone(v);d.set(p,v);emite(p)},
    async patch(p,v){const n={...d.get(p),...structuredClone(v)};d.set(p,n);emite(p)},
    async del(p){d.delete(p);emite(p)},async get(p){return d.get(p)},async varios(L){for(const[id,v]of L)d.set('itens/'+id,structuredClone(v));emite('itens/')}}}

const SB_URL='https://pbxdedltrnnsfihissuq.supabase.co',SB_KEY='sb_publishable_GsGJt86tb_ieElxwsI53RA_dcoFLaZV',DOMINIO='@almoxarifado.example.com';
const sb=window.supabase?.createClient(SB_URL,SB_KEY,{auth:{storageKey:'almox-login',detectSessionInUrl:false}});
const ok=r=>{if(r.error)throw r.error;return r.data};
const umOuErro=r=>{const d=ok(r);if(!d?.length)throw{code:'sem_permissao'};return d[0]};

function nuvem(){
  const M={itens:new Map,locais:new Map,movs:new Map};let cb=()=>{},canal=null,relogio=0,vivo=true,rodando=null,denovo=false,carregou=false,maxN=0,ultimo='',cfg='';
  const COLS='id,cod,nome,cat,un,min,ideal,custo,lid,local,forn,barras,descricao,thumb,foto,arq,criado_em,atualizado_em';
  const item=x=>({nome:x.nome,cod:x.cod,cat:x.cat,un:x.un,min:+x.min,ideal:+x.ideal,custo:+x.custo,lid:x.lid||'',local:x.local,forn:x.forn,barras:x.barras,desc:x.descricao,thumb:x.thumb,foto:x.foto,arq:x.arq,criado:Date.parse(x.criado_em)});
  const lugar=x=>({tipo:x.tipo,nome:x.nome,desc:x.descricao});
  const linha=v=>{const{desc,criado,lid,saldo,...d}=v,o={...d};if(desc!==undefined)o.descricao=desc;if(lid!==undefined)o.lid=lid||null;return o};
  const cheio=v=>({cat:'',un:'un',min:0,ideal:0,custo:0,lid:null,local:'',forn:'',barras:'',descricao:'',thumb:'',foto:false,arq:false,...linha(v)});
  const manda=c=>{if(vivo)cb(c,c==='movs'?new Map([['x',{m:[...M.movs.values()].sort((a,b)=>a.n-b.n)}]]):new Map(M[c]),true)};
  const guarda=x=>{M.itens.set(x.id,item(x));if(x.atualizado_em>ultimo)ultimo=x.atualizado_em};
  async function paginas(f){const R=[];for(let k=0;;k+=1000){const d=ok(await f().range(k,k+999));R.push(...d);if(d.length<1000)return R}}
  async function traz(){
    const primeira=!carregou,desde=ultimo&&new Date(Date.parse(ultimo)-12e4).toISOString();
    const[it,ids,lo,mv,cf,us]=await Promise.all([
      paginas(()=>{const q=sb.from('almox_itens').select(COLS).order('id');return desde?q.gte('atualizado_em',desde):q}),
      primeira?null:paginas(()=>sb.from('almox_itens').select('id').order('id')),
      paginas(()=>sb.from('almox_locais').select('id,tipo,nome,descricao').order('id')),
      paginas(()=>sb.from('almox_movs').select('id,n,g,t,i,q,ts,custo,resp,setor,forn,nf,obs,est,por').gt('n',Math.max(0,maxN-50)).order('n')),
      sb.from('almox_config').select('empresa').maybeSingle().then(ok),
      sb.from('almox_usuarios').select('id,nome').then(ok)]);
    if(!vivo)return;
    let mi=primeira,mm=primeira;
    for(const x of it){const a=JSON.stringify(M.itens.get(x.id)||0);guarda(x);if(a!==JSON.stringify(M.itens.get(x.id)))mi=true}
    if(ids){const s=new Set(ids.map(x=>x.id));for(const k of[...M.itens.keys()])if(!s.has(k)){M.itens.delete(k);mi=true}}
    const la=JSON.stringify([...M.locais]);M.locais=new Map(lo.map(x=>[x.id,lugar(x)]));
    for(const x of mv)if(!M.movs.has(x.id)){M.movs.set(x.id,{...limpo(x),q:+x.q,ts:Date.parse(x.ts),...(x.custo!=null?{custo:+x.custo}:{})});maxN=Math.max(maxN,x.n);mm=true}
    for(const u of us)S.nomes[u.id]=u.nome;
    carregou=true;
    if(primeira||la!==JSON.stringify([...M.locais]))manda('locais');if(mi)manda('itens');if(mm)manda('movs');
    if(primeira||cfg!==(cf?.empresa||'')){cfg=cf?.empresa||'';cb('cfg',{empresa:cfg},true)}
    if(S.lento){S.lento=false;agenda()}}
  function sinc(){if(rodando){denovo=true;return rodando}
    return rodando=traz().catch(e=>{if(!vivo)return;if(!S.lento){S.lento=true;agenda()}if(/^PGRST30/.test(e?.code||''))confereSessao()}).finally(()=>{rodando=null;if(denovo&&vivo){denovo=false;sinc()}})}
  const volta=()=>{if(document.visibilityState==='visible')sinc()};let pulo=0;const logo=()=>{clearTimeout(pulo);pulo=setTimeout(sinc,250)};
  return{
    inicia(f){cb=f;sinc();canal=sb.channel('almox');for(const table of['almox_movs','almox_itens','almox_locais','almox_config'])canal.on('postgres_changes',{event:'*',schema:'public',table},logo);canal.subscribe();
      relogio=setInterval(()=>{if(S.lento||document.visibilityState==='visible')sinc()},30000);addEventListener('online',volta);document.addEventListener('visibilitychange',volta)},
    para(){vivo=false;clearInterval(relogio);clearTimeout(pulo);removeEventListener('online',volta);document.removeEventListener('visibilitychange',volta);if(canal)sb.removeChannel(canal)},
    async put(p,v){const[c,id]=p.split('/');
      if(c==='itens'){guarda(umOuErro(await sb.from('almox_itens').upsert({id,...cheio(v)}).select(COLS)));manda('itens')}
      if(c==='locais'){M.locais.set(id,lugar(umOuErro(await sb.from('almox_locais').upsert({id,tipo:v.tipo,nome:v.nome,descricao:v.desc||''}).select())));manda('locais')}
      if(c==='fotos')umOuErro(await sb.from('almox_fotos').upsert({item_id:id,d:v.d}).select('item_id'));
      if(c==='config'){cfg=umOuErro(await sb.from('almox_config').upsert({id:'geral',empresa:v.empresa||''}).select()).empresa;cb('cfg',{empresa:cfg},true)}},
    async patch(p,v){const[c,id]=p.split('/');
      if(c==='itens'){guarda(umOuErro(await sb.from('almox_itens').update(linha(v)).eq('id',id).select(COLS)));manda('itens')}
      if(c==='locais'){M.locais.set(id,lugar(umOuErro(await sb.from('almox_locais').update({tipo:v.tipo,nome:v.nome,descricao:v.desc||''}).eq('id',id).select())));manda('locais')}},
    async varios(L){for(const x of ok(await sb.from('almox_itens').upsert(L.map(([id,v])=>({id,...cheio(v)}))).select(COLS)))guarda(x);manda('itens')},
    async del(p){const[c,id]=p.split('/'),t={itens:'almox_itens',locais:'almox_locais',fotos:'almox_fotos'}[c],k=c==='fotos'?'item_id':'id';
      const d=ok(await sb.from(t).delete().eq(k,id).select(k));if(c==='fotos')return;if(!d.length)throw{code:'sem_permissao'};M[c].delete(id);manda(c);if(c==='locais')logo()},
    async get(p){const d=ok(await sb.from('almox_fotos').select('d').eq('item_id',p.split('/')[1]).maybeSingle());return d||undefined},
    async registra(ms){ok(await sb.rpc('almox_registrar',{p_movs:ms.map(({dt,...m})=>{if(!dt)delete m.ts;return m})}));await sinc();if(rodando)await rodando}}}

function liga(ad,modo){
  S.ad?.para();Object.assign(S,{ad,modo,itens:new Map,lotes:new Map,locais:new Map,cfg:{},vistos:{itens:0,movs:0,locais:0},conf:{itens:0,movs:0},erro:'',lento:false});sess={id:'',m:[]};
  clearTimeout(liga.t);liga.t=setTimeout(()=>{if(!S.conf.itens||!S.conf.movs){S.lento=true;agenda()}},10000);
  ad.inicia((c,v,certo)=>{if(S.ad!==ad)return;
    if(c==='cfg')S.cfg=v;else{S[c==='movs'?'lotes':c]=v;S.vistos[c]=1;if(certo)S.conf[c]=1}
    if(S.conf.itens&&S.conf.movs)S.lento=false;deriva();agenda()})}

function deriva(){
  const movs=[];for(const l of S.lotes.values())if(Array.isArray(l?.m))for(const m of l.m)if(m&&Number.isFinite(m.q)&&Number.isFinite(m.ts))movs.push({...m});
  movs.sort((a,b)=>a.ts-b.ts);
  const est=new Set(movs.filter(m=>m.t==='x').map(m=>m.est)),por=new Map;
  const locais=[...S.locais].map(([id,d])=>({...d,id,rot:rotulo(d)})).sort((a,b)=>a.rot.localeCompare(b.rot,'pt-BR',{numeric:true})),loc=new Map(locais.map(l=>[l.id,l]));
  const itens=[...S.itens].map(([id,d])=>({...d,id,lid:loc.has(d.lid)?d.lid:'',pos:d.local||'',local:[loc.get(d.lid)?.rot,d.local].filter(Boolean).join(', '),nome:String(d.nome||'Sem nome'),un:d.un||'un',min:+d.min||0,ideal:+d.ideal||0,saldo:0,cm:+d.custo||0,movs:[],ult:0}));
  itens.forEach(i=>por.set(i.id,i));
  // estornos se anulam aos pares: nem o original nem o estorno entram na conta
  for(const m of movs){const i=por.get(m.i);m.fora=m.t==='x'||est.has(m.id);if(!i)continue;i.movs.push(m);if(m.fora)continue;
    if(m.q>0&&m.custo>0&&(m.t==='e'||m.t==='i')){const b=Math.max(i.saldo,0);i.cm=(b*i.cm+m.q*m.custo)/(b+m.q)}
    i.saldo=r3(i.saldo+m.q);m.val=Math.abs(m.q)*i.cm;if(m.t==='s')i.ult=m.ts}
  for(const i of itens){i.valor=Math.max(i.saldo,0)*i.cm;i.st=i.saldo<0?'neg':i.saldo===0?'zero':i.min>0&&i.saldo<=i.min?'repor':'ok';i.falta=i.st==='neg'||i.st==='repor'||(i.st==='zero'&&i.min>0);i.busca=norm([i.nome,i.cod,i.barras,i.cat,i.local,i.forn].join(' '))}
  itens.sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  D={locais,loc,itens,movs,est,porItem:por}}

const ativos=()=>D.itens.filter(i=>!i.arq);
const pronto=()=>S.vistos.itens&&S.vistos.movs&&S.vistos.locais;
const rotulo=l=>l.tipo&&l.tipo!=='Outro'?l.tipo+' '+l.nome:String(l.nome||'');

function gravaMovs(ms){
  const ad=S.ad;if(ad.registra)return ad.registra(ms);
  const r=fila.catch(()=>{}).then(async()=>{
    for(let k=0;k<ms.length;){
      if(!sess.id||sess.m.length>=300)sess={id:new Date().toISOString().slice(0,7)+'-'+uid(),m:[]};
      const s=sess,parte=ms.slice(k,k+300-s.m.length),ids=new Set(parte.map(m=>m.id)),novo=[...s.m.filter(m=>!ids.has(m.id)),...parte];
      await ad.put('movs/'+s.id,{m:novo});s.m=novo;k+=parte.length}});
  fila=r;return r}
const limpo=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''&&v!==null));
const msgErro=e=>{const c=e?.code,t=String(e?.message||'');
  if(c==='P0001'&&t)return t;if(c==='23505')return /barras/.test(t)?'Esse código de barras já está em outro item.':/locais/.test(t)?'Esse lugar já está no cadastro.':'Esse código já está em outro item. Troque o código e salve de novo.';
  if(c==='23503')return'Esse item tem movimentações. Arquive em vez de excluir.';if(c==='42501'||c==='sem_permissao')return'Você não tem permissão para fazer isso. Fale com o administrador.';
  if(/^PGRST30|jwt/i.test(c+t))return'Sua sessão terminou. Entre de novo.';if(/^2[23]/.test(c||''))return'Algum campo tem um valor que não é aceito. Confira e tente de novo.';
  return'Não foi possível salvar. Confira a internet e tente de novo; o que você preencheu continua aqui.'};

/* ---------- telas ---------- */
const VISTAS=['painel','itens','prateleiras','historico','relatorios'];
let vista='painel',modo=pref.get('modo')||'rack',limI=60,limH=60,ag=0;
const agenda=()=>{if(ag)return;ag=setTimeout(()=>{ag=0;desenha()},0)};
function rota(){const h=location.hash.slice(1);vista=VISTAS.includes(h)?h:'painel';desenha();scrollTo(0,0)}
function menu(){
  const n=ativos().filter(i=>i.falta).length,T=[['painel','Painel'],['itens','Itens'],['prateleiras','Prateleiras'],['historico','Histórico'],['relatorios','Relatórios']];
  const a=([v,t],b)=>`<a href="#${v}" ${v===vista||(!b&&v==='itens'&&vista==='prateleiras')?'aria-current="page"':''}>${I(ICO[v])}${t}${b&&v==='painel'&&n?`<span class="bolha" title="itens para repor">${n}</span>`:''}</a>`;
  $('nav').innerHTML=T.map(t=>a(t,1)).join('');
  $('bx').innerHTML=a(T[0])+a(T[1])+`<button data-a="mov" data-t="s" class="w">${I(ICO.mov)}Registrar</button>`+a(T[3])+a(T[4])}
function desenha(){
  document.body.classList.toggle('ro',!S.podeEscrever&&S.modo==='nuvem');
  menu();aviso();listas();
  for(const v of VISTAS)$('v-'+v).hidden=v!==vista;
  if(!pronto()){if(vista!=='painel')return;$('v-painel').innerHTML=`<div class="vazio"><h2>${S.erro?'Os dados não abriram':'Abrindo o almoxarifado…'}</h2>${S.erro||S.lento?`<p>Confira a internet. A página abre sozinha quando a conexão voltar.</p>`:''}</div>`;return}
  ({painel,itens,prateleiras,historico,relatorios})[vista]();
  if($('d-det').open)detalhe(detId,true)}
function aviso(){
  let t='';
  if(S.modo==='exemplo')t='<span>Dados de exemplo. Nada do que você fizer aqui fica salvo.</span><button class="b cla" data-a="sairex">Sair do exemplo</button>';
  else if(S.erro&&pronto())t='<span>A conexão com os dados caiu. Recarregue a página.</span>';
  else if(S.lento&&pronto())t='<span>Sem conexão. Os saldos podem estar desatualizados.</span>';
  else if(S.modo==='nuvem'&&!S.podeEscrever)t='<span>Você está vendo o almoxarifado em modo de leitura.</span>';
  if($('aviso').dataset.t!==t){$('aviso').dataset.t=t;$('aviso').innerHTML=t}$('aviso').hidden=!t}
const unicos=a=>[...new Map(a.filter(Boolean).map(x=>[norm(x),x])).values()].sort((x,y)=>x.localeCompare(y,'pt-BR'));
function listas(){
  const op=(id,a)=>{const h=unicos(a).map(x=>`<option value="${esc(x)}">`).join('');if($(id)._h!==h){$(id)._h=h;$(id).innerHTML=h}};
  op('l-cat',D.itens.map(i=>i.cat));op('l-local',D.itens.map(i=>i.pos));op('l-forn',[...D.itens.map(i=>i.forn),...D.movs.map(m=>m.forn)]);op('l-resp',D.movs.map(m=>m.resp));op('l-setor',D.movs.map(m=>m.setor));
  opcoes('f-cat','<option value="">Categorias</option>'+unicos(ativos().map(i=>i.cat)).map(c=>`<option>${esc(c)}</option>`).join(''));
  const ol=D.locais.map(l=>`<option value="${esc(l.id)}">${esc(l.rot)}</option>`).join('');opcoes('f-loc','<option value="">Prateleiras</option>'+ol+'<option value="-">Sem prateleira</option>');if(pronto())opcoes('i-lid','<option value="">Sem prateleira</option>'+ol)}
function opcoes(id,h){const s=$(id),v=s.value;if(s._h===h)return;s._h=h;s.innerHTML=h;s.value=v;if(s.selectedIndex<0)s.value=''}

const selo=i=>i.st==='neg'?'<span class="st">Negativo</span>':i.st==='zero'?'<span class="st z">Zerado</span>':i.st==='repor'?'<span class="st">Repor</span>':'';
function nivel(i){if(!i.min&&!i.ideal)return'';const c=Math.max(i.ideal,i.min*3,i.saldo,1);return`<div class="niv ${i.falta?'b0':''}" role="img" aria-label="Saldo ${nf.format(i.saldo)}, mínimo ${nf.format(i.min)}"><i style="width:${Math.max(0,i.saldo/c*100)}%"></i>${i.min?`<b style="left:${i.min/c*100}%"></b>`:''}</div>`}
const vao=i=>`<article class="vao"><button class="img" data-a="ver" data-id="${esc(i.id)}" aria-label="Ver ${esc(i.nome)}">${img(i)}</button><div class="viga"><span class="tag">${esc(i.local||'Sem local')}</span>${selo(i)}</div><div class="inf"><div><h3>${esc(i.nome)}</h3><p class="sub">${esc([i.cod,i.cat].filter(Boolean).join(' · '))}</p></div><div style="display:grid;gap:10px">${nivel(i)}<div class="pe"><span class="qt">${nf.format(i.saldo)}<small>${esc(i.un)}</small></span><span class="mm w"><button class="qd" data-a="mov" data-t="e" data-id="${esc(i.id)}" title="Registrar entrada" aria-label="Registrar entrada de ${esc(i.nome)}">${I(ICO.e)}</button><button class="qd" data-a="mov" data-t="s" data-id="${esc(i.id)}" title="Registrar saída" aria-label="Registrar saída de ${esc(i.nome)}">${I(ICO.s)}</button></span></div></div></div></article>`;

const arte=`<svg class="arte" viewBox="0 0 420 240" aria-hidden="true"><path d="M70 38h66v60H70z" fill="#c99a66"/><path d="M96 38h14v22H96z" fill="#efd9b4"/><path d="M146 58h48v40h-48z" fill="#b5844f"/><path d="M166 58h9v16h-9z" fill="#efd9b4"/><path d="M262 48h80v50h-80z" fill="#4a86e8"/><path d="M262 48h80v10h-80z" fill="#1f56b5"/><path d="M278 70h30v16h-30z" fill="#fff"/><path d="M84 160h84v48H84z" fill="#4a86e8"/><path d="M84 160h84v10H84z" fill="#1f56b5"/><path d="M100 182h30v15h-30z" fill="#fff"/><path d="M232 148h56v60h-56z" fill="#c99a66"/><path d="M253 148h13v22h-13z" fill="#efd9b4"/><path d="M298 172h42v36h-42z" fill="#b5844f"/><path d="M30 98h360v16H30zM30 208h360v16H30z" fill="#e4601b"/><path d="M30 109h360v5H30zM30 219h360v5H30z" fill="#b9470d"/><path d="M30 14h16v226H30zM202 14h16v226h-16zM374 14h16v226h-16z" fill="#2c63c2"/><g fill="#0f2f6b">${[38,210,382].map(x=>[28,50,72,94,116,138,160,182,204,226].map(y=>`<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')).join('')}</g></svg>`;

function painel(){
  const A=ativos(),emp=`<button class="emp" data-a="empresa">${esc(S.cfg.empresa||'Dar um nome ao almoxarifado')} <span class="w">${I(ICO.lapis)}</span></button>`;
  if(!A.length){
    const certo=S.conf.itens;
    $('v-painel').innerHTML=certo?`<div class="vazio">${arte}<h1>As prateleiras estão vazias</h1><p>Cadastre o primeiro item com foto, quantidade e localização. Se você já controla em planilha, importe tudo de uma vez.</p><div class="acoes"><button class="b azul w" data-a="novo">Cadastrar item</button><button class="b cla w" data-a="importar">Importar planilha</button></div>${S.modo!=='exemplo'?'<button class="lk" data-a="exemplo">Ver como fica com dados de exemplo</button>':''}</div>`:'<div class="vazio"><h2>Abrindo o almoxarifado…</h2></div>';return}
  const rep=A.filter(i=>i.falta).sort((a,b)=>a.saldo/(a.min||1)-b.saldo/(b.min||1)),ini=new Date();ini.setDate(1);ini.setHours(0,0,0,0);
  const mes=D.movs.filter(m=>!m.fora&&m.ts>=ini.getTime());
  let rk=rep.slice(0,8),tit=rep.length>8?`Os 8 mais urgentes`:'Para repor';
  if(!rep.length){const d30=meia(30),c=i=>i.movs.filter(m=>!m.fora&&m.t==='s'&&m.ts>=d30).length;rk=A.map(i=>[c(i),i]).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]);tit=D.movs.some(m=>m.t==='s'&&!m.fora&&m.ts>=d30)?'Mais retirados em 30 dias':'Na prateleira'}
  const ult=[...D.movs].reverse().slice(0,5);
  $('v-painel').innerHTML=`<div class="faixa"><div>${emp}<h1>${rep.length?pl(rep.length,'item precisa','itens precisam')+' de reposição':'Nenhum item abaixo do mínimo'}</h1><div class="acoes w"><button class="b lar" data-a="mov" data-t="s">${I(ICO.s)}Registrar saída</button><button class="b bra" data-a="mov" data-t="e">${I(ICO.e)}Registrar entrada</button><button class="b fan" data-a="novo">Cadastrar item</button></div></div>
  <dl class="nums"><div><dt>Valor em estoque</dt><dd>${rsc(A.reduce((s,i)=>s+i.valor,0))}</dd></div><div><dt>Itens cadastrados</dt><dd>${nf.format(A.length)}</dd></div><div><dt>Entradas no mês</dt><dd>${mes.filter(m=>m.t==='e').length}</dd></div><div><dt>Saídas no mês</dt><dd>${mes.filter(m=>m.t==='s').length}</dd></div></dl></div>
  <div class="vista"><div class="cab"><h2>${tit}</h2>${rep.length?`<div class="acoes" style="margin:0"><button class="b cla" data-a="compra">Copiar lista de compra</button>${rep.length>8?'<button class="lk" data-a="verrepor">Ver todos</button>':''}</div>`:''}</div><div class="rack">${rk.map(vao).join('')}</div>
  <div class="duas"><section><h2>Movimento dos últimos 14 dias</h2>${grafico()}</section><section><h2>Últimos registros</h2>${ult.length?`<ul>${ult.map(m=>linhaMov(m,true)).join('')}</ul><a class="lk" href="#historico" style="display:inline-flex;align-items:center">Ver histórico completo</a>`:'<p class="sub">As entradas e saídas aparecem aqui.</p>'}</section></div></div>`}

function grafico(){
  const ds=[];for(let k=13;k>=0;k--){const a=meia(k),b=meia(k-1),M=D.movs.filter(m=>!m.fora&&m.ts>=a&&m.ts<b);ds.push({a,e:M.filter(m=>m.t==='e').length,s:M.filter(m=>m.t==='s').length})}
  const mx=Math.max(1,...ds.flatMap(d=>[d.e,d.s]));
  return`<div class="leg"><span><i style="background:var(--azul)"></i>Entradas</span><span><i style="background:var(--laranja)"></i>Saídas</span><span class="sub">itens registrados por dia</span></div><div class="graf" id="graf">${ds.map(d=>{const t=`${diaTxt(d.a)}: ${pl(d.e,'entrada','entradas')}, ${pl(d.s,'saída','saídas')}`;return`<button type="button" data-tip="${esc(t)}" aria-label="${esc(t)}"><i class="u" style="height:${d.e/mx*100}%"></i><hr><i class="d" style="height:${d.s/mx*100}%"></i><span>${new Date(d.a).getDate()}</span></button>`}).join('')}<output hidden></output></div>`}
function dicaGraf(b){const g=$('graf');if(!g)return;const o=g.querySelector('output');if(!b){o.hidden=true;return}o.hidden=false;o.textContent=b.dataset.tip;const w=o.offsetWidth/2,x=b.offsetLeft+b.offsetWidth/2;o.style.left=Math.min(Math.max(x,w),g.clientWidth-w)+'px'}

function filtrados(){
  const q=norm($('busca').value).split(/\s+/).filter(Boolean),c=$('f-cat').value,lo=$('f-loc').value,s=$('f-st').value,o=$('f-ord').value;
  let L=D.itens.filter(i=>(s==='arq')===!!i.arq&&(!c||norm(i.cat)===norm(c))&&(!lo||(lo==='-'?!i.lid:i.lid===lo))&&(s!=='repor'||i.falta)&&(s!=='zero'||i.saldo<=0)&&q.every(p=>i.busca.includes(p)));
  if(o==='local')L=[...L].sort((a,b)=>(a.local||'~').localeCompare(b.local||'~','pt-BR',{numeric:true}));if(o==='menor')L=[...L].sort((a,b)=>a.saldo-b.saldo);if(o==='valor')L=[...L].sort((a,b)=>b.valor-a.valor);return L}
function itens(){
  const L=filtrados();document.querySelectorAll('[data-a=modo]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===modo));
  $('conta').textContent=pl(L.length,'item','itens');
  const p=L.slice(0,limI);
  $('lista-itens').innerHTML=!D.itens.length?`<div class="vazio">${arte}<h2>Nenhum item cadastrado</h2><button class="b azul w" data-a="novo">Cadastrar item</button></div>`:!L.length?`<div class="vazio"><h2>Nenhum item com esse filtro</h2><p>Confira a busca ou limpe os filtros.</p><button class="b cla" data-a="limpar">Limpar busca e filtros</button></div>`:
    (modo==='rack'?`<div class="rack">${p.map(vao).join('')}</div>`:p.map(i=>`<button class="lin itl" data-a="ver" data-id="${esc(i.id)}"><span class="mini">${img(i)}</span><div><strong>${esc(i.nome)}</strong><span class="sub">${esc([i.cod,i.cat].filter(Boolean).join(' · '))}</span></div><span class="some">${esc(i.local||'Sem local')}</span><span class="some">${rs.format(i.valor)}</span><span class="dir"><span class="qt" style="font-size:28px">${nf.format(i.saldo)}<small>${esc(i.un)}</small></span>${selo(i)}</span></button>`).join(''))+(L.length>limI?`<div class="vazio" style="padding:24px"><button class="b cla" data-a="maisi">Mostrar mais itens</button></div>`:'')}

function linhaMov(m,curto){
  const i=D.porItem.get(m.i),cls=m.t==='x'?'a':m.q<0&&m.t==='s'?'s':m.t==='a'?'a':'e',quem=m.por&&S.nomes[m.por];
  const inf=[m.t==='s'?[m.resp,m.setor].filter(Boolean).join(', '):m.forn||m.resp,m.nf&&'NF '+m.nf,m.obs].filter(Boolean).join(' · ');
  const et=D.est.has(m.id);
  if(curto===2)return`<li class="lin ${et?'risc':''}" style="grid-template-columns:minmax(0,1fr) auto"><div><strong>${TIPO[m.t]||''}${et?' estornada':''}</strong><span class="sub">${[diaTxt(m.ts)+', '+hora(m.ts),inf].filter(Boolean).map(esc).join(' · ')}</span></div><span class="delta"><span class="${cls}">${I(ICO[m.t]||ICO.a)}</span>${m.q>0?'+':''}${nf.format(m.q)} ${esc(i?.un||'')}</span></li>`;
  return`<li class="lin ${et?'risc':''}"><button class="mini" data-a="ver" data-id="${esc(m.i)}" ${i?`aria-label="Ver ${esc(i.nome)}"`:'disabled'}>${img(i)}</button><div><strong>${esc(i?i.nome:'Item excluído')}</strong><span class="sub">${TIPO[m.t]||''}${et?' estornada':''}${inf?' · '+esc(inf):''}</span><span class="sub" style="display:block">${curto?diaTxt(m.ts)+', ':''}${hora(m.ts)}${!curto&&quem?' · registrado por '+esc(quem):''}</span></div><div class="dir"><span class="delta"><span class="${cls}">${I(ICO[m.t]||ICO.a)}</span>${m.q>0?'+':''}${nf.format(m.q)} ${esc(i?.un||'')}</span>${!curto&&!m.fora&&m.t!=='i'?`<button class="lk w" data-a="estornar" data-id="${esc(m.id)}">Estornar</button>`:''}</div></li>`}
function histFiltro(){
  const q=norm($('h-q').value).split(/\s+/).filter(Boolean),t=$('h-t').value,p=+$('h-p').value,de=p?meia(p-1):0;
  return D.movs.filter(m=>m.ts>=de&&(!t||m.t===t||(t==='e'&&m.t==='i'))&&(!q.length||(b=>q.every(x=>b.includes(x)))(norm([D.porItem.get(m.i)?.nome,D.porItem.get(m.i)?.cod,m.resp,m.setor,m.forn,m.nf,m.obs].join(' '))))).reverse()}
function historico(){
  const L=histFiltro();let d='',h='';
  for(const m of L.slice(0,limH)){const x=diaTxt(m.ts);if(x!==d){h+=(d?'</ul>':'')+`<h2 class="dia">${x}</h2><ul>`;d=x}h+=linhaMov(m)}
  $('lista-hist').innerHTML=L.length?h+'</ul>'+(L.length>limH?'<div class="vazio" style="padding:24px"><button class="b cla" data-a="maish">Mostrar mais registros</button></div>':''):`<div class="vazio"><h2>${D.movs.length?'Nenhum registro com esse filtro':'Nenhuma movimentação ainda'}</h2><p>${D.movs.length?'Mude o período, o tipo ou a busca.':'Cada entrada, saída e contagem fica guardada aqui, com data e responsável.'}</p></div>`;}

function relatorios(){
  const p=+$('r-p').value,de=meia(p-1),M=D.movs.filter(m=>!m.fora&&m.ts>=de),s=M.filter(m=>m.t==='s'),e=M.filter(m=>m.t==='e'),sv=a=>a.reduce((t,m)=>t+(m.val||0),0);
  const grupo=(a,k,v)=>{const g=new Map;for(const x of a){const n=k(x);g.set(n,(g.get(n)||0)+v(x))}return[...g].sort((x,y)=>y[1]-x[1])};
  const bar=(L,f,c='',v='Sem dados neste período.')=>{const mx=Math.max(...L.map(x=>x[1]),1e-9);return L.length?L.slice(0,8).map(([n,q,t])=>`<div class="hb ${c}"><div><span>${esc(n)}</span><b>${t||f(q)}</b></div><i style="width:${q/mx*100}%"></i></div>`).join(''):`<p class="sub">${v}</p>`};
  const usaRS=sv(s)>0,set=grupo(s,m=>m.setor||'Sem setor informado',m=>usaRS?m.val||0:1);
  const top=ativos().map(i=>{const x=s.filter(m=>m.i===i.id);return[i.nome,x.length,`${pl(x.length,'retirada','retiradas')}, ${nf.format(r3(-x.reduce((t,m)=>t+m.q,0)))} ${esc(i.un)}`]}).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  const cat=grupo(ativos().filter(i=>i.valor>0),i=>i.cat||'Sem categoria',i=>i.valor),d90=meia(90);
  const par=ativos().filter(i=>i.saldo>0&&i.ult<d90&&(i.criado||0)<d90).sort((a,b)=>b.valor-a.valor);
  $('rel').innerHTML=`<dl class="fatos" style="border-block:2px solid var(--tinta);padding-block:18px">${[['Consumo no período',rsc(sv(s))],['Compras no período',rsc(sv(e))],['Valor em estoque',rsc(ativos().reduce((t,i)=>t+i.valor,0))]].map(([a,b])=>`<div><dt>${a}</dt><dd style="font:800 clamp(30px,5vw,44px)/1.1 var(--cond)">${b}</dd></div>`).join('')}</dl>
  <div class="duas"><section><h2>Consumo por setor</h2>${bar(set,v=>usaRS?rs.format(v):pl(v,'retirada','retiradas'),'s','Nenhuma saída neste período.')}</section><section><h2>Itens mais retirados</h2>${bar(top,nf.format,'s','Nenhuma saída neste período.')}</section><section><h2>Valor em estoque por categoria</h2>${bar(cat,rs.format,'','Informe o custo dos itens para ver o valor por categoria.')}</section><section><h2>Parados há mais de 90 dias</h2>${par.length?par.slice(0,8).map(i=>`<button class="lin itl" style="grid-template-columns:48px minmax(0,1fr) auto" data-a="ver" data-id="${esc(i.id)}"><span class="mini">${img(i)}</span><div><strong>${esc(i.nome)}</strong><span class="sub">${i.ult?'Última saída '+diaTxt(i.ult).toLowerCase():'Nunca teve saída'}</span></div><b>${rs.format(i.valor)}</b></button>`).join(''):'<p class="sub">Nenhum item parado.</p>'}</section></div>`}

/* ---------- prateleiras e armários ---------- */
const TL=['Prateleira','Armário','Estante','Gaveteiro','Pallet','Sala','Outro'];
$('o-tipo').innerHTML=TL.map(t=>`<option>${t}</option>`).join('');
function prateleiras(){
  const card=(l,its)=>{const n=its.length,f=its.filter(i=>i.falta).length;return`<article class="mv"><button class="mvf ${['Armário','Gaveteiro','Sala'].includes(l.tipo)?'aco':''}" data-a="verloc" data-id="${esc(l.id)}" aria-label="Ver itens de ${esc(l.rot)}"><div class="mvi">${n?its.slice(0,4).map(i=>`<span>${img(i)}</span>`).join(''):'<p>Espaço livre</p>'}</div><div class="viga"><span class="tag">${esc(l.rot)}</span>${f?`<span class="st">${f} para repor</span>`:''}</div></button><div class="pe"><div><strong>${n?pl(n,'item','itens'):'Nenhum item'}${n?`, ${rs.format(its.reduce((t,i)=>t+i.valor,0))}`:''}</strong>${l.desc?`<span class="sub">${esc(l.desc)}</span>`:''}</div>${l.id==='-'?'':`<span class="mm w"><button class="qd" data-a="novoem" data-id="${esc(l.id)}" title="Cadastrar item aqui" aria-label="Cadastrar item em ${esc(l.rot)}">${I('<path d="M12 5v14M5 12h14"/>')}</button><button class="qd" data-a="editarloc" data-id="${esc(l.id)}" title="Editar" aria-label="Editar ${esc(l.rot)}">${I(ICO.lapis)}</button></span>`}</div></article>`};
  const A=ativos(),sem=A.filter(i=>!i.lid);
  $('lista-loc').innerHTML=D.locais.length?`<div class="moveis">${D.locais.map(l=>card(l,A.filter(i=>i.lid===l.id))).join('')}${sem.length?card({id:'-',rot:'Sem prateleira',tipo:'Sala',desc:'Edite o item para escolher o lugar dele.'},sem):''}</div>`:`<div class="vazio">${arte}<h2>Nenhuma prateleira cadastrada</h2><p>Cadastre as prateleiras e os armários do almoxarifado. Depois é só escolher o lugar de cada item.</p><button class="b azul w" data-a="novoloc">Cadastrar prateleira ou armário</button></div>`}
let fl=null;
const proxLoc=t=>String(Math.max(0,...D.locais.filter(l=>l.tipo===t&&/^\d{1,6}$/.test(l.nome)).map(l=>+l.nome))+1);
function abreLoc(id,noItem){
  const l=id&&D.loc.get(id);fl={id:l?id:'',noItem:!!noItem,ids:[],auto:!l};$('o-tipo').value=l?.tipo||'Prateleira';$('o-nome').value=l?l.nome:proxLoc('Prateleira');$('o-qtd').value='1';$('o-desc').value=l?.desc||'';telaLoc();$('d-loc').showModal();$('o-nome').select()}
function telaLoc(){$('o-tit').textContent=fl.id?'Editar '+(D.loc.get(fl.id)?.rot||''):'Cadastrar prateleira ou armário';$('o-lqtd').hidden=!!fl.id||fl.noItem;$('o-exc').hidden=!fl.id;$('o-err').textContent='';prevLoc()}
function nomesLoc(){const n=$('o-nome').value.trim(),q=fl.id||fl.noItem?1:+$('o-qtd').value;if(!(Number.isInteger(q)&&q>=1&&q<=50))return null;return q>1?(/^\d{1,6}$/.test(n)?Array.from({length:q},(_,k)=>String(+n+k)):[]):[n]}
function prevLoc(){const N=nomesLoc(),t=$('o-tipo').value;$('o-prev').textContent=!N?'Digite de 1 a 50.':!N.length?'Para cadastrar várias, comece por um número.':N.length>1?`Cria de ${rotulo({tipo:t,nome:N[0]})} até ${rotulo({tipo:t,nome:N.at(-1)})}.`:'Cria várias numeradas de uma vez.'}
$('o-nome').oninput=()=>{fl.auto=false;prevLoc()};$('o-qtd').oninput=prevLoc;$('o-tipo').onchange=()=>{if(fl.auto)$('o-nome').value=$('o-tipo').value==='Outro'?'':proxLoc($('o-tipo').value);prevLoc()};
$('fo').onsubmit=async e=>{e.preventDefault();if($('o-ok').disabled)return;const er=t=>$('o-err').textContent=t,N=nomesLoc(),tipo=$('o-tipo').value,desc=$('o-desc').value.trim();er('');
  if(!$('o-nome').value.trim()){er('Informe o número ou o nome.');$('o-nome').focus();return}
  if(!N?.length){er($('o-prev').textContent);$('o-qtd').focus();return}
  const rep=N.find((n,k)=>D.locais.some(l=>l.id!==fl.id&&l.id!==fl.ids[k]&&norm(l.rot)===norm(rotulo({tipo,nome:n}))));
  if(rep!==undefined){er(`${rotulo({tipo,nome:rep})} já está no cadastro.`);$('o-nome').focus();return}
  const f=fl;$('o-ok').disabled=true;$('o-ok').textContent='Salvando…';
  try{
    if(f.id)await S.ad.patch('locais/'+f.id,{tipo,nome:N[0],desc});
    else for(let k=0;k<N.length;k++){f.ids[k]??=uid();await S.ad.put('locais/'+f.ids[k],{tipo,nome:N[k],desc,criado:Date.now()})}
    if(f.noItem&&fi){listas();const s=$('i-lid');if(![...s.options].some(o=>o.value===f.ids[0]))s.add(new Option(rotulo({tipo,nome:N[0]}),f.ids[0]));s.value=f.ids[0];sujo=true}
    $('d-loc').close();toast(f.id?'Alterações salvas':N.length>1?`${N.length} locais cadastrados`:`${rotulo({tipo,nome:N[0]})} no cadastro`)
  }catch(x){er(msgErro(x))}
  $('o-ok').disabled=false;$('o-ok').textContent='Salvar'};
$('d-loc').addEventListener('close',()=>fl=null);$('d-loc').addEventListener('cancel',e=>{if($('o-ok').disabled)e.preventDefault()});

/* ---------- detalhe ---------- */
let detId='',detFoto={};
function detalhe(id,so){
  const i=D.porItem.get(id),d=$('d-det');if(!i){if(d.open)d.close();return}detId=id;
  const y=d.querySelector('.dc')?.scrollTop||0,f=detFoto[id]||i.thumb;
  const F=[['Código',i.cod],['Categoria',i.cat],['Localização',i.local],['Estoque mínimo',i.min?nf.format(i.min)+' '+i.un:''],['Estoque ideal',i.ideal?nf.format(i.ideal)+' '+i.un:''],['Custo médio',i.cm?rs.format(i.cm):''],['Valor em estoque',i.valor?rs.format(i.valor):''],['Fornecedor',i.forn],['Código de barras',i.barras]].filter(x=>x[1]);
  d.innerHTML=`<div class="dt"><h2>${esc(i.nome)}</h2><button class="qd" data-a="fechar" aria-label="Fechar">${I(ICO.fechar)}</button></div><div class="dc"><div class="detalhe"><div><div class="dfoto">${okImg(f)?`<img src="${esc(f)}" alt="Foto de ${esc(i.nome)}">`:caixa}</div><div class="viga"><span class="tag">${esc(i.local||'Sem local')}</span>${selo(i)}</div></div><div style="display:grid;gap:14px"><div><span class="sub">${i.arq?'Arquivado, com saldo de':'Saldo atual'}</span><p class="qtg">${nf.format(i.saldo)}<small>${esc(UN[i.un]&&i.saldo===1?UN[i.un]:i.un)}</small></p></div>${nivel(i)}${i.arq?`<button class="b azul w" data-a="restaurar">Restaurar item</button>`:`<div class="acoes w" style="margin:0"><button class="b lar" data-a="mov" data-t="s" data-id="${esc(id)}">${I(ICO.s)}Saída</button><button class="b azul" data-a="mov" data-t="e" data-id="${esc(id)}">${I(ICO.e)}Entrada</button><button class="b cla" data-a="mov" data-t="a" data-id="${esc(id)}">Contar</button></div>`}</div></div>
  <dl class="fatos">${F.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>${i.desc?`<p>${esc(i.desc)}</p>`:''}<section><h2>Movimentações</h2>${i.movs.length?`<ul>${[...i.movs].reverse().slice(0,30).map(m=>linhaMov(m,2)).join('')}</ul>${i.movs.length>30?'<button class="lk" data-a="histitem">Ver todas no histórico</button>':''}`:'<p class="sub">Nenhuma movimentação.</p>'}</section></div>
  <div class="df w"><button class="b cla" data-a="${i.movs.length?'arquivar':'excluir'}" ${i.arq?'hidden':''}>${i.movs.length?'Arquivar':'Excluir'}</button><button class="b cla" data-a="duplicar">Duplicar</button><button class="b azul" data-a="editar">Editar item</button></div>`;
  if(so)d.querySelector('.dc').scrollTop=y;else d.showModal();
  if(!so&&i.foto&&!detFoto[id])S.ad.get('fotos/'+id).then(x=>{if(okImg(x?.d)){detFoto[id]=x.d;const g=d.open&&detId===id&&d.querySelector('.dfoto');if(g)g.innerHTML=`<img src="${esc(x.d)}" alt="Foto de ${esc(i.nome)}">`}}).catch(()=>{})}

/* ---------- cadastro ---------- */
const CI=['nome','cod','cat','un','saldo','min','ideal','lid','local','custo','forn','barras','desc'];
let fi=null;
$('i-un').innerHTML=Object.entries(UN).map(([k,v])=>`<option value="${k}">${k==='un'?'unidade (un)':v===k?k:`${v} (${k})`}</option>`).join('');
const proxCod=()=>String(Math.max(0,...D.itens.map(i=>/^\d{1,9}$/.test(i.cod)?+i.cod:0))+1).padStart(4,'0');
function abreItem(id,base){
  listas();const i=id&&D.porItem.get(id),b=i?{...i,local:i.pos}:base||{};fi={id:id||uid(),novo:!id,thumb:i?.thumb||'',full:'',mexeu:false,tinha:!!i?.foto};
  for(const c of CI)$('i-'+c).value=['min','ideal','custo'].includes(c)?cru(b[c]):b[c]??'';
  $('i-saldo').value='';if(!id)$('i-cod').value=proxCod();$('i-lid').value=b.lid||'';if($('i-lid').selectedIndex<0)$('i-lid').value='';$('i-un').value=b.un||'un';if(!$('i-un').value)$('i-un').value='un';
  telaItem();$('d-item').showModal();if(!id)$('i-nome').focus()}
function telaItem(){$('i-tit').textContent=fi.novo?'Cadastrar item':'Editar item';$('i-sl').hidden=!fi.novo;$('i-cl').firstChild.data=fi.novo?'Custo unitário (R$)':'Custo inicial (R$)';$('i-err').textContent='';$('i-ok').textContent=fi.novo?'Salvar item':'Salvar alterações';mostraFoto()}
function mostraFoto(){const t=okImg(fi.thumb);$('i-solta').classList.toggle('tem',t);$('i-solta').innerHTML=t?`<img src="${esc(fi.thumb)}" alt="">`:I(ICO.cam);$('i-semfoto').hidden=!t}
async function lerFoto(f){
  if(!f||!fi||$('i-ok').disabled)return;const alvo=fi;$('i-err').textContent='';$('i-ok').disabled=true;$('i-ok').textContent='Preparando foto…';
  try{
    const u=URL.createObjectURL(f),im=new Image;try{await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u})}finally{URL.revokeObjectURL(u)}
    if(!im.naturalWidth)throw 0;
    const faz=(mx,q)=>{const k=Math.min(1,mx/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)};
    let full='',m=1000,q=.8;do{full=faz(m,q);m*=.85;q-=.05}while(full.length>190000&&q>.3);
    let th=faz(300,.72);if(th.length>30000)th=faz(240,.55);
    Object.assign(alvo,{thumb:th,full,mexeu:true});if(fi===alvo)mostraFoto()
  }catch{$('i-err').textContent='Esse arquivo não abriu como foto. Use JPG, PNG ou WebP.'}
  $('i-ok').disabled=false;if(fi)$('i-ok').textContent=fi.novo?'Salvar item':'Salvar alterações'}
$('i-arq').onchange=e=>{lerFoto(e.target.files[0]);e.target.value=''};
$('d-item').addEventListener('paste',e=>{const f=[...e.clipboardData?.files||[]].find(x=>x.type.startsWith('image/'));if(f){e.preventDefault();lerFoto(f)}});
$('d-item').addEventListener('dragover',e=>{e.preventDefault();$('i-solta').classList.add('sobre')});$('d-item').addEventListener('dragleave',()=>$('i-solta').classList.remove('sobre'));
$('d-item').addEventListener('drop',e=>{e.preventDefault();$('i-solta').classList.remove('sobre');lerFoto(e.dataTransfer.files[0])});
$('fi').onsubmit=async e=>{e.preventDefault();if($('i-ok').disabled)return;
  const v=Object.fromEntries(CI.map(c=>[c,$('i-'+c).value.trim()])),erro=(c,t)=>{$('i-err').textContent=t;$('i-'+c).focus()};
  if(!v.nome)return erro('nome','Dê um nome ao item.');if(!v.cod)return erro('cod','Informe um código para o item.');
  const dup=D.itens.find(i=>i.id!==fi.id&&norm(i.cod)===norm(v.cod));if(dup)return erro('cod',`O código ${v.cod} já é de “${dup.nome}”.`);
  const db=v.barras&&D.itens.find(i=>i.id!==fi.id&&i.barras===v.barras);if(db)return erro('barras',`Esse código de barras já é de “${db.nome}”.`);
  for(const[c,n]of[['saldo','A quantidade'],['min','O estoque mínimo'],['ideal','O estoque ideal'],['custo','O custo']]){v[c]=num(v[c]);if(!(v[c]>=0))return erro(c,n+' precisa ser um número, como 10 ou 2,5.');if(c==='saldo'&&!FRAC.has(v.un)&&v[c]%1)return erro(c,`A quantidade em ${v.un} precisa ser um número inteiro.`)}
  if(v.ideal&&v.ideal<v.min)return erro('ideal','O estoque ideal precisa ser maior que o mínimo.');
  const f=fi,{saldo,...dados}=v;$('i-ok').disabled=true;$('i-ok').textContent='Salvando…';
  try{
    const doc={...dados,thumb:f.thumb,foto:f.mexeu?!!f.full:f.tinha};
    if(f.novo)await S.ad.put('itens/'+f.id,{...doc,criado:Date.now(),arq:false});else await S.ad.patch('itens/'+f.id,doc);
    if(f.mexeu&&f.full)await S.ad.put('fotos/'+f.id,{d:f.full});
    if(f.novo&&saldo>0)await gravaMovs([limpo({id:'ini-'+f.id,t:'i',i:f.id,q:saldo,ts:Date.now(),custo:v.custo||'',por:S.uid})]);
    if(f.mexeu&&!f.full&&f.tinha)await S.ad.del('fotos/'+f.id).catch(()=>{});
    delete detFoto[f.id];if(f.mexeu&&f.full)detFoto[f.id]=f.full;
    $('d-item').close();fi=null;toast(f.novo?'Item cadastrado':'Alterações salvas')
  }catch(x){$('i-err').textContent=msgErro(x)}
  $('i-ok').disabled=false;if(fi)$('i-ok').textContent=fi.novo?'Salvar item':'Salvar alterações'};

/* ---------- movimentação ---------- */
const MT={s:{t:'Registrar saída',d:'Material que sai do almoxarifado. O saldo é descontado na hora.',ok:'Saída registrada',b:'lar'},e:{t:'Registrar entrada',d:'Compra ou devolução que chega ao almoxarifado.',ok:'Entrada registrada',b:'azul'},a:{t:'Registrar contagem',d:'Conte o que há na prateleira e digite o total. O app calcula a diferença.',ok:'Contagem registrada',b:'azul'}};
let mf=null,foco=0;
$('m-seg').innerHTML=[['s','Saída'],['e','Entrada'],['a','Contagem']].map(([t,n])=>`<button type="button" data-a="tipo" data-t="${t}">${I(ICO[t])}${n}</button>`).join('');
function abreMov(t,id){
  if(!ativos().length){toast('Cadastre um item antes de movimentar o estoque');return}
  mf={t,linhas:[]};for(const c of['resp','setor','forn','nf','obs','data'])$('m-'+c).value='';$('m-mais').open=false;$('m-busca').value='';$('m-err').textContent='';
  if(id)addLinha(id);telaMov();$('d-det').open&&$('d-det').close();$('d-mov').showModal();
  if(id)document.querySelector('#m-linhas .pass input')?.select();else $('m-busca').focus();sugere()}
function telaMov(){
  const T=MT[mf.t];$('m-tit').textContent=T.t;$('m-dica').textContent=T.d;$('m-ok').textContent=T.t;$('m-ok').className='b '+T.b;
  document.querySelectorAll('#m-seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===mf.t));
  $('m-lresp').firstChild.data=mf.t==='s'?'Quem retirou':mf.t==='e'?'Quem recebeu':'Quem contou';$('m-lsetor').hidden=mf.t!=='s';$('m-lforn').hidden=$('m-lnf').hidden=mf.t!=='e';linhas()}
function addLinha(id){const l=mf.linhas.find(x=>x.i===id);if(l){if(mf.t!=='a')l.q=cru(r3((num(l.q)||0)+1))}else mf.linhas.push({i:id,q:mf.t==='a'?'':'1',c:''})}
function efeito(l){const i=D.porItem.get(l.i),q=num(l.q);if(!i)return'';if(l.q===''||Number.isNaN(q))return`Saldo: ${nf.format(i.saldo)} ${i.un}`;
  if(mf.t==='a'){const d=r3(q-i.saldo);return d?`No sistema: ${nf.format(i.saldo)}. Diferença de ${d>0?'+':''}${nf.format(d)} ${i.un}`:`Confere com o sistema (${nf.format(i.saldo)} ${i.un})`}
  return`Saldo: ${nf.format(i.saldo)} → ${nf.format(r3(i.saldo+(mf.t==='e'?q:-q)))} ${i.un}`}
function linhas(){
  $('m-linhas').innerHTML=mf.linhas.map((l,n)=>{const i=D.porItem.get(l.i);if(!i)return'';return`<div class="ml" data-n="${n}"><span class="mini">${img(i)}</span><div><strong>${esc(i.nome)}</strong><br><span class="sub ef">${esc(efeito(l))}</span></div><div class="pass">${mf.t==='a'?'':`<button type="button" class="qd" data-a="menos" aria-label="Diminuir">−</button>`}<input class="lq" id="q-${esc(l.i)}" inputmode="decimal" autocomplete="off" value="${esc(l.q)}" aria-label="${mf.t==='a'?'Total contado':'Quantidade'} de ${esc(i.nome)}" ${mf.t==='a'?'placeholder="Total"':''}>${mf.t==='a'?'':`<button type="button" class="qd" data-a="mais" aria-label="Aumentar">+</button>`}</div><button type="button" class="qd" data-a="tiralinha" aria-label="Tirar ${esc(i.nome)} da lista">${I(ICO.fechar)}</button>${mf.t==='e'?`<label class="cst">Custo unitário (R$)<input class="lc" id="c-${esc(l.i)}" inputmode="decimal" value="${esc(l.c)}" placeholder="${i.cm?esc(cru(Math.round(i.cm*100)/100)):'Opcional'}"></label>`:''}${l.erro?`<p class="err" role="alert">${esc(l.erro)}</p>`:''}</div>`}).join('')}
$('m-linhas').addEventListener('input',e=>{const d=e.target.closest('.ml'),l=mf.linhas[+d.dataset.n];if(e.target.classList.contains('lc'))l.c=e.target.value;else{l.q=e.target.value;d.querySelector('.ef').textContent=efeito(l)}l.erro='';d.querySelector('.err')?.remove()});
function achados(){const q=norm($('m-busca').value).split(/\s+/).filter(Boolean),ja=new Set(mf.linhas.map(l=>l.i));if(!q.length&&(mf.linhas.length||document.activeElement!==$('m-busca')))return[];return ativos().filter(i=>(!ja.has(i.id)||q.length)&&q.every(p=>i.busca.includes(p))).slice(0,5)}
function sugere(){const L=achados(),q=$('m-busca').value.trim();foco=Math.min(foco,Math.max(L.length-1,0));$('m-sug').hidden=!L.length&&!q;$('m-sug').innerHTML=L.length?L.map((i,n)=>`<button type="button" class="${n===foco?'foco':''}" data-a="poe" data-id="${esc(i.id)}"><span class="mini">${img(i)}</span><span><b>${esc(i.nome)}</b><br><span class="sub">${esc([i.cod,i.local].filter(Boolean).join(' · '))}</span></span><span>${nf.format(i.saldo)} ${esc(i.un)}</span></button>`).join(''):'<p style="padding:12px" class="sub">Nenhum item encontrado.</p>'}
const exato=q=>{q=norm(q);return q&&ativos().find(i=>norm(i.barras)===q||norm(i.cod)===q)};
$('m-busca').oninput=()=>{foco=0;sugere()};$('m-busca').onfocus=sugere;$('m-busca').onblur=()=>setTimeout(()=>{if(mf&&!$('m-busca').value&&document.activeElement!==$('m-busca'))$('m-sug').hidden=true},200);
$('m-busca').onkeydown=e=>{const n=achados();if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();foco=(foco+(e.key==='ArrowDown'?1:-1)+n.length)%(n.length||1);sugere()}
  if(e.key==='Enter'){e.preventDefault();const i=exato(e.target.value)||n[foco];if(i)poe(i.id,true)}};
function poe(id,fica){addLinha(id);$('m-busca').value='';foco=0;linhas();$('m-sug').hidden=true;if(fica&&mf.t!=='a'){$('m-busca').focus();$('m-sug').hidden=true}else $('q-'+id)?.select()}
$('m-linhas').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('m-busca').focus()}});
$('fm').onsubmit=async e=>{e.preventDefault();if($('m-ok').disabled)return;
  const er=t=>$('m-err').textContent=t,f=Object.fromEntries(['resp','setor','forn','nf','obs','data'].map(c=>[c,$('m-'+c).value.trim()]));er('');
  if(!mf.linhas.length){er('Adicione pelo menos um item.');$('m-busca').focus();return}
  let ruim=false;for(const l of mf.linhas){const i=D.porItem.get(l.i),q=num(l.q),c=num(l.c);l.erro='';
    if(!i)l.erro='Esse item não existe mais.';else if(l.q.trim()===''||Number.isNaN(q)||q<0||(mf.t!=='a'&&q===0))l.erro=mf.t==='a'?'Digite o total contado.':'Digite uma quantidade maior que zero.';
    else if(!FRAC.has(i.un)&&q%1)l.erro=`A quantidade em ${i.un} precisa ser um número inteiro.`;
    else if(mf.t==='s'&&q>i.saldo)l.erro=i.saldo>0?`Só há ${nf.format(i.saldo)} ${i.un} em estoque.`:'Não há saldo desse item.';
    else if(mf.t==='e'&&!(c>=0))l.erro='O custo precisa ser um número, como 12,90.';
    if(l.erro)ruim=true}
  if(ruim){linhas();document.querySelector('#m-linhas .err')?.closest('.ml').querySelector('input').focus();return}
  if(mf.t==='s'&&!f.resp){er('Informe quem retirou o material.');$('m-resp').focus();return}
  let ts=Date.now();if(f.data){ts=new Date(f.data).getTime();if(!(ts<=Date.now()+6e4)){er('A data não pode estar no futuro.');$('m-mais').open=true;$('m-data').focus();return}}
  const t=mf.t,g=uid(),ms=mf.linhas.map(l=>{const i=D.porItem.get(l.i),q=num(l.q);return limpo({id:uid(),g,t,i:l.i,q:t==='e'?q:t==='s'?-q:r3(q-i.saldo),ts,dt:f.data?1:'',cont:t==='a'?q:'',custo:t==='e'?num(l.c)||'':'',resp:f.resp,setor:t==='s'?f.setor:'',forn:t==='e'?f.forn:'',nf:t==='e'?f.nf:'',obs:[t==='a'?`Contado: ${nf.format(q)} ${i.un}`:'',f.obs].filter(Boolean).join('. '),por:S.uid})});
  $('m-ok').disabled=true;$('m-ok').textContent='Salvando…';
  try{await gravaMovs(ms);$('d-mov').close();mf=null;toast(MT[t].ok,()=>estorna(ms.map(m=>m.id)))}catch(x){er(msgErro(x))}
  $('m-ok').disabled=false;if(mf)$('m-ok').textContent=MT[mf.t].t};
async function estorna(ids){
  const ms=ids.map(id=>D.movs.find(m=>m.id===id)).filter(m=>m&&!m.fora);if(!ms.length)return;
  const falta=ms.find(m=>{const i=D.porItem.get(m.i);return i&&m.q>0&&i.saldo-m.q<0});
  if(falta){toast(`Não dá para estornar: parte de “${D.porItem.get(falta.i).nome}” já saiu`);return}
  const g=uid();try{await gravaMovs(ms.map(m=>limpo({id:uid(),g,t:'x',i:m.i,q:r3(-m.q),ts:Date.now(),est:m.id,obs:`${TIPO[m.t]} de ${new Date(m.ts).toLocaleDateString('pt-BR')}`,por:S.uid})));toast('Registro estornado')}catch(x){toast(msgErro(x))}}

/* ---------- importação ---------- */
const COL={nome:['nome','item','produto','descricao do item','material'],cod:['codigo','cod','sku','referencia'],cat:['categoria','grupo','tipo'],un:['unidade','un','und','medida'],saldo:['quantidade','qtd','qtde','saldo','estoque','estoque atual','quantidade atual'],min:['minimo','estoque minimo','min'],ideal:['ideal','estoque ideal','maximo','estoque maximo'],local:['localizacao','local','endereco','prateleira'],custo:['custo','custo unitario','custo medio','preco','valor','valor unitario'],forn:['fornecedor'],barras:['codigo de barras','barras','ean','gtin'],desc:['observacoes','observacao','obs','descricao']};
let imp=null;
function csv(t){t=t.replace(/^﻿/,'');const l1=t.split('\n')[0],sp=['\t',';',','].sort((a,b)=>l1.split(b).length-l1.split(a).length)[0],R=[];let r=[],c='',a=false;
  for(let k=0;k<t.length;k++){const x=t[k];if(a){if(x==='"'){if(t[k+1]==='"'){c+='"';k++}else a=false}else c+=x}else if(x==='"'&&!c)a=true;else if(x===sp){r.push(c);c=''}else if(x==='\n'){r.push(c);R.push(r);r=[];c=''}else if(x!=='\r')c+=x}r.push(c);R.push(r);return R.filter(x=>x.some(y=>y.trim()))}
function lerImp(){
  imp=null;$('p-err').textContent='';$('p-prev').innerHTML='';$('p-ok').disabled=true;$('p-ok').textContent='Importar itens';const t=$('p-txt').value;if(!t.trim())return;
  const R=csv(t),H=R[0].map(h=>{const n=norm(h).replace(/\s*\(.*?\)\s*/g,'').replace(/[:*]/g,'');return Object.keys(COL).find(k=>COL[k].includes(n))});
  if(!H.includes('nome')){$('p-err').textContent='A primeira linha precisa ter os títulos das colunas, incluindo “nome”.';return}
  const cods=new Set(D.itens.map(i=>norm(i.cod))),bars=new Set(D.itens.map(i=>i.barras)),novos=[],pul=[];let seq=+proxCod();
  R.slice(1).forEach((r,n)=>{const o={};H.forEach((h,k)=>{if(h&&!o[h])o[h]=(r[k]||'').trim()});const L=`Linha ${n+2}`;
    for(const[c,m]of Object.entries({nome:120,cod:40,cat:50,local:40,forn:80,barras:60,desc:400}))o[c]=(o[c]||'').slice(0,m).trim();if(!o.nome)return pul.push(L+': sem nome');if(o.barras&&bars.has(o.barras))return pul.push(`${L}: código de barras repetido`);if(o.cod&&cods.has(norm(o.cod)))return pul.push(`${L}: código ${o.cod} já existe`);
    for(const c of['saldo','min','ideal','custo']){o[c]=num(o[c]);if(!(o[c]>=0))return pul.push(`${L}: número inválido em ${COL[c][0]}`)}
    const lc=D.locais.find(l=>norm(l.rot)===norm(o.local));if(lc){o.lid=lc.id;o.local=''}
    const u=norm(o.un);o.un=Object.keys(UN).find(k=>norm(k)===u||norm(UN[k])===u||norm(UN[k])+'s'===u)||'un';
    if(!o.cod){while(cods.has(String(seq).padStart(4,'0')))seq++;o.cod=String(seq).padStart(4,'0')}cods.add(norm(o.cod));if(o.barras)bars.add(o.barras);novos.push(o)});
  if(novos.length>1000){$('p-err').textContent='Importe no máximo 1.000 itens por vez.';return}
  imp=novos;$('p-ok').disabled=!novos.length;$('p-ok').textContent=novos.length?`Importar ${pl(novos.length,'item','itens')}`:'Importar itens';
  $('p-prev').innerHTML=`<b>${pl(novos.length,'item pronto','itens prontos')} para importar</b><ul class="sub">${novos.slice(0,4).map(o=>`<li>${esc(o.cod)} · ${esc(o.nome)} · ${nf.format(o.saldo)} ${esc(o.un)}</li>`).join('')}</ul>${pul.length?`<p class="err" style="margin-top:8px">${pl(pul.length,'linha ignorada','linhas ignoradas')}</p><ul class="sub">${pul.slice(0,5).map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}`}
$('p-txt').oninput=lerImp;$('p-arq').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const b=await f.arrayBuffer();let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{t=new TextDecoder('windows-1252').decode(b)}$('p-txt').value=t;lerImp()};
$('fp').onsubmit=async e=>{e.preventDefault();if(!imp?.length||$('p-ok').disabled)return;const L=imp;$('p-ok').disabled=true;let n=0;
  try{for(const o of L)o._id??=uid();
    for(;n<L.length;n+=50){$('p-ok').textContent=`Importando ${n} de ${L.length}…`;await S.ad.varios(L.slice(n,n+50).map(({saldo,_id,...d})=>[_id,{...limpo(d),thumb:'',foto:false,arq:false,criado:Date.now()}]))}
    const ms=L.filter(o=>o.saldo>0).map(o=>limpo({id:'ini-'+o._id,t:'i',i:o._id,q:o.saldo,ts:Date.now(),custo:o.custo||'',por:S.uid}));if(ms.length)await gravaMovs(ms);
    $('p-txt').value='';imp=null;$('d-imp').close();toast(pl(L.length,'item importado','itens importados'));location.hash='itens'
  }catch(x){$('p-err').textContent=msgErro(x);$('p-ok').disabled=false;$('p-ok').textContent='Continuar importação'}};

/* ---------- exportação ---------- */
const cel=v=>{if(typeof v==='number')return String(v).replace('.',',');v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return/[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
async function salva(nome,L){
  if(!L.length){toast('Não há dados para exportar');return}
  const t='﻿'+[Object.keys(L[0]),...L.map(o=>Object.values(o))].map(r=>r.map(cel).join(';')).join('\r\n'),h=new Date(),arq=`${nome}-${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}.csv`;
  {const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=arq;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Planilha salva')}}
const c2=n=>Math.round(n*100)/100;
const linItens=L=>L.map(i=>({'Código':i.cod||'','Nome':i.nome,'Categoria':i.cat||'','Localização':i.local||'','Quantidade':i.saldo,'Unidade':i.un,'Mínimo':i.min,'Ideal':i.ideal,'Custo':c2(i.cm),'Valor em estoque':c2(i.valor),'Fornecedor':i.forn||'','Código de barras':i.barras||'','Observações':i.desc||''}));
const linMovs=L=>L.map(m=>{const i=D.porItem.get(m.i);return{'Data':new Date(m.ts).toLocaleDateString('pt-BR'),'Hora':hora(m.ts),'Tipo':(TIPO[m.t]||'')+(D.est.has(m.id)?' (estornada)':''),'Código':i?.cod||'','Item':i?.nome||'Item excluído','Quantidade':m.q,'Unidade':i?.un||'','Responsável':m.resp||'','Setor':m.setor||'','Fornecedor':m.forn||'','Nota fiscal':m.nf||'','Custo unitário':m.custo||'','Observação':m.obs||''}});

/* ---------- apoio ---------- */
let tt=0;
function toast(t,desf){const el=$('toast');$('t-txt').textContent=t;$('t-des').hidden=!desf;$('t-des').onclick=()=>{el.hidePopover();desf()};if(el.matches(':popover-open'))el.hidePopover();el.showPopover();clearTimeout(tt);tt=setTimeout(()=>el.matches(':popover-open')&&el.hidePopover(),desf?8000:4500)}
function confirma(tit,txt,sim){return new Promise(r=>{const d=$('d-conf');$('c-tit').textContent=tit;$('c-txt').textContent=txt;$('c-sim').textContent=sim;let v=false;$('c-sim').onclick=()=>{v=true;d.close()};$('c-nao').onclick=()=>d.close();d.onclose=()=>r(v);d.showModal()})}
let sujo=false;for(const id of['d-item','d-mov','d-imp']){$(id).addEventListener('input',()=>sujo=true);$(id).addEventListener('close',()=>{sujo=false;if(id==='d-mov')mf=null;if(id==='d-item')fi=null});$(id).addEventListener('cancel',e=>{if(e.target!==$(id))return;e.preventDefault();fecha($(id))})}
async function fecha(d){if($('i-ok').disabled||$('m-ok').disabled||$('o-ok').disabled)return;if((sujo||(d.id==='d-item'&&fi?.mexeu)||(d.id==='d-mov'&&mf?.linhas.length>1))&&['d-item','d-mov','d-imp'].includes(d.id)&&!await confirma('Descartar o que você preencheu?','Os dados desta janela ainda não foram salvos.','Descartar'))return;d.close()}
$('d-det').onclick=e=>{if(e.target===$('d-det'))$('d-det').close()};
$('fe').onsubmit=async e=>{e.preventDefault();try{await S.ad.put('config/geral',{...S.cfg,empresa:$('e-nome').value.trim()});$('d-emp').close();toast('Nome salvo')}catch(x){$('e-err').textContent=msgErro(x)}};

const passo=(b,k)=>{const d=b.closest('.ml'),l=mf.linhas[+d.dataset.n];l.q=cru(Math.max(0,r3((num(l.q)||0)+k)))||'0';l.erro='';d.querySelector('.lq').value=l.q;d.querySelector('.ef').textContent=efeito(l);d.querySelector('.err')?.remove();sujo=true};
const A={
  fechar:b=>fecha(b.closest('dialog')),novo:()=>{const l=vista==='itens'&&$('f-loc').value;abreItem('',l&&l!=='-'?{lid:l}:undefined)},novoem:b=>abreItem('',{lid:b.dataset.id}),novoloc:()=>abreLoc(),novolocitem:()=>abreLoc('',true),editarloc:b=>abreLoc(b.dataset.id),
  verloc:b=>{$('busca').value='';$('f-cat').value='';$('f-st').value='';$('f-loc').value=b.dataset.id;limI=60;location.hash='itens'},
  excluirloc:async()=>{const id=fl.id,l=D.loc.get(id),n=D.itens.filter(i=>i.lid===id).length;if(!l)return;if(await confirma(`Excluir ${l.rot}?`,n?`${pl(n,'item fica','itens ficam')} sem prateleira. Nenhum item ou saldo é apagado.`:'Não há itens nesse lugar.','Excluir'))try{await S.ad.del('locais/'+id);$('d-loc').close();toast('Local excluído')}catch(x){$('o-err').textContent=msgErro(x)}},
  ver:b=>{if($('d-det').open)return;detalhe(b.dataset.id)},mov:b=>abreMov(b.dataset.t,b.dataset.id),
  editar:()=>{$('d-det').close();abreItem(detId)},duplicar:()=>{const{nome,cat,un,min,ideal,lid,pos:local,custo,forn,desc}=D.porItem.get(detId);$('d-det').close();abreItem('',{nome:nome+' (cópia)',cat,un,min,ideal,lid,local,custo,forn,desc})},
  arquivar:async()=>{const i=D.porItem.get(detId);if(await confirma(`Arquivar “${i.nome}”?`,`${i.saldo?`Ainda há ${nf.format(i.saldo)} ${i.un} em estoque. `:''}O item sai das listas e do valor em estoque, mas o histórico continua guardado e você pode restaurar depois.`,'Arquivar'))try{await S.ad.patch('itens/'+i.id,{arq:true});$('d-det').close();toast('Item arquivado')}catch(x){toast(msgErro(x))}},
  restaurar:async()=>{try{await S.ad.patch('itens/'+detId,{arq:false});toast('Item restaurado')}catch(x){toast(msgErro(x))}},
  excluir:async()=>{const i=D.porItem.get(detId);if(await confirma(`Excluir “${i.nome}”?`,'O item não tem movimentações. A exclusão não pode ser desfeita.','Excluir'))try{await S.ad.del('itens/'+i.id);if(i.foto)await S.ad.del('fotos/'+i.id).catch(()=>{});$('d-det').close();toast('Item excluído')}catch(x){toast(msgErro(x))}},
  foto:()=>$('i-arq').click(),semfoto:()=>{Object.assign(fi,{thumb:'',full:'',mexeu:true});mostraFoto()},
  tipo:b=>{mf.t=b.dataset.t;mf.linhas.forEach(l=>{l.erro='';if(mf.t==='a')l.q='';else if(!l.q)l.q='1'});$('m-err').textContent='';telaMov()},poe:b=>poe(b.dataset.id),mais:b=>passo(b,1),menos:b=>passo(b,-1),tiralinha:b=>{mf.linhas.splice(+b.closest('.ml').dataset.n,1);linhas()},
  estornar:async b=>{const m=D.movs.find(x=>x.id===b.dataset.id),i=D.porItem.get(m?.i);if(m&&await confirma(`Estornar ${TIPO[m.t].toLowerCase()}?`,`${i?.nome||'Item excluído'}: ${m.q>0?'+':''}${nf.format(m.q)} ${i?.un||''}. O saldo volta ao que era e o registro continua no histórico, marcado como estornado.`,'Estornar'))estorna([m.id])},
  modo:b=>{modo=b.dataset.m;pref.set('modo',modo);itens()},maisi:()=>{limI+=60;itens()},maish:()=>{limH+=60;historico()},limpar:()=>{$('busca').value='';$('f-cat').value='';$('f-loc').value='';$('f-st').value='';itens()},
  verrepor:()=>{$('busca').value='';$('f-cat').value='';$('f-loc').value='';$('f-st').value='repor';location.hash='itens'},histitem:()=>{$('h-q').value=D.porItem.get(detId).nome;$('h-t').value='';$('h-p').value='0';$('d-det').close();location.hash='historico';desenha()},
  importar:()=>{$('d-imp').showModal();lerImp()},csvarq:()=>$('p-arq').click(),csvmov:()=>salva('movimentacoes',linMovs(histFiltro())),csvest:()=>salva('estoque',linItens(ativos())),
  empresa:()=>{if(document.body.classList.contains('ro'))return;$('e-nome').value=S.cfg.empresa||'';$('e-err').textContent='';$('d-emp').showModal()},
  compra:async()=>{const t='Lista de compra\n'+ativos().filter(i=>i.falta).map(i=>`- ${i.nome}${i.cod?` (cód. ${i.cod})`:''}: comprar ${nf.format(r3(Math.max(i.ideal||i.min*2,1)-Math.max(i.saldo,0)))} ${i.un}. Saldo ${nf.format(i.saldo)}, mínimo ${nf.format(i.min)}${i.forn?`. Fornecedor: ${i.forn}`:''}`).join('\n');try{await navigator.clipboard.writeText(t);toast('Lista de compra copiada. É só colar no WhatsApp ou e-mail.')}catch{toast('O navegador não deixou copiar a lista')}},
  exemplo:()=>{liga(memoria(exemplo()),'exemplo');location.hash='painel';scrollTo(0,0)},sairex:()=>{detFoto={};history.replaceState(null,'',location.pathname);abre()},
  conta:()=>{if(S.modo!=='nuvem'){A.sairex();return}$('u-tit').textContent=eu.nome;$('u-sub').textContent=`Usuário ${eu.usuario}. ${PAPEL[eu.papel]}.`;$('u-eq').hidden=eu.papel!=='admin';$('s-user').value=eu.usuario;$('s-nova').value='';$('n-nome').value=eu.nome;$('n-err').textContent='';$('s-err').textContent='';$('d-conta').showModal()},
  sair:async()=>{$('d-conta').close();await sb.auth.signOut({scope:'local'}).catch(()=>{});sujo=false;history.replaceState(null,'',location.pathname);location.reload()},
  equipe:()=>{$('d-conta').close();$('q-link').hidden=true;$('q-nome').value='';$('q-err').textContent='';$('q-lista').innerHTML='<p class="sub">Carregando…</p>';$('d-eq').showModal();listaEquipe()},
  copialink:async()=>{try{await navigator.clipboard.writeText($('q-url').value);toast('Link copiado')}catch{$('q-url').select();toast('Link selecionado. Copie com Ctrl+C.')}},
  ativo:async b=>{const u=equipe.find(x=>x.id===b.dataset.id);if(u.ativo&&!await confirma(`Bloquear ${u.nome}?`,'A pessoa deixa de ver e registrar o estoque. O que ela já registrou continua no histórico, e você pode liberar de novo depois.','Bloquear'))return;mudaPessoa(u.id,u.papel,!u.ativo)},
  senha:async b=>{const u=equipe.find(x=>x.id===b.dataset.id);try{mostraLink(ok(await sb.rpc('almox_nova_senha',{p_id:u.id})),`Envie este link para ${u.nome} criar uma senha nova. Vale por 2 dias e só funciona uma vez.`)}catch(x){$('q-err').textContent=msgErro(x)}},
  cancelaconv:async b=>{try{ok(await sb.from('almox_convites').delete().eq('id',b.dataset.id));$('q-link').hidden=true;listaEquipe()}catch(x){$('q-err').textContent=msgErro(x)}},
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b)});
for(const ev of['pointerover','focusin'])document.addEventListener(ev,e=>dicaGraf(e.target.closest?.('#graf button')));
$('busca').oninput=()=>{limI=60;if(vista!=='itens')location.hash='itens';else if(pronto())itens()};
$('busca').onkeydown=e=>{if(e.key==='Enter'){const i=exato(e.target.value);if(i){e.target.value='';detalhe(i.id);if(vista==='itens')itens()}}};
for(const id of['f-loc','f-cat','f-st','f-ord'])$(id).onchange=()=>{limI=60;if(pronto())itens()};
$('h-q').oninput=$('h-t').onchange=$('h-p').onchange=()=>{limH=60;if(pronto())historico()};$('r-p').onchange=()=>{if(pronto())relatorios()};
addEventListener('hashchange',rota);

/* ---------- exemplo ---------- */
function exemplo(){
  const s=c=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="640" height="480"><rect width="320" height="240" fill="#dfe3e6"/><ellipse cx="160" cy="226" rx="112" ry="9" fill="#b9c0c6"/>${c}</svg>`);
  const P={
    capacete:'<path d="M62 190c0-70 40-118 98-118s98 48 98 118z" fill="#f5c518"/><path d="M190 78c40 18 68 58 68 112h-50c0-50-4-84-18-112z" fill="#d9a90a"/><path d="M146 62h28v128h-28z" fill="#ffe06b"/><path d="M40 188h240c8 0 8 22-8 24H48c-16-2-16-24-8-24z" fill="#e3b40e"/>',
    oculos:'<path d="M48 110h224v20H48z" fill="#2b3a4f"/><path d="M56 112h92c8 60-12 84-48 84s-52-30-44-84zM172 112h92c8 54-8 84-44 84s-56-24-48-84z" fill="#8fd0ee" stroke="#2b3a4f" stroke-width="9"/><path d="M76 130l30 0-28 34zM192 130h30l-28 34z" fill="#d7f1fb"/>',
    lampada:'<path d="M160 34c46 0 74 32 74 70 0 34-28 48-34 78h-80c-6-30-34-44-34-78 0-38 28-70 74-70z" fill="#fff6cf"/><path d="M160 34c46 0 74 32 74 70 0 34-28 48-34 78h-26c20-50 24-110-14-148z" fill="#f3de8c"/><path d="M120 182h80v14h-80zM124 199h72v11h-72zM134 213h52l-12 14h-28z" fill="#8a949e"/>',
    fita:'<circle cx="160" cy="132" r="94" fill="#2c2f36"/><circle cx="160" cy="132" r="80" fill="#3a3e47"/><circle cx="160" cy="132" r="54" fill="#d9b27c"/><circle cx="160" cy="132" r="43" fill="#dfe3e6"/><path d="M98 92a74 74 0 0 1 48-32" stroke="#6a707c" stroke-width="7" fill="none" stroke-linecap="round"/>',
    papel:'<path d="M66 86l130-30 60 30v118l-60 22-130-22z" fill="#fff"/><path d="M196 108l60-22v118l-60 22z" fill="#c9d2da"/><path d="M66 86l130 22v118L66 204z" fill="#2c63c2"/><path d="M66 86l130-30 60 30-60 22z" fill="#fff"/><path d="M86 120l90 15v44l-90-15z" fill="#fff"/>',
    parafuso:'<g fill="#8d98a4"><path d="M84 60h62v26H84zM102 86h26v118l-13 20-13-20z"/><path d="M176 84h62v26h-62zM194 110h26v94l-13 20-13-20z"/></g><g fill="#6c7783"><path d="M126 60h20v26h-20zM218 84h20v26h-20z"/></g><path d="M100 104l30 8M100 122l30 8M100 140l30 8M100 158l30 8M100 176l30 8M192 128l30 8M192 146l30 8M192 164l30 8M192 182l30 8" stroke="#56606b" stroke-width="5"/>',
    cabo:'<g fill="none" stroke-linecap="round"><ellipse cx="160" cy="136" rx="92" ry="80" stroke="#b81c2b" stroke-width="17"/><ellipse cx="160" cy="136" rx="72" ry="61" stroke="#d63343" stroke-width="15"/><ellipse cx="160" cy="136" rx="54" ry="44" stroke="#b81c2b" stroke-width="13"/><path d="M234 190c20 18 34 16 46 14" stroke="#b81c2b" stroke-width="12"/></g><path d="M148 44h24v62h-24z" fill="#f4f4f0"/>',
    detergente:'<path d="M140 26h36v22h-36z" fill="#d63343"/><path d="M136 48h46c4 24 34 30 34 64v102c0 8-6 12-14 12h-84c-8 0-14-4-14-12V112c0-34 28-40 32-64z" fill="#45b36b"/><path d="M182 48c4 24 34 30 34 64v102c0 8-6 12-14 12h-18c8-60 8-130-2-178z" fill="#2f9154"/><path d="M114 126h84v62h-84z" fill="#fff"/><path d="M126 146h50M126 162h34" stroke="#2f9154" stroke-width="7"/>',
    trincha:'<path d="M146 24h28l8 84h-44z" fill="#c98a4b"/><path d="M164 24h10l8 84h-14z" fill="#a96f35"/><path d="M106 106h108v36H106z" fill="#9aa5b0"/><path d="M106 130h108v12H106z" fill="#78838f"/><path d="M110 142h100l-8 80-14-6-14 8-14-8-14 8-14-8-14 6z" fill="#4a3526"/><path d="M106 190l96 6-4 26-12-6-14 8-14-8-14 8-14-8-12 6z" fill="#2c63c2"/>'};
  const L=[['Capacete de segurança amarelo','EPI','un','A-01-1',10,30,38.9,'capacete',6,9],['Óculos de proteção incolor','EPI','un','A-01-2',20,60,7.5,'oculos',47,22],['Lâmpada LED 9 W bivolt','Elétrica','un','B-02-1',15,50,8.9,'lampada',31,14],['Fita isolante preta 20 m','Elétrica','rolo','B-02-3',12,40,6.4,'fita',9,24],['Papel sulfite A4','Escritório','resma','C-01-1',10,40,27.9,'papel',24,18],['Parafuso sextavado M10','Fixação','un','D-04-2',200,800,.85,'parafuso',560,120],['Cabo flexível 2,5 mm² vermelho','Elétrica','m','B-03-1',100,300,2.35,'cabo',182.5,95.5],['Detergente neutro 5 L','Limpeza','un','C-03-2',6,18,21.5,'detergente',0,11],['Trincha 3 polegadas','Pintura','un','D-01-3',5,15,14.2,'trincha',13,4]];
  const R=['Marcos Lima','Juliana Prado','Renato Alves','Sílvia Nunes'],Z=['Manutenção','Produção','Administrativo','Limpeza'],F=['Casa do EPI','Elétrica Central','Papelaria Norte','Distribuidora Silva'];
  let sd=7;const al=()=>(sd=sd*16807%2147483647)/2147483647,o={'config/geral':{empresa:'Metalúrgica Exemplo'},'locais/p1':{tipo:'Prateleira',nome:'1',desc:'Corredor da entrada'},'locais/p2':{tipo:'Prateleira',nome:'2',desc:'Corredor da entrada'},'locais/a1':{tipo:'Armário',nome:'1',desc:'Sala do almoxarife'},'locais/g1':{tipo:'Gaveteiro',nome:'1',desc:'Ao lado da bancada'},'locais/p3':{tipo:'Prateleira',nome:'3',desc:''}},m=[],h=864e5,ag=Date.now();
  L.forEach(([nome,cat,un,local,min,ideal,custo,f,fim,sai],k)=>{const id='ex'+k,th=s(P[f]),lid={A:'p1',B:'p2',C:'a1',D:'g1'}[local[0]];local=(lid==='g1'?'gaveta ':'andar ')+local.slice(-1);o['itens/'+id]={nome,cod:String(k+1).padStart(4,'0'),cat,un,lid,local,min,ideal,custo,forn:F[k%4],barras:'78900000000'+(10+k),desc:'',thumb:th,foto:false,arq:false,criado:ag-120*h};
    let resta=sai;const n=Math.min(6,Math.max(2,Math.round(sai/4))),ent=Math.floor(sai*.5);
    m.push({id:id+'i',t:'i',i:id,q:r3(fim+sai-ent),ts:ag-40*h-k*36e5,custo});
    if(ent)m.push({id:id+'e',t:'e',i:id,q:ent,ts:ag-(k%6+6)*h-k*9e5,custo:c2(custo*1.04),forn:F[k%4],nf:String(4210+k*37),resp:'Sílvia Nunes'});
    for(let j=0;j<n&&resta>0;j++){const q=j===n-1?resta:Math.min(resta,Math.max(1,Math.round(sai/n)));resta=r3(resta-q);const r=Math.floor(al()*4);m.push({id:id+'s'+j,t:'s',i:id,q:-q,ts:new Date(ag-(1+Math.floor(al()*13))*h).setHours(8+Math.floor(al()*9),Math.floor(al()*60),0,0),resp:R[r],setor:f==='detergente'?'Limpeza':f==='papel'?'Administrativo':Z[r%2]})}});
  o['movs/ex']={m};return o}

/* ---------- equipe ---------- */
const PAPEL={admin:'Administrador',almoxarife:'Registra e cadastra',leitor:'Só consulta'};
let eu=null,equipe=[];
function mostraLink(c,t){$('q-txt').textContent=t;$('q-url').value=location.origin+location.pathname+'#convite='+c;$('q-link').hidden=false;$('q-url').scrollIntoView({block:'nearest'})}
async function listaEquipe(){
  try{const[u,c]=await Promise.all([sb.from('almox_usuarios').select('*').order('nome').then(ok),sb.from('almox_convites').select('id,nome,papel,expira_em').eq('tipo','novo').is('usado_em',null).gt('expira_em',new Date().toISOString()).order('criado_em').then(ok)]);equipe=u;
    $('q-lista').innerHTML=`<h2>Quem tem acesso</h2>${u.map(x=>`<div class="pess"><div><strong>${esc(x.nome)}</strong> <span class="sub">${esc(x.usuario)}${x.ativo?'':' · bloqueado'}</span></div><select data-id="${esc(x.id)}" aria-label="Permissão de ${esc(x.nome)}">${Object.entries(PAPEL).map(([k,v])=>`<option value="${k}" ${k===x.papel?'selected':''}>${v}</option>`).join('')}</select><span><button class="lk" data-a="senha" data-id="${esc(x.id)}">Nova senha</button> ${x.id===eu.id?'':`<button class="lk" data-a="ativo" data-id="${esc(x.id)}">${x.ativo?'Bloquear':'Liberar'}</button>`}</span></div>`).join('')}${c.length?`<h2 style="margin-top:22px">Convites não usados</h2>${c.map(x=>`<div class="pess"><div><strong>${esc(x.nome)}</strong> <span class="sub">${PAPEL[x.papel]}, vale até ${new Date(x.expira_em).toLocaleDateString('pt-BR')}</span></div><span></span><button class="lk" data-a="cancelaconv" data-id="${esc(x.id)}">Cancelar convite</button></div>`).join('')}`:''}`
  }catch{$('q-lista').innerHTML='<p class="err">A equipe não carregou. Feche e abra de novo.</p>'}}
async function mudaPessoa(id,papel,ativo){$('q-err').textContent='';try{ok(await sb.rpc('almox_mudar_usuario',{p_id:id,p_papel:papel,p_ativo:ativo}));toast('Acesso atualizado')}catch(x){$('q-err').textContent=msgErro(x)}listaEquipe()}
$('q-lista').addEventListener('change',e=>{const u=equipe.find(x=>x.id===e.target.dataset.id);if(u)mudaPessoa(u.id,e.target.value,u.ativo)});
$('fq').onsubmit=async e=>{e.preventDefault();const n=$('q-nome').value.trim();$('q-err').textContent='';if(!n){$('q-err').textContent='Digite o nome da pessoa.';$('q-nome').focus();return}
  const b=$('fq').querySelector('.b');if(b.disabled)return;b.disabled=true;try{mostraLink(ok(await sb.rpc('almox_convidar',{p_nome:n,p_papel:$('q-papel').value})),`Envie este link para ${n}. A pessoa escolhe o usuário e a senha dela. Vale por 7 dias e só funciona uma vez.`);$('q-nome').value='';listaEquipe()}catch(x){$('q-err').textContent=msgErro(x)}b.disabled=false};
$('fn').onsubmit=async e=>{e.preventDefault();const n=$('n-nome').value.trim();if(!n){$('n-err').textContent='Digite seu nome.';return}
  try{ok(await sb.rpc('almox_meu_nome',{p_nome:n}));eu.nome=n;S.nomes[eu.id]=n;mostraApp();agenda();$('d-conta').close();toast('Nome salvo')}catch(x){$('n-err').textContent=msgErro(x)}};
$('fs').onsubmit=async e=>{e.preventDefault();const s=$('s-nova').value;if(s.length<8){$('s-err').textContent='A senha precisa ter pelo menos 8 caracteres.';return}
  const{error}=await sb.auth.updateUser({password:s});if(error){$('s-err').textContent=error.code==='same_password'?'Essa já é a sua senha atual.':error.code==='weak_password'?'Escolha uma senha mais forte.':'A senha não foi trocada. Saia, entre de novo e tente outra vez.';return}$('d-conta').close();toast('Senha trocada')};

/* ---------- entrada ---------- */
const convite=()=>location.hash.match(/^#convite=([0-9a-f]{32})$/)?.[1];
const campoSenha=(id,r,ac,d='')=>`<label>${r}<input type="password" id="${id}" autocomplete="${ac}" maxlength="72">${d?`<small>${d}</small>`:''}</label>`;
function telaEntrada(html){for(const d of document.querySelectorAll('dialog[open]'))d.close();$('app').hidden=true;$('entrada').hidden=false;$('e-arte').innerHTML=arte;$('e-lado').innerHTML=html;$('e-lado').querySelector('input:not([hidden],[readonly])')?.focus()}
function telaLogin(msg='',usuario=''){
  telaEntrada(`<h1>Almoxarifado</h1><form id="fl" novalidate><label>Usuário<input id="l-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" value="${esc(usuario)}"></label>${campoSenha('l-senha','Senha','current-password')}<p class="err" id="l-err" role="alert">${esc(msg)}</p><button class="b azul">Entrar</button><p class="sub">Não tem acesso ou esqueceu a senha? Peça um link ao administrador.</p></form><button class="lk" data-a="exemplo">Conhecer com dados de exemplo</button>`);
  if(usuario)$('l-senha').focus();
  $('fl').onsubmit=async e=>{e.preventDefault();const u=$('l-user').value.trim().toLowerCase(),s=$('l-senha').value,b=$('fl').querySelector('.b');if(b.disabled)return;if(!u||!s){$('l-err').textContent='Digite o usuário e a senha.';return}
    b.disabled=true;b.textContent='Entrando…';$('l-err').textContent='';const{error}=await sb.auth.signInWithPassword({email:u+DOMINIO,password:s}).catch(x=>({error:x}));
    if(error){b.disabled=false;b.textContent='Entrar';$('l-err').textContent=error.code==='invalid_credentials'||error.code==='validation_failed'?'Usuário ou senha incorretos.':error.status===429?'Muitas tentativas. Espere um minuto e tente de novo.':'Não foi possível entrar. Confira a internet e tente de novo.';return}
    abre()}}
async function chamaConvite(o){const{data,error}=await sb.functions.invoke('almox-convite',{body:o}).catch(error=>({error}));if(!error)return data;let t='';try{t=(await error.context.json()).erro}catch{}return{erro:t||'Sem conexão. Tente de novo.',rede:!t}}
async function telaConvite(c){
  telaEntrada('<h1>Abrindo o convite…</h1>');const v=await chamaConvite({acao:'ver',codigo:c});
  if(v.erro){telaEntrada(`<h1>O convite não abriu</h1><p>${esc(v.erro)}</p><form id="fc"><button class="b azul">${v.rede?'Tentar de novo':'Ir para a entrada'}</button></form>`);$('fc').onsubmit=e=>{e.preventDefault();if(!v.rede)history.replaceState(null,'',location.pathname);abre()};return}
  const nova=v.tipo==='senha';
  telaEntrada(`<h1>${nova?'Crie uma senha nova':'Bem-vindo ao almoxarifado'}</h1><p>${nova?`Nova senha para ${esc(v.nome)}.`:`${esc(v.nome)}, escolha como você vai entrar.`}</p><form id="fc" novalidate><label>Usuário<input id="c-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" ${nova?`readonly value="${esc(v.usuario)}"`:'placeholder="Ex.: marcos.lima"'}>${nova?'':'<small>Letras sem acento, números e pontos. Sem espaço.</small>'}</label>${campoSenha('c-s1','Senha','new-password','Pelo menos 8 caracteres.')}${campoSenha('c-s2','Repita a senha','new-password')}<p class="err" id="c-err" role="alert"></p><button class="b azul">${nova?'Salvar senha e entrar':'Criar acesso e entrar'}</button></form>`);
  $('fc').onsubmit=async e=>{e.preventDefault();const u=$('c-user').value.trim().toLowerCase(),s=$('c-s1').value,b=$('fc').querySelector('.b'),er=t=>$('c-err').textContent=t;if(b.disabled)return;
    if(!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(u)){er('O usuário precisa ter de 3 a 30 letras ou números, sem espaço nem acento.');$('c-user').focus();return}
    if(s.length<8){er('A senha precisa ter pelo menos 8 caracteres.');$('c-s1').focus();return}if(s!==$('c-s2').value){er('As duas senhas estão diferentes.');$('c-s2').focus();return}
    er('');b.disabled=true;const x=await chamaConvite({acao:'usar',codigo:c,usuario:u,senha:s});if(x.erro){b.disabled=false;er(x.erro);return}
    history.replaceState(null,'',location.pathname);await sb.auth.signOut({scope:'local'}).catch(()=>{});const{error}=await sb.auth.signInWithPassword({email:x.usuario+DOMINIO,password:s}).catch(error=>({error}));if(error)telaLogin('Acesso criado. Entre com o usuário e a senha que você escolheu.',x.usuario);else abre()}}

/* ---------- partida ---------- */
function mostraApp(){$('entrada').hidden=true;$('app').hidden=false;$('e-lado').innerHTML='';$('eu').textContent=S.modo==='exemplo'?'Sair':eu.nome.trim().split(/\s+/).map(p=>p[0]).slice(0,2).join('').toUpperCase()}
function fora(msg){S.ad?.para();S.ad=null;S.modo='';eu=null;detFoto={};S.nomes={};Object.assign(S,{itens:new Map,lotes:new Map,locais:new Map,cfg:{},vistos:{itens:0,movs:0,locais:0}});deriva();sujo=false;telaLogin(msg)}
async function confereSessao(){const{data}=await sb.auth.getSession();if(!data.session)fora('Sua sessão terminou. Entre de novo.')}
async function abre(){
  if(!sb){telaEntrada('<h1>O app não abriu</h1><p>Confira a internet e recarregue a página.</p>');return}
  const c=convite();if(c){telaConvite(c);return}
  const{data}=await sb.auth.getSession();if(!data.session){fora();return}
  const g=await sb.rpc('almox_eu');
  if(g.error){if(g.status===401||/^PGRST30/.test(g.error.code||'')){await sb.auth.signOut({scope:'local'}).catch(()=>{});fora('Sua sessão terminou. Entre de novo.');return}
    telaEntrada('<h1>Sem conexão</h1><p>Confira a internet. Tentando de novo em alguns segundos…</p>');setTimeout(abre,5000);return}
  if(!g.data?.ativo){await sb.auth.signOut({scope:'local'}).catch(()=>{});fora(g.data?'Seu acesso está bloqueado. Fale com o administrador.':'Esse usuário não tem acesso ao almoxarifado.');return}
  eu=g.data;S.uid=eu.id;S.podeEscrever=eu.papel!=='leitor';liga(nuvem(),'nuvem');mostraApp();rota()}
const entraExemplo=A.exemplo;A.exemplo=()=>{entraExemplo();mostraApp();rota()};
addEventListener('hashchange',()=>{if(convite())location.reload()});
addEventListener('beforeunload',e=>{if(sujo)e.preventDefault()});
sb?.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&S.modo==='nuvem')setTimeout(()=>{if(S.modo==='nuvem')fora('Sua sessão terminou. Entre de novo.')},0)});
abre();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
