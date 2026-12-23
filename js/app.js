/* Grocery Tracker: lista de compras do mercado. Tudo fica salvo neste aparelho. */
(function(){
'use strict';
const VERSAO='1.1.2';
const CHAVE='gt:v1', CHAVE_COPIAS='gt:copias';
const R=GTReader.createReader();
const SECOES=R.sections.slice();
const UNIDADES=['','un','kg','g','L','ml','pct','cx','lata','garrafa','fardo','dz','maço','bandeja','saco','pote','vidro','rolo','cacho','sachê','tablete'];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const hoje=()=>new Date().toLocaleDateString('pt-BR',{day:'numeric',month:'long'});
const ic=(n,t=22,sw=2)=>`<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(self.ICONES||{})[n]||''}</svg>`;
const DIA=86400000;
const diasDesde=iso=>Math.floor((Date.now()-new Date(iso).getTime())/DIA);
const dataHora=iso=>new Date(iso).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const diaLocal=d=>{ d=new Date(d); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const carimbo=()=>{ const d=new Date(); return diaLocal(d)+'-'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0'); };

/* ---------- dados ---------- */
function novoEstado(){ return {v:1, listas:[], caminho:SECOES.slice(), aprendido:{frases:{}, estilo:{pre:0,post:0}}, historico:{}, rascunho:null, config:{}}; }
function normalizar(d){
  const e=Object.assign(novoEstado(),d||{});
  if(!Array.isArray(e.listas)) e.listas=[];
  if(!Array.isArray(e.caminho)) e.caminho=SECOES.slice();
  for(const s of SECOES) if(!e.caminho.includes(s)) e.caminho.push(s);
  e.caminho=e.caminho.filter(s=>SECOES.includes(s));
  e.aprendido=Object.assign({frases:{},estilo:{pre:0,post:0}},e.aprendido||{});
  e.historico=e.historico||{};
  const maisAntiga=e.listas.reduce((m,l)=>Math.min(m,l.criada||Date.now()),Date.now());
  e.config=Object.assign({criadoEm:new Date(maisAntiga).toISOString(),avisoBackupDias:7,avisoBackupFixo:false},e.config||{});
  return e;
}
let E;
try{ E=normalizar(JSON.parse(localStorage.getItem(CHAVE)||'null')); }catch(e){ E=normalizar(null); }
let erroSalvar=false;
function salvar(){ try{ localStorage.setItem(CHAVE,JSON.stringify(E)); erroSalvar=false; }catch(e){ if(!erroSalvar) toast('Não consegui salvar no aparelho. Faça um backup em Ajustes.'); erroSalvar=true; } }
salvar();
for(const [k,s] of Object.entries(E.aprendido.frases)) R.learn(k,s);
if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});

let baseInfo=null;
const baseOk=fetch('data/base.json').then(r=>r.json()).then(b=>{ R.addBase(b); baseInfo={n:b.n,fontes:b.fontes}; }).catch(()=>{});
let nomes=null, nomesP=null;
function carregarNomes(){ if(!nomesP) nomesP=fetch('data/nomes.json').then(r=>r.json()).then(n=>{ nomes=n.map(x=>[x[0],x[1],x[2],R.norm(x[0]+' '+x[1])]); }).catch(()=>{ nomes=[]; }); return nomesP; }

function estiloAprendido(){ const s=E.aprendido.estilo; if(s.pre+s.post===0) return null; return s.pre>=s.post?'pre':'post'; }
const lista=id=>E.listas.find(l=>l.id===id);
function fmtQtd(q,u){ if(q==null||q==='') return u&&u!=='un'?u:''; const n=String(+(+q).toFixed(3)).replace('.',','); return u&&u!=='un'?n+' '+u:n; }
function chaveDe(nome){ return R.norm(nome).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); }
function lembrar(it){ const h=E.historico[it.key]||{nome:it.name,sec:it.sec,n:0}; h.nome=it.name; h.sec=it.sec; h.n++; h.ult=Date.now(); E.historico[it.key]=h; }
function secaoProvavel(nome){ const k=chaveDe(nome); if(E.aprendido.frases[k]) return E.aprendido.frases[k]; if(E.historico[k]) return E.historico[k].sec; const r=R.parse(nome,{brands:'safe',style:'pre'}); return (r.items.length===1&&r.items[0].sec)||''; }

/* ---------- cópias automáticas (ficam no aparelho) ---------- */
function lerCopias(){ try{ const c=JSON.parse(localStorage.getItem(CHAVE_COPIAS)||'[]'); return Array.isArray(c)?c:[]; }catch(e){ return []; } }
function guardarCopia(motivo){
  if(!E.listas.length) return false;
  const dados=JSON.parse(JSON.stringify(E)); dados.rascunho=null;
  const cs=[{id:uid(),quando:new Date().toISOString(),motivo,versaoApp:VERSAO,dados},...lerCopias()];
  let d=0,o=0; const fica=cs.filter(c=>c.motivo==='diaria'?(++d<=14):(++o<=4));
  while(fica.length){ try{ localStorage.setItem(CHAVE_COPIAS,JSON.stringify(fica)); return true; }catch(e){ if(fica.length===1) break; fica.pop(); } }
  return false;
}
function copiaDiaria(){ const h=diaLocal(Date.now()); if(!lerCopias().some(c=>c.motivo==='diaria'&&diaLocal(c.quando)===h)) guardarCopia('diaria'); }
copiaDiaria();
const MOTIVO={diaria:'Cópia do dia','antes-restaurar':'Antes de restaurar','antes-atualizar':'Antes de atualizar o app'};

/* ---------- backup em arquivo ---------- */
async function sha(txt){ try{ if(!(self.crypto&&crypto.subtle)) return null; const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt)); return 'sha256:'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }catch(e){ return null; } }
function contagens(d){ return {listas:(d.listas||[]).length, itens:(d.listas||[]).reduce((n,l)=>n+(l.itens||[]).length,0), palavras:Object.keys((d.aprendido&&d.aprendido.frases)||{}).length}; }
async function montarBackup(){ const dados=JSON.parse(JSON.stringify(E)); dados.rascunho=null; return {formato:'grocery-tracker-backup',versaoBackup:1,versaoApp:VERSAO,criadoEm:new Date().toISOString(),contagens:contagens(dados),integridade:await sha(JSON.stringify(dados)),dados}; }
async function validarBackup(o){
  if(o&&o.formato==='grocery-tracker-backup'){
    if(+o.versaoBackup>1) return {erro:'ele foi feito por uma versão mais nova do app. Atualize o app e tente de novo.'};
    const d=o.dados; if(!d||!Array.isArray(d.listas)||!Array.isArray(d.caminho)) return {erro:'o arquivo está incompleto.'};
    if(o.integridade){ const i=await sha(JSON.stringify(d)); if(i&&i!==o.integridade) return {erro:'o arquivo foi alterado ou está corrompido.'}; }
    return {ok:true,dados:d,criadoEm:o.criadoEm||null,versaoApp:o.versaoApp||''};
  }
  if(o&&Array.isArray(o.listas)&&Array.isArray(o.caminho)) return {ok:true,dados:o,criadoEm:null,versaoApp:'1.0'};
  return {erro:'esse arquivo não é um backup do Grocery Tracker.'};
}
async function enviarArquivo(nome,conteudo,tipo){
  const blob=new Blob([conteudo],{type:tipo});
  try{ const f=new File([blob],nome,{type:tipo}); if(navigator.canShare&&navigator.canShare({files:[f]})){ await navigator.share({files:[f],title:nome}); return true; } }catch(e){ if(e&&e.name==='AbortError') return false; }
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); return true;
}
async function salvarBackup(){
  const b=await montarBackup();
  const foi=await enviarArquivo(`grocery-tracker-backup-${carimbo()}.json`,JSON.stringify(b,null,1),'application/json');
  if(foi){ E.config.ultimoBackup=new Date().toISOString(); delete E.config.backupDepois; salvar(); }
  return foi;
}
async function exportarPlanilha(){
  const cel=v=>{ v=String(v??''); return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const sit={falta:'Faltando',peguei:'Peguei',naotinha:'Não tinha'};
  const linhas=[['Lista','Criada em','Concluída','Seção','Item','Quantidade','Unidade','Situação']];
  for(const l of E.listas.slice().sort((a,b)=>a.criada-b.criada)) for(const i of l.itens) linhas.push([l.nome,new Date(l.criada).toLocaleDateString('pt-BR'),l.feita?'sim':'não',i.sec||'',i.name,i.qty==null?'':String(i.qty).replace('.',','),i.unit||'',sit[i.est]||i.est]);
  return enviarArquivo(`grocery-tracker-listas-${carimbo()}.csv`,'\ufeff'+linhas.map(r=>r.map(cel).join(';')).join('\r\n'),'text/csv');
}
function restaurarDados(dados,msg){
  guardarCopia('antes-restaurar');
  E=normalizar(dados); E.rascunho=null; salvar();
  try{ sessionStorage.setItem('gt:msg',msg); }catch(e){}
  location.hash='#/ajustes'; location.reload();
}
function confirmarRestauracao(v,origem){
  const c=contagens(v.dados);
  folha('Restaurar este backup?',`<div class="resumo">${v.criadoEm?`Feito em <b>${esc(dataHora(v.criadoEm))}</b><br>`:''}${v.versaoApp?`Versão do app: ${esc(v.versaoApp)}<br>`:''}${c.listas} ${c.listas===1?'lista':'listas'} · ${c.itens} itens · ${c.palavras} palavras aprendidas</div>
  <p class="nota">Isso <b>substitui tudo</b> que está no app agora. Antes, o app guarda uma cópia dos dados atuais em Cópias automáticas.</p>
  <div class="linha-btns"><button class="btn" id="r-n">Cancelar</button><button class="btn prim" id="r-s">Restaurar</button></div>`,s=>{
    s.querySelector('#r-n').onclick=fecharFolha;
    s.querySelector('#r-s').onclick=()=>restaurarDados(v.dados,`Restaurado ${origem}: ${c.listas} ${c.listas===1?'lista':'listas'} e ${c.itens} itens. Os dados de antes ficaram em Cópias automáticas.`);
  });
}
function precisaAvisarBackup(){
  const c=E.config; if(!E.listas.length) return false;
  if(!c.avisoBackupFixo&&c.backupDepois&&Date.now()<c.backupDepois) return false;
  const ref=c.ultimoBackup||c.criadoEm; if(!ref) return false;
  return diasDesde(ref)>=c.avisoBackupDias;
}
function faixaBackup(){
  if(!precisaAvisarBackup()) return '';
  const d=E.config.ultimoBackup?diasDesde(E.config.ultimoBackup):0;
  const txt=E.config.ultimoBackup?`Faz ${d} ${d===1?'dia':'dias'} que você não salva um backup.`:'Você ainda não salvou nenhum backup.';
  return `<div class="faixa laranja" id="faixa-bk">${ic('triangle-alert',20)}<span style="flex:1;min-width:60%">${txt}</span><div class="bts">${E.config.avisoBackupFixo?'':'<button id="bk-depois">Depois</button>'}<button class="forte" id="bk-agora">Salvar backup</button></div></div>`;
}
function ligarFaixaBackup(){
  const a=$('#bk-agora'); if(a) a.onclick=async()=>{ if(await salvarBackup()){ render(); toast('Backup enviado. Confira no app Arquivos.'); } };
  const d=$('#bk-depois'); if(d) d.onclick=()=>{ E.config.backupDepois=Date.now()+DIA; salvar(); $('#faixa-bk').remove(); };
}
const instalado=()=>navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
const ehIphone=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function faixaSafari(){ return ehIphone()&&!instalado()?`<div class="alerta"><b>Você está no Safari.</b> Para instalar, toque em Compartilhar e depois em “Adicionar à Tela de Início”. Use sempre pelo ícone: as listas do Safari e as do ícone ficam separadas.</div>`:''; }

/* ---------- interface básica ---------- */
const app=$('#app');
let toastT;
function toast(msg,acao,fn){ const t=$('#toast'); t.innerHTML=`<span>${esc(msg)}</span>`+(acao?`<button id="toast-btn">${esc(acao)}</button>`:''); t.hidden=false; clearTimeout(toastT); if(acao) $('#toast-btn').onclick=()=>{ t.hidden=true; fn(); }; toastT=setTimeout(()=>t.hidden=true,acao?6000:3000); }
function abrirFolha(html,montar){ const s=$('#sheet'),b=$('#sheet-bg'); s.innerHTML=html; s.hidden=false; b.hidden=false; b.onclick=fecharFolha; if(montar) montar(s); }
function folha(titulo,corpo,montar){ abrirFolha(`<div class="sh-topo"><h3>${titulo}</h3><button class="circulo" data-fechar aria-label="Fechar">${ic('x',20)}</button></div>${corpo}`,s=>{ s.querySelector('[data-fechar]').onclick=fecharFolha; if(montar) montar(s); }); }
function fecharFolha(){ $('#sheet').hidden=true; $('#sheet-bg').hidden=true; $('#sheet').innerHTML=''; }
function ir(h){ if(location.hash===h) render(); else location.hash=h; }
window.addEventListener('hashchange',render);
function nav(at){ const b=(h,n,i,t)=>`<button data-nav="${h}" class="${at===n?'on':''}"${at===n?' aria-current="page"':''}>${ic(i,26)}<span>${t}</span></button>`;
  return `<nav class="nav"><div class="dentro">${b('#/','inicio','list-checks','Listas')}${b('#/caminho','caminho','route','Caminho')}${b('#/ajustes','ajustes','settings','Ajustes')}</div></nav>`; }
function topoPagina(titulo,voltarTxt,lado,idTitulo){ return `<div class="topo-pagina"><button class="voltar" id="voltar">${ic('chevron-left',26)}<span>${esc(voltarTxt)}</span></button><h1${idTitulo?` id="${idTitulo}"`:''}>${esc(titulo)}</h1><div class="lado">${lado||''}</div></div>`; }

function render(){
  fecharFolha(); fecharAuto();
  const h=location.hash.slice(1)||'/';
  const [, rota, arg]=h.split('/');
  window.scrollTo(0,0);
  if(rota==='lista'&&lista(arg)) telaLista(lista(arg));
  else if(rota==='colar') telaColar(arg||'');
  else if(rota==='conferir'&&E.rascunho) telaConferir();
  else if(rota==='caminho') telaCaminho(arg||'');
  else if(rota==='ajustes') telaAjustes();
  else telaInicio();
  app.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>ir(b.dataset.nav));
  mostrarFaixaAtualizacao();
}

/* ---------- início: minhas listas ---------- */
function telaInicio(){
  const abertas=E.listas.filter(l=>!l.feita).sort((a,b)=>b.criada-a.criada);
  const feitas=E.listas.filter(l=>l.feita).sort((a,b)=>b.feitaEm-a.feitaEm);
  const card=l=>{ const tot=l.itens.length, ok=l.itens.filter(i=>i.est==='peguei').length, nt=l.itens.filter(i=>i.est==='naotinha').length;
    return `<button class="cartao lista-card" data-abrir="${l.id}"><div class="l1"><span class="t">${esc(l.nome)}</span>${ic('chevron-right',22)}</div>
    <div class="d">${tot} ${tot===1?'item':'itens'}${l.feita?` · concluída em ${new Date(l.feitaEm).toLocaleDateString('pt-BR',{day:'numeric',month:'short'})}${nt?` · ${nt} não tinha`:''}`:` · ${ok?ok+' no carrinho':'nenhum no carrinho'}`}</div>
    ${l.feita?'':`<div class="barra"><i style="width:${tot?(ok+nt)/tot*100:0}%"></i></div>`}</button>`; };
  app.innerHTML=`<div class="tela">
  <div class="cab"><h1>Minhas listas</h1><p>Uma lista para cada compra.</p></div>
  ${faixaSafari()}${faixaBackup()}
  ${E.rascunho?`<div class="aviso am"><b>Você tem itens lidos esperando conferência.</b><div class="linha-btns"><button class="btn peq prim" id="rasc-ver">Continuar</button><button class="btn peq" id="rasc-x">Descartar</button></div></div>`:''}
  ${abertas.length?`<div class="rotulo">Em andamento</div>${abertas.map(card).join('')}`:''}
  <div class="rotulo">Nova lista</div>
  <button class="btn-grande" data-nova="colar">${ic('clipboard-paste',24)}Colar lista do WhatsApp</button>
  <div style="height:10px"></div>
  <button class="opcao" data-nova="branco">${ic('plus')}<span>Lista em branco</span></button>
  <button class="opcao" data-nova="excel">${ic('file-spreadsheet')}<span>Abrir Excel, CSV ou TXT</span></button>
  ${feitas.length||abertas.length?`<button class="opcao" data-nova="antiga">${ic('history')}<span>Partir de uma lista antiga</span></button>`:''}
  <input type="file" id="arq" accept=".xlsx,.xls,.csv,.txt,.ods,text/csv,text/plain" hidden>
  ${feitas.length?`<div class="rotulo">Concluídas</div>${feitas.slice(0,30).map(card).join('')}`:''}
  ${!abertas.length&&!feitas.length?`<div class="rotulo">Como começar</div><div class="dica">${ic('clipboard-paste',22)}<span>Copie a lista que mandaram no WhatsApp e toque em “Colar lista do WhatsApp”. O app separa os itens, a quantidade e a seção.</span></div>`:''}
  </div>${nav('inicio')}`;
  ligarFaixaBackup();
  app.querySelectorAll('[data-abrir]').forEach(b=>b.onclick=()=>ir('#/lista/'+b.dataset.abrir));
  if(E.rascunho){ $('#rasc-ver').onclick=()=>ir('#/conferir'); $('#rasc-x').onclick=()=>{ E.rascunho=null; salvar(); render(); }; }
  app.querySelectorAll('[data-nova]').forEach(b=>b.onclick=()=>{
    const t=b.dataset.nova;
    if(t==='branco') pedirNome(nome=>{ const l=criarLista(nome); ir('#/lista/'+l.id); });
    if(t==='colar') ir('#/colar');
    if(t==='excel') $('#arq').click();
    if(t==='antiga') escolherAntiga();
  });
  $('#arq').onchange=e=>{ const f=e.target.files[0]; if(f) lerArquivo(f,''); e.target.value=''; };
}
function criarLista(nome,itens){ const l={id:uid(),nome:nome||('Compra de '+hoje()),criada:Date.now(),feita:false,itens:itens||[],dispensadas:[]}; E.listas.push(l); salvar(); return l; }
function pedirNome(fn,atual){
  folha(atual?'Renomear lista':'Nova lista',`<div class="campo"><label for="nm">Nome</label><input id="nm" value="${esc(atual||'')}" placeholder="Ex.: Compra do mês"></div>
  <button class="btn prim largo" id="ok">${atual?'Salvar':'Criar lista'}</button>`,s=>{ const i=s.querySelector('#nm'); setTimeout(()=>i.focus(),50);
    const ok=()=>{ fecharFolha(); fn(i.value.trim()); }; s.querySelector('#ok').onclick=ok; i.onkeydown=e=>{ if(e.key==='Enter') ok(); }; });
}
function escolherAntiga(){
  const ls=E.listas.slice().sort((a,b)=>(b.feitaEm||b.criada)-(a.feitaEm||a.criada)).slice(0,15);
  folha('Partir de qual lista?',`<p class="nota">A nova lista começa com os mesmos itens, todos faltando. Depois é só tirar o que não precisa.</p>
  ${ls.map(l=>`<button class="opcao" data-de="${l.id}"><span>${esc(l.nome)}</span><span class="x">${l.itens.length} itens</span></button>`).join('')}`,s=>{
    s.querySelectorAll('[data-de]').forEach(b=>b.onclick=()=>{ const o=lista(b.dataset.de);
      const itens=o.itens.map(i=>({id:uid(),name:i.name,key:i.key,qty:i.qty,unit:i.unit,sec:i.sec,est:'falta'}));
      const l=criarLista('Compra de '+hoje(),itens); ir('#/lista/'+l.id); });
  });
}

/* ---------- lista no mercado ---------- */
let filtro='faltam';
function sugestoesPara(l){
  const atuais=new Set(l.itens.map(i=>i.key)), dis=new Set(l.dispensadas||[]);
  const outras=E.listas.filter(x=>x.id!==l.id).sort((a,b)=>(b.feitaEm||b.criada)-(a.feitaEm||a.criada)).slice(0,6);
  const out=new Map();
  // o que ficou como "Não tinha" nas últimas compras
  for(const o of outras.slice(0,3)) for(const i of o.itens) if(i.est==='naotinha'&&!atuais.has(i.key)&&!dis.has(i.key)&&!out.has(i.key)) out.set(i.key,{key:i.key,name:i.name,sec:i.sec,qty:i.qty,unit:i.unit,porque:'não tinha'});
  // o que você costuma levar (em 2 ou mais das últimas listas)
  const cont=new Map(); for(const o of outras) for(const k of new Set(o.itens.filter(i=>i.est!=='naotinha').map(i=>i.key))) cont.set(k,(cont.get(k)||0)+1);
  const freq=[...cont].filter(([k,n])=>n>=2&&!atuais.has(k)&&!dis.has(k)&&!out.has(k)).sort((a,b)=>b[1]-a[1]);
  for(const [k] of freq.slice(0,10)){ let it=null; for(const o of outras){ it=o.itens.find(i=>i.key===k); if(it) break; } if(it) out.set(k,{key:k,name:it.name,sec:it.sec,qty:it.qty,unit:it.unit,porque:'costuma levar'}); }
  return [...out.values()].slice(0,12);
}
function telaLista(l){
  const tot=l.itens.length, ok=l.itens.filter(i=>i.est==='peguei').length, nt=l.itens.filter(i=>i.est==='naotinha').length;
  const sug=l.feita?[]:sugestoesPara(l);
  const porSec=new Map(E.caminho.map(s=>[s,[]])); porSec.set('',[]);
  for(const i of l.itens){ (porSec.get(i.sec)||porSec.get('')).push(i); }
  let corpo='';
  for(const [s,its] of porSec){ if(!its.length) continue;
    const falt=its.filter(i=>i.est==='falta');
    let mostra=filtro==='faltam'?falt:filtro==='peguei'?its.filter(i=>i.est!=='falta'):its.slice().sort((a,b)=>(a.est==='falta'?0:1)-(b.est==='falta'?0:1));
    const nome=s||'Sem seção';
    if(filtro==='faltam'&&!falt.length){ corpo+=`<div class="secao-ok">${ic('circle-check',20)}${esc(nome)} completo</div>`; continue; }
    if(!mostra.length) continue;
    corpo+=`<div class="secao"><div class="secao-h"><span>${esc(nome)}</span><span>${its.length-falt.length}/${its.length}</span></div><div class="secao-corpo">${mostra.map(itemHtml).join('')}</div></div>`;
  }
  if(!tot) corpo=`<div class="vazio">Lista vazia.<br>Digite um item embaixo ou toque em Colar.</div>`;
  else if(filtro==='peguei'&&!ok&&!nt) corpo+=`<div class="vazio">Nada no carrinho ainda.</div>`;
  else if(filtro==='faltam'&&ok+nt===tot) corpo=`<div class="vazio festa">${ic('shopping-cart',28)}<br>Tudo certo! Nada faltando.</div>`+corpo;
  app.innerHTML=`<div class="tela">
  ${topoPagina(l.nome,'Listas',`<button class="circulo" id="menu" aria-label="Opções da lista">${ic('ellipsis')}</button>`,'titulo')}
  <div class="cartao progresso"><div class="n"><b>${ok} de ${tot}</b> no carrinho${nt?` · ${nt} não tinha`:''}${l.feita?' · concluída':''}</div><div class="barra alta"><i style="width:${tot?(ok+nt)/tot*100:0}%"></i></div></div>
  <div class="segmentos" role="tablist">${['faltam','peguei','tudo'].map(f=>`<button data-f="${f}" class="${filtro===f?'on':''}" role="tab" aria-selected="${filtro===f}">${{faltam:'Faltam',peguei:'Peguei',tudo:'Tudo'}[f]}</button>`).join('')}</div>
  ${sug.length?`<div class="sugestoes"><div class="t"><span>Talvez esteja faltando</span><button id="sug-x">Ocultar</button></div><div class="chips">${sug.map(s=>`<button class="chip" data-sug="${esc(s.key)}">${ic('plus',16,2.5)}${esc(s.name)} <small>${s.porque}</small></button>`).join('')}</div></div>`:''}
  ${corpo}
  </div>
  <div class="barra-baixo"><div class="dentro"><input id="novo" placeholder="Ex.: 2kg arroz" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" aria-label="Novo item"><button class="mais-redondo" id="add" aria-label="Adicionar">${ic('plus',26,2.5)}</button><button class="btn" id="colar">${ic('clipboard-paste',20)}Colar</button></div></div>`;
  $('#voltar').onclick=()=>ir('#/');
  $('#menu').onclick=()=>menuLista(l);
  $('#titulo').onclick=()=>pedirNome(n=>{ if(n){ l.nome=n; salvar(); } render(); },l.nome);
  app.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ filtro=b.dataset.f; render(); });
  app.querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>{ const s=sug.find(x=>x.key===b.dataset.sug); l.itens.push({id:uid(),name:s.name,key:s.key,qty:s.porque==='não tinha'?s.qty:null,unit:s.porque==='não tinha'?s.unit:null,sec:s.sec,est:'falta'}); salvar(); render(); toast('Adicionado: '+s.name); });
  if($('#sug-x')) $('#sug-x').onclick=()=>{ l.dispensadas=[...(l.dispensadas||[]),...sug.map(s=>s.key)]; salvar(); render(); };
  app.querySelectorAll('.item').forEach(el=>ligarItem(el,l));
  const inp=$('#novo');
  $('#add').onclick=()=>adicionarDigitado(l,inp.value);
  inp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); adicionarDigitado(l,inp.value); } };
  inp.oninput=()=>autocompletar(l,inp);
  inp.onfocus=()=>carregarNomes();
  $('#colar').onclick=()=>ir('#/colar/'+l.id);
}
function itemHtml(i){
  const q=fmtQtd(i.qty,i.unit);
  return `<div class="item ${i.est}" data-id="${i.id}"><span class="swipe-lbl">${i.est==='naotinha'?'Voltar':'Não tinha'}</span><div class="item-in">
  <span class="check">${i.est==='peguei'?ic('check',18,3):i.est==='naotinha'?'<b>–</b>':''}</span>
  <div class="corpo"><div class="nome">${esc(i.name)}</div>${i.est==='naotinha'?'<div class="info">Não tinha</div>':''}</div>
  ${q?`<span class="qtd">${esc(q)}</span>`:''}<button class="mais" aria-label="Opções do item">${ic('ellipsis',20)}</button></div></div>`;
}
function ligarItem(el,l){
  const it=l.itens.find(x=>x.id===el.dataset.id), inn=el.querySelector('.item-in');
  let x0=null,y0=0,dx=0,arr=false;
  inn.addEventListener('touchstart',e=>{ x0=e.touches[0].clientX; y0=e.touches[0].clientY; dx=0; arr=false; },{passive:true});
  inn.addEventListener('touchmove',e=>{ if(x0==null) return; const ddx=e.touches[0].clientX-x0, ddy=e.touches[0].clientY-y0;
    if(!arr&&Math.abs(ddx)>12&&Math.abs(ddx)>Math.abs(ddy)*1.3){ arr=true; el.classList.add('deslizando'); } if(arr){ dx=Math.min(0,ddx); inn.style.transition='none'; inn.style.transform=`translateX(${dx}px)`; } },{passive:true});
  inn.addEventListener('touchend',()=>{ inn.style.transition=''; if(!(arr&&dx<-80)) setTimeout(()=>el.classList.remove('deslizando'),220); if(arr&&dx<-80){ inn.style.transform='translateX(-100%)'; setTimeout(()=>marcar(it,it.est==='naotinha'?'falta':'naotinha'),160); } else inn.style.transform=''; if(arr) inn.dataset.arrastou='1'; x0=null; });
  inn.addEventListener('click',e=>{ if(inn.dataset.arrastou){ delete inn.dataset.arrastou; return; } if(e.target.closest('.mais')) return menuItem(l,it); marcar(it,it.est==='peguei'?'falta':'peguei'); });
}
function marcar(it,est){ it.est=est; salvar(); const y=window.scrollY; render(); window.scrollTo(0,y); }
function marcar(it,est){ it.est=est; salvar(); const y=window.scrollY; render(); window.scrollTo(0,y); }
function menuItem(l,it){
  folha(esc(it.name),`<div class="campo"><label for="e-n">Nome</label><input id="e-n" value="${esc(it.name)}"></div>
  <div class="grade"><div class="campo"><label for="e-q">Quantidade</label><input id="e-q" inputmode="decimal" value="${it.qty==null?'':String(it.qty).replace('.',',')}"></div>
  <div class="campo"><label for="e-u">Unidade</label><select id="e-u">${UNIDADES.map(u=>`<option value="${u}" ${u===(it.unit||'')?'selected':''}>${u||'—'}</option>`).join('')}</select></div></div>
  <div class="campo"><label for="e-s">Seção</label><select id="e-s">${E.caminho.map(s=>`<option ${s===it.sec?'selected':''}>${s}</option>`).join('')}</select></div>
  <div class="pilha"><button class="btn prim largo" id="e-ok">Salvar</button>
  <div class="linha-btns"><button class="btn" id="e-nt">${it.est==='naotinha'?'Voltar para faltando':'Não tinha'}</button><button class="btn perigo" id="e-x">${ic('trash-2',18)}Tirar</button></div></div>`,s=>{
    s.querySelector('#e-ok').onclick=()=>{ const n=s.querySelector('#e-n').value.trim(); if(n&&n!==it.name){ it.name=n; it.key=chaveDe(n); }
      const q=s.querySelector('#e-q').value.replace(',','.').trim(); it.qty=q===''||isNaN(+q)?null:+q; it.unit=s.querySelector('#e-u').value||null;
      const sec=s.querySelector('#e-s').value; if(sec!==it.sec){ it.sec=sec; ensinar(it.key,sec); } salvar(); render(); };
    s.querySelector('#e-nt').onclick=()=>marcar(it,it.est==='naotinha'?'falta':'naotinha');
    s.querySelector('#e-x').onclick=()=>{ const idx=l.itens.indexOf(it); l.itens.splice(idx,1); salvar(); render(); toast('Tirado: '+it.name,'Desfazer',()=>{ l.itens.splice(idx,0,it); salvar(); render(); }); };
  });
}
function ensinar(key,sec){ if(!key||!sec) return; E.aprendido.frases[key]=sec; R.learn(key,sec); }
function menuLista(l){
  folha(esc(l.nome),`<button class="opcao" id="m-comp">${ic('share-2')}<span>Mandar a lista como texto</span></button>
  <button class="opcao" id="m-ren">${ic('pencil')}<span>Renomear</span></button>
  <button class="opcao" id="m-cam">${ic('route')}<span>Ordem das seções (meu caminho)</span></button>
  ${l.feita?`<button class="opcao" id="m-reab">${ic('rotate-ccw')}<span>Reabrir lista</span></button>`:`<button class="opcao" id="m-fim">${ic('check')}<span>Concluir compra</span></button>`}
  <button class="opcao perigo" id="m-apa">${ic('trash-2')}<span>Apagar lista</span></button>`,s=>{
    s.querySelector('#m-comp').onclick=()=>compartilhar(l);
    s.querySelector('#m-ren').onclick=()=>pedirNome(n=>{ if(n){ l.nome=n; salvar(); } render(); },l.nome);
    s.querySelector('#m-cam').onclick=()=>ir('#/caminho/'+l.id);
    if(s.querySelector('#m-reab')) s.querySelector('#m-reab').onclick=()=>{ l.feita=false; salvar(); render(); };
    if(s.querySelector('#m-fim')) s.querySelector('#m-fim').onclick=()=>concluir(l);
    s.querySelector('#m-apa').onclick=()=>folha(`Apagar “${esc(l.nome)}”?`,`<p class="nota">A lista some deste aparelho.</p><div class="linha-btns"><button class="btn" id="n">Cancelar</button><button class="btn perigo" id="s">Apagar</button></div>`,s2=>{
      s2.querySelector('#n').onclick=fecharFolha; s2.querySelector('#s').onclick=()=>{ E.listas=E.listas.filter(x=>x!==l); salvar(); ir('#/'); }; });
  });
}
function concluir(l){
  const falt=l.itens.filter(i=>i.est==='falta');
  const fim=marcarNt=>{ if(marcarNt) falt.forEach(i=>i.est='naotinha'); l.feita=true; l.feitaEm=Date.now(); l.itens.filter(i=>i.est==='peguei').forEach(lembrar); salvar(); ir('#/'); toast('Compra concluída'); };
  if(!falt.length) return fim(false);
  folha('Concluir a compra?',`<p class="nota">${falt.length} ${falt.length===1?'item ficou':'itens ficaram'} faltando: ${esc(falt.slice(0,6).map(i=>i.name).join(', '))}${falt.length>6?'…':''}. Marcando como “Não tinha”, o app sugere ${falt.length===1?'ele':'eles'} na próxima lista.</p>
  <div class="pilha"><button class="btn prim largo" id="c1">Concluir e marcar como Não tinha</button><button class="btn largo" id="c2">Concluir sem marcar</button></div>`,s=>{ s.querySelector('#c1').onclick=()=>fim(true); s.querySelector('#c2').onclick=()=>fim(false); });
}
function textoLista(l){
  const linhas=[l.nome];
  for(const s of [...E.caminho,'']){ const its=l.itens.filter(i=>(i.sec||'')===s&&i.est!=='naotinha'); if(!its.length) continue; linhas.push('',(s||'Outros')+':'); its.forEach(i=>{ const q=fmtQtd(i.qty,i.unit); linhas.push('- '+(q?q+' ':'')+i.name+(i.est==='peguei'?' ✓':'')); }); }
  return linhas.join('\n');
}
async function compartilhar(l){ const t=textoLista(l);
  try{ if(navigator.share){ await navigator.share({text:t}); return; } }catch(e){ if(e&&e.name==='AbortError') return; }
  try{ await navigator.clipboard.writeText(t); toast('Lista copiada. Cole no WhatsApp.'); }catch(e){ toast('Não consegui copiar.'); } }

/* adicionar digitando */
async function adicionarDigitado(l,txt){
  txt=(txt||'').trim(); if(!txt) return; fecharAuto();
  await baseOk;
  const r=R.read(txt,estiloAprendido());
  if(r.items.length===1&&!r.items[0].flag&&!r.usedFallback){ const i=r.items[0]; const sec=E.aprendido.frases[i.key]||i.sec;
    if(sec){ const novo={id:uid(),name:i.name,key:i.key,qty:i.qty,unit:i.unit,sec,est:'falta'}; l.itens.push(novo); salvar(); render(); setTimeout(()=>{ const n=$('#novo'); if(n) n.focus(); },30);
      toast(`${i.name} em ${sec}`,'Desfazer',()=>{ l.itens=l.itens.filter(x=>x!==novo); salvar(); render(); }); return; } }
  if(r.items.length===1&&r.items[0].flag==='nova'){ const i=r.items[0]; return escolherSecao(i.name,sec=>{ ensinar(i.key,sec); l.itens.push({id:uid(),name:i.name,key:i.key,qty:i.qty,unit:i.unit,sec,est:'falta'}); salvar(); render(); }); }
  abrirConferencia(txt,l.id);
}
function escolherSecao(nome,fn){
  folha(`Em que seção fica “${esc(nome)}”?`,`<p class="nota">O app aprende e da próxima vez coloca sozinho.</p>${E.caminho.map(s=>`<button class="opcao" data-s="${esc(s)}"><span>${esc(s)}</span></button>`).join('')}`,s=>{
    s.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ fecharFolha(); fn(b.dataset.s); }); });
}
let autoEl=null;
function fecharAuto(){ if(autoEl){ autoEl.remove(); autoEl=null; } }
function autocompletar(l,inp){
  const q=chaveDe(inp.value).replace(/^\d+([.,]\d+)?\s*(kg|g|l|ml|un|pct|cx)?\s*/,''); fecharAuto(); if(q.length<2) return;
  const ws=q.split(' '); const res=[], vistos=new Set(l.itens.map(i=>i.key));
  for(const [k,h] of Object.entries(E.historico).sort((a,b)=>b[1].n-a[1].n)){ if(res.length>=4) break; if(!vistos.has(k)&&ws.every(w=>k.includes(w))) res.push({name:h.nome,sec:h.sec,sub:'você já comprou'}); }
  if(nomes){ for(const n of nomes){ if(res.length>=8) break; if(ws.every(w=>n[3].includes(w))&&!res.some(r=>r.name===n[0])) res.push({name:n[0],sec:SECOES[n[2]]||'',sub:n[1]||''}); } }
  if(!res.length) return;
  autoEl=document.createElement('div'); autoEl.className='autocomp';
  autoEl.innerHTML=res.map((r,i)=>`<button data-i="${i}">${esc(r.name)}<small>${esc([r.sub,r.sec].filter(Boolean).join(' · '))}</small></button>`).join('');
  document.body.appendChild(autoEl);
  autoEl.querySelectorAll('button').forEach(b=>b.onmousedown=b.ontouchstart=e=>{ e.preventDefault(); const r=res[+b.dataset.i];
    const m=inp.value.match(/^\s*(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|un|pct|cx)?\s/i); const key=chaveDe(r.name);
    const sec=E.aprendido.frases[key]||r.sec||secaoProvavel(r.name);
    const add=s=>{ l.itens.push({id:uid(),name:r.name,key,qty:m?+m[1].replace(',','.'):null,unit:m&&m[2]?(m[2].toLowerCase()==='l'?'L':m[2].toLowerCase()):null,sec:s,est:'falta'}); salvar(); render(); setTimeout(()=>{ const n=$('#novo'); if(n) n.focus(); },30); };
    fecharAuto(); if(sec) add(sec); else escolherSecao(r.name,s=>{ ensinar(key,s); add(s); }); });
}

/* ---------- colar texto ---------- */
function telaColar(listaId){
  const l=lista(listaId);
  app.innerHTML=`<div class="tela">
  ${topoPagina('Colar lista','Voltar')}
  <p class="nota" style="margin:0 4px 12px">${l?`Os itens entram em “${esc(l.nome)}”.`:'Cole o texto copiado do WhatsApp, mesmo com tudo corrido.'}</p>
  <textarea id="txt" placeholder="Ex.: 2kg arroz, 3 detergentes, leite x6, papel higiênico…" aria-label="Texto da lista"></textarea>
  <div class="linha-btns" style="margin-top:12px"><button class="btn" id="colar">${ic('clipboard-paste',20)}Colar</button><button class="btn prim" id="ler">Ler itens</button></div>
  ${l?'':`<p class="nota" style="margin:16px 4px 0">Também dá para abrir um Excel, CSV ou o arquivo .txt de “Exportar conversa” do WhatsApp na tela inicial.</p>`}
  </div>`;
  $('#voltar').onclick=()=>history.length>1?history.back():ir('#/');
  const ta=$('#txt');
  $('#colar').onclick=async()=>{ try{ const t=await navigator.clipboard.readText(); if(t){ ta.value=t; } else toast('A área de transferência está vazia.'); }catch(e){ ta.focus(); toast('Toque e segure no campo e escolha Colar.'); } };
  $('#ler').onclick=()=>{ if(!ta.value.trim()) return toast('Cole o texto primeiro.'); abrirConferencia(ta.value,listaId); };
}

/* ---------- conferência ---------- */
async function abrirConferencia(texto,listaId,linhas){
  await baseOk;
  E.rascunho={texto,listaId:listaId||null,linhas:linhas||null,estiloForcado:null,itens:[],ignorados:[]};
  lerRascunho(); salvar(); ir('#/conferir');
}
function lerRascunho(){
  const d=E.rascunho;
  let res;
  if(d.linhas){ // planilha: uma linha por item
    res={items:[],ignored:[],usedFallback:false,style:'pre'};
    for(const ln of d.linhas){ const r=R.parse(ln.texto,{brands:'safe',style:'pre'});
      if(!r.items.length){ res.ignored.push(ln.texto); continue; }
      r.items.forEach((it,ix)=>{ if(ix===0&&ln.qtd!=null){ it.qty=ln.qtd; it.unit=ln.unid||it.unit; } if(ln.sec) it.sec=ln.sec; res.items.push(it); }); }
  } else if(d.estiloForcado) res=Object.assign(R.parse(d.texto,{brands:'safe',style:d.estiloForcado}),{usedFallback:false});
  else res=R.read(d.texto,estiloAprendido());
  d.usouJeito=res.usedFallback; d.estiloLido=res.style;
  d.itens=res.items.map(i=>({id:uid(),name:i.name,key:i.key,qty:i.qty,unit:i.unit,sec:E.aprendido.frases[i.key]||i.sec||'',flag:(E.aprendido.frases[i.key]&&i.flag==='nova')?null:i.flag,on:true,juntarCom:i.flag==='junto ou separado?'}));
  // repetidos
  const vistos=new Map(); for(const it of d.itens){ const o=vistos.get(it.key); if(o){ if((o.unit||'')===(it.unit||'')){ it.somar=o.id; } else { it.flag=it.flag||'repetido'; } } else vistos.set(it.key,it); }
  for(const it of d.itens.filter(x=>x.somar)){ const o=d.itens.find(x=>x.id===it.somar); if(o.qty!=null||it.qty!=null) o.qty=(o.qty??1)+(it.qty??1); o.flag=o.flag||it.flag; }
  d.itens=d.itens.filter(x=>!x.somar);
  d.ignorados=res.ignored.slice();
}
function telaConferir(){
  const d=E.rascunho, l=d.listaId&&lista(d.listaId);
  const duv=d.itens.filter(i=>i.on&&i.flag).length, n=d.itens.filter(i=>i.on).length;
  const temQual=d.itens.some(i=>i.flag==='qual item?');
  const jeitoTxt=s=>s==='pre'?'antes do item (ex.: 2kg arroz)':'depois do item (ex.: arroz 2kg)';
  let topo='';
  if(d.usouJeito) topo=`<div class="aviso am"><b>Confira as quantidades.</b> Nesta mensagem não deu para saber se o número vem antes ou depois do item, então usei o seu jeito: ${jeitoTxt(estiloAprendido())}.<div class="linha-btns"><button class="btn peq prim" id="j-ok">Está certo</button><button class="btn peq" id="j-outro">Não, vem ${estiloAprendido()==='pre'?'depois':'antes'}</button></div></div>`;
  else if(temQual) topo=`<div class="aviso am"><b>Os números em amarelo podem ser do item de cima ou de baixo.</b> Como foi escrito?<div class="linha-btns"><button class="btn peq" data-jeito="pre">Número antes do item</button><button class="btn peq" data-jeito="post">Número depois</button></div></div>`;
  else if(!duv&&n) topo=`<div class="aviso ok">${ic('circle-check',22)}<span>Tudo entendido. Confira e toque em Adicionar.</span></div>`;
  app.innerHTML=`<div class="tela">
  ${topoPagina(`Confirmar ${n} ${n===1?'item':'itens'}`,'Cancelar')}
  <p class="nota" style="margin:0 4px 12px">${duv?`<b>${duv} em amarelo para conferir.</b> `:''}Toque para editar nome, quantidade ou seção.${l?` Vão para “${esc(l.nome)}”.`:''}</p>
  ${topo}
  ${d.itens.map(confHtml).join('')}
  ${!d.itens.length?'<div class="vazio">Não encontrei itens nesse texto.</div>':''}
  ${d.ignorados.length?`<div class="rotulo">Ignorados (${d.ignorados.length})</div><p class="nota" style="margin:0 6px 8px">Linhas que não pareciam item. Toque em Incluir se alguma for.</p><div class="cartao" style="padding:4px 12px">${d.ignorados.map((t,i)=>`<div class="ign"><span>${esc(t)}</span><button class="btn peq" data-ign="${i}">Incluir</button></div>`).join('')}</div>`:''}
  </div>
  <div class="barra-baixo"><div class="dentro"><button class="btn" id="cancelar" style="flex:1">Cancelar</button><button class="btn prim" id="confirmar" style="flex:2" ${n?'':'disabled'}>Adicionar ${n}</button></div></div>`;
  $('#voltar').onclick=$('#cancelar').onclick=()=>{ E.rascunho=null; salvar(); d.listaId?ir('#/lista/'+d.listaId):ir('#/'); };
  if($('#j-ok')) $('#j-ok').onclick=()=>{ d.usouJeito=false; E.aprendido.estilo[estiloAprendido()]++; salvar(); render(); };
  if($('#j-outro')) $('#j-outro').onclick=()=>{ d.estiloForcado=estiloAprendido()==='pre'?'post':'pre'; lerRascunho(); E.aprendido.estilo[d.estiloForcado]++; salvar(); render(); };
  app.querySelectorAll('[data-jeito]').forEach(b=>b.onclick=()=>{ d.estiloForcado=b.dataset.jeito; lerRascunho(); E.aprendido.estilo[d.estiloForcado]++; salvar(); render(); });
  app.querySelectorAll('[data-ign]').forEach(b=>b.onclick=()=>{ const t=d.ignorados.splice(+b.dataset.ign,1)[0]; const r=R.parse(t,{brands:'safe',style:d.estiloForcado||estiloAprendido()||'pre'});
    const its=r.items.length?r.items:[{name:t,key:chaveDe(t),qty:null,unit:null,sec:'',flag:'nova'}];
    its.forEach(i=>d.itens.push({id:uid(),name:i.name,key:i.key,qty:i.qty,unit:i.unit,sec:E.aprendido.frases[i.key]||i.sec||'',flag:i.sec?null:'nova',on:true})); salvar(); render(); });
  app.querySelectorAll('.conf').forEach(el=>ligarConf(el,d));
  $('#confirmar').onclick=()=>confirmarRascunho();
}
function confHtml(it,ix){
  const msgs={'qual item?':'Confira a quantidade: o número pode ser do item ao lado.','nova':'Produto novo para o app. Escolha a seção; ele aprende.','junto ou separado?':'É um produto só junto com o de cima?','repetido':'Item repetido com outra unidade. Deixe só um, se for o caso.'};
  const ant=E.rascunho.itens[ix-1];
  return `<div class="conf ${it.on?'':'fora'} ${it.on&&it.flag?'duvida':''}" data-id="${it.id}">
  <div class="l1"><button class="incl" aria-label="Incluir">${ic('check',18,3)}</button><input type="text" class="nm" value="${esc(it.name)}" aria-label="Nome"></div>
  <div class="l2"><input class="q" inputmode="decimal" placeholder="Qtd" value="${it.qty==null?'':String(it.qty).replace('.',',')}" aria-label="Quantidade">
  <select class="u" aria-label="Unidade">${UNIDADES.map(u=>`<option value="${u}" ${u===(it.unit||'')?'selected':''}>${u||'—'}</option>`).join('')}</select>
  <select class="sec" aria-label="Seção">${it.sec?'':'<option value="" selected>Escolher seção…</option>'}${E.caminho.map(s=>`<option ${s===it.sec?'selected':''}>${s}</option>`).join('')}</select></div>
  ${it.on&&it.flag?`<div class="msg">${msgs[it.flag]||'Confira este item.'}</div>`:''}
  ${it.on&&it.flag==='junto ou separado?'&&ant?`<div class="acoes"><button class="btn peq" data-junta="1">Juntar: ${esc(ant.name)} ${esc(it.name.toLowerCase())}</button><button class="btn peq" data-sep="1">São separados</button></div>`:''}
  ${it.on&&it.flag==='nova'&&ant?`<div class="acoes"><button class="btn peq" data-junta="1">Juntar com “${esc(ant.name)}”</button></div>`:''}
  </div>`;
}
function ligarConf(el,d){
  const it=d.itens.find(x=>x.id===el.dataset.id), ix=d.itens.indexOf(it);
  const resolve=()=>{ if(it.flag&&it.flag!=='nova') it.flag=null; salvar(); };
  el.querySelector('.incl').onclick=()=>{ it.on=!it.on; salvar(); render(); };
  el.querySelector('.nm').onchange=e=>{ const n=e.target.value.trim(); if(!n) return; it.name=n; it.key=chaveDe(n); if(!it.secMudou){ const s=secaoProvavel(n); if(s){ it.sec=s; if(it.flag==='nova') it.flag=null; } } resolve(); render(); };
  el.querySelector('.q').onchange=e=>{ const q=e.target.value.replace(',','.').trim(); it.qty=q===''||isNaN(+q)?null:+q; resolve(); render(); };
  el.querySelector('.u').onchange=e=>{ it.unit=e.target.value||null; resolve(); render(); };
  el.querySelector('.sec').onchange=e=>{ it.sec=e.target.value; it.secMudou=true; if(it.flag==='nova') it.flag=null; resolve(); render(); };
  const j=el.querySelector('[data-junta]'); if(j) j.onclick=()=>{ const ant=d.itens[ix-1];
    ant.name=it.flag==='junto ou separado?'?ant.name+' de '+it.name.toLowerCase():ant.name+' '+it.name.toLowerCase(); ant.key=chaveDe(ant.name); if(ant.qty==null){ ant.qty=it.qty; ant.unit=it.unit; } ant.flag=null;
    d.itens.splice(ix,1); salvar(); render(); };
  const sp=el.querySelector('[data-sep]'); if(sp) sp.onclick=()=>{ it.flag=null; salvar(); render(); };
}
function confirmarRascunho(){
  const d=E.rascunho; const its=d.itens.filter(i=>i.on);
  for(const it of its){ if(it.secMudou&&it.sec) ensinar(it.key,it.sec); }
  if(!d.usouJeito&&!d.estiloForcado&&(d.estiloLido==='pre'||d.estiloLido==='post')) E.aprendido.estilo[d.estiloLido]++;
  let l=d.listaId&&lista(d.listaId); if(!l) l=criarLista(null);
  for(const it of its){ const sec=it.sec||'Outros'; const ex=l.itens.find(x=>x.key===it.key&&(x.unit||'')===(it.unit||'')&&x.est==='falta');
    if(ex){ if(it.qty!=null||ex.qty!=null) ex.qty=(ex.qty??1)+(it.qty??1); continue; }
    l.itens.push({id:uid(),name:it.name,key:it.key,qty:it.qty,unit:it.unit,sec,est:'falta'}); }
  E.rascunho=null; salvar(); filtro='faltam'; ir('#/lista/'+l.id); toast(`${its.length} ${its.length===1?'item adicionado':'itens adicionados'}`);
}

/* ---------- Excel / CSV / TXT ---------- */
function carregarScript(src){ return new Promise((ok,erro)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=erro; document.head.appendChild(s); }); }
async function lerArquivo(f,listaId){
  const nome=f.name.toLowerCase();
  try{
    if(/\.txt$/.test(nome)){ const t=await f.text(); return abrirConferencia(t,listaId); }
    if(!window.XLSX) await carregarScript('vendor/xlsx.mini.min.js');
    const wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:'array'});
    const ws=wb.Sheets[wb.SheetNames[0]]; const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false}).filter(r=>r.some(c=>String(c).trim()));
    const linhas=linhasDaPlanilha(rows);
    if(!linhas.length) return toast('Não encontrei itens nessa planilha.');
    abrirConferencia(linhas.map(l=>l.texto).join('\n'),listaId,linhas);
  }catch(e){ console.warn('arquivo',e); toast('Não consegui abrir esse arquivo.'); }
}
function linhasDaPlanilha(rows){
  const n=c=>R.norm(String(c)).trim();
  let hi=-1, cN=-1, cQ=-1, cU=-1, cS=-1;
  for(let r=0;r<Math.min(rows.length,5)&&hi<0;r++){ rows[r].forEach((c,i)=>{ const t=n(c);
    if(cN<0&&/^(produto|produtos|item|itens|descricao|nome|mercadoria)/.test(t)) cN=i;
    else if(cQ<0&&/^(qtd|qtde|quant|qde|qt)/.test(t)) cQ=i;
    else if(cU<0&&/^(unid|un$|und|medida)/.test(t)) cU=i;
    else if(cS<0&&/^(categoria|secao|setor|corredor|tipo|grupo)/.test(t)) cS=i; }); if(cN>=0) hi=r; }
  if(hi<0){ cN=0; cQ=rows[0]&&rows[0].length>1?1:-1; }
  const out=[];
  for(const r of rows.slice(hi+1)){ const nm=String(r[cN]??'').trim(); if(!nm) continue;
    const qs=cQ>=0?String(r[cQ]??'').trim():''; const m=qs.match(/^(\d+(?:[.,]\d+)?)\s*([a-zA-Zç]*)/); const qtd=m?+m[1].replace(',','.'):null;
    let unid=(cU>=0?String(r[cU]??'').trim():'')||(m&&m[2])||''; unid=normUnid(unid);
    let sec=''; if(cS>=0){ const sv=n(r[cS]); sec=SECOES.find(s=>{ const k=R.norm(s); return sv&&(k.includes(sv)||sv.includes(k.split(' ')[0])); })||''; }
    out.push({texto:nm,qtd,unid,sec}); }
  return out;
}
function normUnid(u){ const t=R.norm(u||'').trim(); const m={kg:'kg',quilo:'kg',kilo:'kg',g:'g',gr:'g',grama:'g',l:'L',lt:'L',litro:'L',ml:'ml',un:'un',und:'un',unid:'un',unidade:'un',pct:'pct',pacote:'pct',cx:'cx',caixa:'cx',lata:'lata',dz:'dz',duzia:'dz',fardo:'fardo',garrafa:'garrafa'};
  for(const [k,v] of Object.entries(m)) if(t===k||t===k+'s') return v; return null; }

/* ---------- meu caminho ---------- */
function telaCaminho(deLista){
  const l=lista(deLista);
  app.innerHTML=`<div class="tela">
  ${l?topoPagina('Meu caminho',l.nome.length>14?'Lista':l.nome):'<div class="cab"><h1>Meu caminho</h1></div>'}
  <p class="nota" style="margin:0 4px 14px">Arraste pela alça para pôr as seções na ordem em que você passa no mercado. Pode mudar quando quiser; as listas acompanham na hora.</p>
  <div class="rotas" id="rotas">${E.caminho.map((s,i)=>`<div class="rota" data-s="${esc(s)}"><span class="n">${i+1}</span><span class="t">${esc(s)}</span><button data-up aria-label="Subir ${esc(s)}">${ic('arrow-up',20)}</button><span class="alca" aria-label="Arrastar ${esc(s)}">${ic('grip-vertical',22)}</span></div>`).join('')}</div>
  <button class="btn largo" id="padrao" style="margin-top:14px">${ic('rotate-ccw',18)}Voltar à ordem padrão</button>
  </div>${l?'':nav('caminho')}`;
  if(l) $('#voltar').onclick=()=>ir('#/lista/'+l.id);
  $('#padrao').onclick=()=>{ E.caminho=SECOES.slice(); salvar(); render(); toast('Ordem padrão'); };
  const box=$('#rotas');
  const gravar=()=>{ E.caminho=[...box.children].map(c=>c.dataset.s); [...box.children].forEach((c,i)=>c.querySelector('.n').textContent=i+1); salvar(); };
  box.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{ const row=b.closest('.rota'); if(row.previousElementSibling){ box.insertBefore(row,row.previousElementSibling); gravar(); } });
  box.querySelectorAll('.alca').forEach(h=>{ h.onpointerdown=e=>{ e.preventDefault(); const row=h.closest('.rota'); row.classList.add('arrastando'); h.setPointerCapture(e.pointerId);
    h.onpointermove=ev=>{ const alvo=[...box.children].find(c=>{ if(c===row) return false; const r=c.getBoundingClientRect(); return ev.clientY>r.top&&ev.clientY<r.bottom; });
      if(!alvo) return; const kids=[...box.children]; // move a linha vizinha, não a arrastada (mover a arrastada solta o dedo)
      const r=alvo.getBoundingClientRect();
      if(kids.indexOf(alvo)<kids.indexOf(row)){ if(ev.clientY<r.top+r.height/2){ let n=row.previousElementSibling; while(n){ const pv=n.previousElementSibling; const fim=n===alvo; box.insertBefore(n,row.nextSibling); if(fim) break; n=pv; } } }
      else if(ev.clientY>r.top+r.height/2){ let n=row.nextElementSibling; while(n){ const nx=n.nextElementSibling; const fim=n===alvo; box.insertBefore(n,row); if(fim) break; n=nx; } } };
    h.onpointerup=h.onpointercancel=()=>{ row.classList.remove('arrastando'); h.onpointermove=null; gravar(); }; }; });
}

/* ---------- ajustes ---------- */
let verCopias=false;
function telaAjustes(){
  const nfr=Object.keys(E.aprendido.frases).length, st=E.aprendido.estilo, je=estiloAprendido(), c=E.config;
  const copias=lerCopias();
  const ult=c.ultimoBackup;
  app.innerHTML=`<div class="tela">
  <div class="cab"><h1>Ajustes</h1></div>
  <div class="cartao">
    <h2>Leitura das listas</h2><p class="desc">O que o app já aprendeu com você.</p>
    <button class="opcao" id="a-cam">${ic('route')}<span>Meu caminho no mercado</span>${ic('chevron-right',20)}</button>
    <button class="opcao" id="a-pal">${ic('file-text')}<span>Palavras aprendidas</span><span class="x">${nfr}</span></button>
    <button class="opcao" id="a-jeito">${ic('pencil')}<span>Jeito de escrever a quantidade</span><span class="x">${je?(je==='pre'?'antes':'depois'):'ainda não sei'}</span></button>
  </div>
  <div class="cartao">
    <h2>Backup</h2>
    <p class="desc">${ult?`Último backup: ${esc(dataHora(ult))} (há ${diasDesde(ult)} ${diasDesde(ult)===1?'dia':'dias'}).`:'Você ainda não salvou nenhum backup.'} As listas ficam só neste iPhone: se apagar o ícone da Tela de Início, elas somem junto.</p>
    <div class="pilha">
      <button class="btn prim largo" id="a-bk">${ic('download',20)}Salvar backup</button>
      <button class="btn largo" id="a-rs">${ic('upload',20)}Restaurar de um arquivo</button>
      <button class="btn largo" id="a-csv">${ic('file-spreadsheet',20)}Exportar planilha das listas</button>
    </div>
    <div id="bk-msg" class="msg-ok" hidden></div>
    <input type="file" id="a-arq" accept=".json,application/json" hidden>
    <div class="campo-linha" style="margin-top:12px"><label for="a-dias">Avisar quando o backup passar de</label><select id="a-dias">${[3,7,14,30].map(d=>`<option value="${d}" ${+c.avisoBackupDias===d?'selected':''}>${d} dias</option>`).join('')}</select></div>
    <label class="campo-linha"><span>Manter o aviso até eu salvar o backup</span><input type="checkbox" id="a-fixo" ${c.avisoBackupFixo?'checked':''}></label>
  </div>
  <div class="cartao">
    <h2>Cópias automáticas</h2>
    <p class="desc">Ficam neste aparelho: uma por dia (as 14 últimas) e uma antes de restaurar ou de atualizar o app. Não substituem o backup, porque somem se o ícone for apagado.</p>
    <button class="btn largo" id="a-vc">${ic('history',20)}${verCopias?'Ocultar cópias':`Ver cópias (${copias.length})`}</button>
    ${verCopias?`<div style="margin-top:8px">${copias.length?copias.map(cp=>{ const k=contagens(cp.dados); return `<div class="copia"><div><b>${esc(MOTIVO[cp.motivo]||cp.motivo)}</b><small>${esc(dataHora(cp.quando))} · ${k.listas} ${k.listas===1?'lista':'listas'}, ${k.itens} itens</small></div><button class="btn peq" data-copia="${cp.id}">Restaurar</button></div>`; }).join(''):'<p class="nota" style="padding:8px 0">Nenhuma cópia ainda.</p>'}</div>`:''}
  </div>
  <div class="cartao">
    <div class="versao"><div><h2>Grocery Tracker</h2><p class="desc" style="margin:2px 0 0">Versão ${VERSAO}</p></div><button class="btn peq" id="a-upd">${ic('refresh-cw',16)}Procurar atualização</button></div>
    <div id="upd-msg" class="msg-ok" hidden></div>
    <p class="nota" style="margin-top:12px">Base de produtos: <span id="base-n">${baseInfo?baseInfo.n.toLocaleString('pt-BR')+' produtos vendidos no Brasil':'carregando…'}</span>, de <a href="https://br.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, Open Products Facts, Open Beauty Facts e Open Pet Food Facts, sob a licença <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">Open Database License (ODbL)</a>. O app guarda só nome, marca e seção. Ícones: Lucide (ISC).</p>
  </div>
  </div>${nav('ajustes')}`;
  const msg=(id,t,erro)=>{ const m=$(id); m.hidden=false; m.className=erro?'msg-erro':'msg-ok'; m.textContent=t; };
  $('#a-cam').onclick=()=>ir('#/caminho');
  $('#a-pal').onclick=()=>{ const fr=Object.entries(E.aprendido.frases).sort();
    folha('Palavras aprendidas',fr.length?`<div class="cartao" style="padding:4px 12px">${fr.map(([k,s])=>`<div class="ign"><span>${esc(k)} <small style="color:var(--texto3)">→ ${esc(s)}</small></span><button class="btn peq perigo" data-k="${esc(k)}">Esquecer</button></div>`).join('')}</div>`:'<p class="nota">Ainda nenhuma. Quando você escolhe a seção de um produto novo, ele aparece aqui.</p>',s=>{
      s.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ delete E.aprendido.frases[b.dataset.k]; salvar(); b.closest('.ign').remove(); toast('Esquecida. Vale a partir da próxima abertura do app.'); }); }); };
  $('#a-jeito').onclick=()=>folha('Quantidade antes ou depois?',`<p class="nota">Quando a mensagem não deixa claro, o app usa o seu jeito e pede um toque para confirmar. Contagem até agora: antes ${st.pre}, depois ${st.post}.</p>
    <button class="opcao" data-j="pre"><span>Antes do item (2kg arroz)</span>${je==='pre'?ic('check'):''}</button><button class="opcao" data-j="post"><span>Depois do item (arroz 2kg)</span>${je==='post'?ic('check'):''}</button>`,s=>{
    s.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{ const j=b.dataset.j; E.aprendido.estilo={pre:j==='pre'?3:0,post:j==='post'?3:0}; salvar(); render(); }); });
  $('#a-bk').onclick=async()=>{ if(await salvarBackup()){ render(); msg('#bk-msg','Backup enviado. Confira no app Arquivos se ele foi salvo.'); } };
  $('#a-csv').onclick=async()=>{ if(await exportarPlanilha()) msg('#bk-msg','Planilha enviada.'); };
  $('#a-rs').onclick=()=>$('#a-arq').click();
  $('#a-arq').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return;
    let o; try{ o=JSON.parse(await f.text()); }catch(_){ return msg('#bk-msg','Esse arquivo não é um backup do Grocery Tracker.',true); }
    const v=await validarBackup(o); if(!v.ok) return msg('#bk-msg','Este arquivo não passou na verificação: '+v.erro,true);
    confirmarRestauracao(v,'do arquivo'); };
  $('#a-dias').onchange=e=>{ c.avisoBackupDias=+e.target.value; salvar(); };
  $('#a-fixo').onchange=e=>{ c.avisoBackupFixo=e.target.checked; salvar(); };
  $('#a-vc').onclick=()=>{ verCopias=!verCopias; const y=window.scrollY; render(); window.scrollTo(0,y); };
  app.querySelectorAll('[data-copia]').forEach(b=>b.onclick=()=>{ const cp=lerCopias().find(x=>x.id===b.dataset.copia); if(cp) confirmarRestauracao({ok:true,dados:cp.dados,criadoEm:cp.quando,versaoApp:cp.versaoApp},'da cópia automática'); });
  $('#a-upd').onclick=()=>procurarAtualizacao(t=>msg('#upd-msg',t));
  if(!baseInfo) baseOk.then(()=>{ const e=$('#base-n'); if(e&&baseInfo) e.textContent=baseInfo.n.toLocaleString('pt-BR')+' produtos vendidos no Brasil'; });
}

/* ---------- funcionar sem internet e atualizar ---------- */
let swReg=null, esperando=null, pediu=false;
function mostrarFaixaAtualizacao(){
  if(!esperando||$('#faixa-att')) return;
  const t=app.querySelector('.tela'); if(!t) return;
  t.insertAdjacentHTML('afterbegin',`<div class="faixa escura" id="faixa-att" role="status"><div><b>Nova versão disponível</b><small>Suas listas continuam salvas. Uma cópia é guardada antes.</small></div><button id="att">Atualizar</button></div>`);
  $('#att').onclick=aplicarAtualizacao;
}
function aplicarAtualizacao(){
  guardarCopia('antes-atualizar');
  pediu=true; const b=$('#att'); if(b){ b.textContent='Atualizando…'; b.disabled=true; }
  if(esperando) esperando.postMessage('atualizar');
  setTimeout(()=>location.reload(),5000);
}
function pegarEsperando(w){ esperando=w; mostrarFaixaAtualizacao(); }
async function procurarAtualizacao(dizer){
  dizer('Verificando…');
  if(!swReg) return dizer('Não foi possível verificar agora (sem internet?).');
  try{
    await swReg.update();
    const w=swReg.installing;
    if(w) await new Promise(ok=>{ const f=()=>{ if(w.state!=='installing') ok(); }; w.addEventListener('statechange',f); setTimeout(ok,20000); });
    if(swReg.waiting&&navigator.serviceWorker.controller){ pegarEsperando(swReg.waiting); dizer('Nova versão encontrada. Toque em Atualizar no aviso lá em cima.'); window.scrollTo(0,0); }
    else dizer('Você já está na versão mais recente.');
  }catch(e){ dizer('Não foi possível verificar agora (sem internet?).'); }
}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  navigator.serviceWorker.register('sw.js').then(reg=>{
    swReg=reg;
    if(reg.waiting&&navigator.serviceWorker.controller) pegarEsperando(reg.waiting);
    reg.addEventListener('updatefound',()=>{ const w=reg.installing; if(!w) return; w.addEventListener('statechange',()=>{ if(w.state==='installed'&&navigator.serviceWorker.controller) pegarEsperando(w); }); });
  }).catch(()=>{});
  // procura versão nova sempre que você volta para o app, e de meia em meia hora com ele aberto
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&swReg) swReg.update().catch(()=>{}); });
  setInterval(()=>{ if(document.visibilityState==='visible'&&swReg) swReg.update().catch(()=>{}); },30*60000);
  let recarregou=false; navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(pediu&&!recarregou){ recarregou=true; location.reload(); } });
}
window.__gt={E:()=>E,R,salvar,render,lerArquivo,linhasDaPlanilha,abrirConferencia,baseOk,montarBackup,validarBackup,lerCopias,guardarCopia,precisaAvisarBackup,VERSAO};
render();
// se os ícones não vieram (página guardada antes da atualização), busca e desenha de novo
if(!self.ICONES){ const sc=document.createElement('script'); sc.src='js/icones.js?v=4'; sc.onload=()=>render(); document.head.appendChild(sc); }
try{ const m=sessionStorage.getItem('gt:msg'); if(m){ sessionStorage.removeItem('gt:msg'); toast(m); } }catch(e){}
})();
