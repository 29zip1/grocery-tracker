// Grocery Tracker: leitura de listas (texto do WhatsApp, texto corrido, linhas de planilha).
// Funciona no navegador e no Node (para os testes).
(function(root){
function createReader(){
"use strict";
const SEC = {
 'Hortifrúti':'uva verde alface tomate cebola alho batata batata doce cenoura beterraba abobrinha abobora chuchu pepino pimentao repolho couve brocolis couve flor espinafre rucula agriao cheiro verde coentro cebolinha salsinha hortela manjericao banana maca laranja limao mamao melancia melao abacaxi uva manga pera morango abacate goiaba maracuja tangerina kiwi mandioca macaxeira inhame gengibre milho verde quiabo vagem jilo maxixe batata inglesa ovo',
 'Padaria':'pao pao frances pao de forma pao de queijo pao integral bisnaguinha bolo torrada rosca croissant sonho',
 'Açougue':'linguica toscana carne carne moida frango peito de frango coxa de frango sobrecoxa file de frango asa de frango linguica linguica calabresa bacon costela picanha alcatra patinho acem musculo contra file file mignon maminha fraldinha cupim figado peixe tilapia sardinha salmao bisteca lombo pernil carne de sol charque hamburguer salsicha',
 'Frios e laticínios':'leite leite integral leite desnatado leite semidesnatado leite em po queijo queijo mussarela queijo prato queijo coalho queijo minas queijo parmesao mussarela parmesao presunto peito de peru mortadela salame requeijao manteiga margarina iogurte iogurte natural creme de leite leite condensado nata coalhada doce de leite bebida lactea ricota cream cheese',
 'Mercearia':'uva passa feijao de arranca feijao de corda bolacha agua e sal biscoito agua e sal biscoito maizena filtro de cafe filtro de papel milho de pipoca massa de bolo mistura para bolo fermento para bolo essencia de baunilha essencia cacau cacau em po extrato aveia em flocos panetone chocotone arroz arroz integral feijao feijao carioca feijao preto feijao verde macarrao lasanha farinha farinha panko panko farinha de trigo farinha de mandioca farofa fuba flocao cuscuz tapioca acucar acucar mascavo sal cafe cafe em po cha achocolatado oleo azeite vinagre molho de tomate extrato de tomate catchup ketchup maionese mostarda milho ervilha seleta atum sardinha em lata biscoito bolacha biscoito recheado cream cracker aveia granola cereal fermento fermento biologico gelatina pudim leite de coco coco ralado amendoim castanha pipoca tempero caldo colorau pimenta do reino oregano cominho mel geleia doce goiabada chocolate barra de chocolate bombom pao de mel lentilha grao de bico canjica',
 'Bebidas':'agua agua mineral agua com gas refrigerante coca cola guarana suco suco de caixa cerveja vinho energetico cha gelado isotonico',
 'Congelados':'pizza lasanha congelada sorvete nuggets batata frita congelada polpa polpa de fruta empanado pao de queijo congelado hamburguer congelado',
 'Limpeza':'balde detergente sabao sabao em po sabao liquido sabao em barra amaciante agua sanitaria desinfetante limpador multiuso alcool alcool em gel lustra moveis esponja esponja de aco bom bril palha de aco saco de lixo pano de chao pano de prato vassoura rodo cloro tira manchas limpa vidro pinho sol inseticida flanela luva odorizador bom ar pedra sanitaria',
 'Higiene':'roll on creme de pele papel higienico sabonete sabonete liquido shampoo condicionador creme dental pasta de dente escova de dente fio dental desodorante absorvente fralda lenco umedecido cotonete algodao aparelho de barbear barbeador creme de barbear protetor solar hidratante enxaguante bucal',
 'Pet':'racao areia de gato petisco',
 'Outros':'lampada pilha vela fosforo isqueiro guardanapo papel toalha papel aluminio filme pvc copo descartavel prato descartavel carvao'
};
// produtos de várias palavras precisam vir como frases; montamos a partir de listas conhecidas
const MULTI = `linguica toscana|feijao de arranca|feijao de corda|uva verde|uva passa|roll on|creme de pele|bolacha agua e sal|biscoito agua e sal|biscoito maizena|filtro de cafe|filtro de papel|milho de pipoca|massa de bolo|mistura para bolo|fermento para bolo|essencia de baunilha|cacau em po|aveia em flocos|batata doce|couve flor|cheiro verde|milho verde|batata inglesa|pao frances|pao de forma|pao de queijo|pao integral|carne moida|peito de frango|coxa de frango|file de frango|asa de frango|linguica calabresa|contra file|file mignon|carne de sol|leite integral|leite desnatado|leite semidesnatado|leite em po|queijo mussarela|queijo prato|queijo coalho|queijo minas|queijo parmesao|peito de peru|iogurte natural|creme de leite|leite condensado|doce de leite|bebida lactea|cream cheese|arroz integral|feijao carioca|feijao preto|feijao verde|farinha panko|farinha de trigo|farinha de mandioca|acucar mascavo|cafe em po|molho de tomate|extrato de tomate|sardinha em lata|biscoito recheado|cream cracker|fermento biologico|leite de coco|coco ralado|pimenta do reino|barra de chocolate|pao de mel|grao de bico|agua mineral|agua com gas|coca cola|suco de caixa|cha gelado|lasanha congelada|batata frita congelada|polpa de fruta|pao de queijo congelado|hamburguer congelado|sabao em po|sabao liquido|sabao em barra|agua sanitaria|limpador multiuso|alcool em gel|lustra moveis|esponja de aco|bom bril|palha de aco|saco de lixo|pano de chao|pano de prato|tira manchas|limpa vidro|pinho sol|bom ar|pedra sanitaria|papel higienico|sabonete liquido|creme dental|pasta de dente|escova de dente|fio dental|lenco umedecido|aparelho de barbear|creme de barbear|protetor solar|enxaguante bucal|areia de gato|papel toalha|papel aluminio|filme pvc|copo descartavel|prato descartavel`.split('|');
const BRAND = {omo:['sabão em pó','Limpeza'],ype:['detergente','Limpeza'],veja:['Veja (limpador)','Limpeza'],nescau:['achocolatado','Mercearia'],ninho:['leite em pó','Frios e laticínios'],colgate:['creme dental','Higiene'],qboa:['água sanitária','Limpeza'],candida:['água sanitária','Limpeza'],miojo:['macarrão instantâneo','Mercearia'],knorr:['caldo','Mercearia'],sucrilhos:['cereal','Mercearia'],baygon:['inseticida','Limpeza'],lysoform:['desinfetante','Limpeza'],bombril:['bom bril','Limpeza'],coca:['coca cola','Bebidas']};
const MOD = new Set('integral desnatado desnatada semidesnatado zero light diet grande grandes pequeno pequena medio media branco branca preto preta vermelho vermelha verde maduro madura maduras natural moido moida ralado ralada fatiado fatiada congelado congelada fresco fresca tradicional sem lactose extra virgem parboilizado agulhinha liquido neutro limao lavanda refil fino finos fina finas grosso espaguete spaghetti talharim penne parafuso instantaneo caseiro caseira organico organica nanica prata pera morango chocolate baunilha morena'.split(' '));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const PH = new Map(); const WORDS = new Set();
for (const [sec, txt] of Object.entries(SEC)) {
  const multi = MULTI.filter(m => (' '+txt+' ').includes(' '+m+' '));
  let rest = ' '+txt+' '; multi.forEach(m => rest = rest.split(' '+m+' ').join(' '));
  for (const p of [...multi, ...rest.split(' ').filter(Boolean)]) { if(!PH.has(p)) PH.set(p, sec); p.split(' ').forEach(w=>WORDS.add(w)); }
}
for (const b of Object.keys(BRAND)) WORDS.add(b);
let FUZW = new Set(WORDS);
const PH2=new Map(); for(const [k,v] of PH){const kk=k.split(' ').filter(w=>!['de','do','da','em','com'].includes(w)).join(' '); if(kk!==k&&!PH.has(kk)) PH2.set(kk,k);}
const NUMW = {um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,quinze:15,vinte:20,meia:.5,meio:.5};
const UNIT = {kg:'kg',kilo:'kg',kilos:'kg',quilo:'kg',quilos:'kg',k:'kg',g:'g',gr:'g',grs:'g',grama:'g',gramas:'g',l:'L',lt:'L',lts:'L',litro:'L',litros:'L',ml:'ml',un:'un',und:'un',unid:'un',unidade:'un',unidades:'un',pct:'pct',pcts:'pct',pc:'pct',pacote:'pct',pacotes:'pct',pacotinho:'pct',cx:'cx',caixa:'cx',caixas:'cx',caixinha:'cx',caixinhas:'cx',lata:'lata',latas:'lata',garrafa:'garrafa',garrafas:'garrafa',fardo:'fardo',fardos:'fardo',duzia:'dz',duzias:'dz',dz:'dz',maco:'maço',macos:'maço',bandeja:'bandeja',bandejas:'bandeja',saco:'saco',sacos:'saco',pote:'pote',potes:'pote',vidro:'vidro',vidros:'vidro',rolo:'rolo',rolos:'rolo',cacho:'cacho',cachos:'cacho',tablete:'tablete',sache:'sachê',saches:'sachê',penca:'cacho'};
const SKIP = new Set('leve traga traz compre pega pegue busca lembra lembrar precisa precisamos falta faltou faltando acabou cada de do da dos das e com pra para o a os as tb tambem mais traz trazer comprar compra pegar pega ver favor por amor oi ola ai ah nao esquece esquecer esqueca lembre pode consegue passa passar quero queria preciso tem tiver se'.split(' '));
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
const FUZ = new Map();
function canon(t){
  if (WORDS.has(t)||MOD.has(t)) return t;
  const v=[t.replace(/oes$/,'ao'),t.replace(/aes$/,'ao'),t.replace(/ns$/,'m'),t.replace(/is$/,'l'),t.replace(/s$/,''),t.replace(/es$/,'')];
  for (const x of v) if (WORDS.has(x)||MOD.has(x)) return x;
  if (t.length>=5){ if(FUZ.has(t)) return FUZ.get(t); let best=null,bd=9;
    for (const w of FUZW){ if(Math.abs(w.length-t.length)>2||w.length<4)continue; const d=lev(t,w); if(d<bd){bd=d;best=w} }
    const ok = best && (bd===1 || (bd===2 && t.length>=8)); FUZ.set(t, ok?best:t); return ok?best:t; }
  return t;
}
const STRIP_WA = /^\s*\[?\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\]?\s*(?:-\s*)?[^:\n]{1,40}?:\s/;
const NUMB=[]; // marcas que começam com número (ex.: 3 Corações)
function tokenize(chunk){
  let s = norm(chunk); for(const [re,ph] of NUMB) s=s.replace(re,ph);
  s = s.replace(/(\d)\s*[,.]\s*(\d)/g,'$1.$2').replace(/(\d)\s*\/\s*(\d)/g,'$1/$2');
  s = s.replace(/[^a-z0-9./% ]+/g,' ').replace(/(\d)(?=[a-z])/g,'$1 ').replace(/(?<=\b(?:x))(?=\d)/g,'');
  const raw = s.split(/\s+/).filter(Boolean), out=[];
  for (let i=0;i<raw.length;i++){
    let t=raw[i].replace(/^\.+|\.+$/g,''); if(!t) continue;
    let m;
    if (/^\d+(\.\d+)?%$/.test(t)) { out.push({k:'pc',t}); continue; }
    if ((m=t.match(/^x(\d+)$/))) { out.push({k:'q',n:+m[1],post:1}); continue; }
    if (t==='x' && /^\d/.test(raw[i+1]||'')) { out.push({k:'q',n:parseFloat(raw[++i]),post:1}); continue; }
    if ((m=t.match(/^(\d+)\/(\d+)$/))) { out.push({k:'q',n:m[1]/m[2]}); continue; }
    if (/^\d+(\.\d+)?$/.test(t)) { if(raw[i+1]==='x'){i++; out.push({k:'q',n:parseFloat(t),xpre:1}); continue;} out.push({k:'q',n:parseFloat(t)}); continue; }
    if (t in NUMW && !(t==='uma'&&false)) { // "meia duzia"
      if ((t==='meia'||t==='meio') && /^(duzia|kg|quilo|kilo|litro|dz)$/.test(raw[i+1]||'')) { out.push({k:'q',n:.5}); continue; }
      if (t==='meia'||t==='meio') { out.push({k:'w',t}); continue; }
      out.push({k:'q',n:NUMW[t]}); continue; }
    if (t in UNIT) { out.push({k:'u',u:UNIT[t],t}); continue; }
    if (SKIP.has(t)) { out.push({k:'s',t}); continue; }
    out.push({k:'w',t:canon(t),raw:t});
  }
  return out;
}
// junta palavras em produtos por correspondência mais longa
let CFG={};
const BRS={
camil:['arroz','Mercearia'],'tio joao':['arroz','Mercearia'],'prato fino':['arroz','Mercearia'],kicaldo:['feijao','Mercearia'],
pilao:['cafe','Mercearia'],'3 coracoes':['cafe','Mercearia'],melitta:['cafe','Mercearia'],'santa clara':['cafe','Mercearia'],'cafe do ponto':['cafe','Mercearia'],
uniao:['acucar','Mercearia'],'da barra':['acucar','Mercearia'],caravelas:['acucar','Mercearia'],
italac:['leite','Frios e laticínios'],piracanjuba:['leite','Frios e laticínios'],parmalat:['leite','Frios e laticínios'],'ninho':['leite em po','Frios e laticínios'],
qualy:['margarina','Frios e laticínios'],doriana:['margarina','Frios e laticínios'],becel:['margarina','Frios e laticínios'],
danone:['iogurte','Frios e laticínios'],batavo:['iogurte','Frios e laticínios'],vigor:['','Frios e laticínios'],tirolez:['queijo','Frios e laticínios'],polenghi:['queijo','Frios e laticínios'],
sadia:['','Açougue'],perdigao:['','Açougue'],seara:['','Açougue'],aurora:['','Açougue'],friboi:['carne','Açougue'],swift:['','Congelados'],
toddy:['achocolatado','Mercearia'],nescau:['achocolatado','Mercearia'],nescafe:['cafe soluvel','Mercearia'],
piraque:['biscoito','Mercearia'],marilan:['biscoito','Mercearia'],bauducco:['','Mercearia'],trakinas:['biscoito','Mercearia'],passatempo:['biscoito','Mercearia'],
adria:['macarrao','Mercearia'],renata:['macarrao','Mercearia'],barilla:['macarrao','Mercearia'],'dona benta':['farinha de trigo','Mercearia'],'sol':['','Mercearia'],
liza:['oleo','Mercearia'],soya:['oleo','Mercearia'],gallo:['azeite','Mercearia'],andorinha:['azeite','Mercearia'],
quero:['','Mercearia'],fugini:['','Mercearia'],heinz:['ketchup','Mercearia'],hellmanns:['maionese','Mercearia'],
'coca':['coca cola','Bebidas'],'guarana antarctica':['guarana','Bebidas'],skol:['cerveja','Bebidas'],brahma:['cerveja','Bebidas'],heineken:['cerveja','Bebidas'],
'del valle':['suco','Bebidas'],crystal:['agua mineral','Bebidas'],
omo:['sabao em po','Limpeza'],brilhante:['sabao em po','Limpeza'],ariel:['sabao em po','Limpeza'],ype:['detergente','Limpeza'],limpol:['detergente','Limpeza'],
comfort:['amaciante','Limpeza'],downy:['amaciante','Limpeza'],'mon bijou':['amaciante','Limpeza'],veja:['limpador','Limpeza'],'pinho sol':['desinfetante','Limpeza'],
'veja':['limpador','Limpeza'],qboa:['agua sanitaria','Limpeza'],quiboa:['agua sanitaria','Limpeza'],candida:['agua sanitaria','Limpeza'],bombril:['bom bril','Limpeza'],'scotch brite':['esponja','Limpeza'],
colgate:['creme dental','Higiene'],sorriso:['creme dental','Higiene'],'oral b':['escova de dente','Higiene'],neve:['papel higienico','Higiene'],personal:['papel higienico','Higiene'],
dove:['','Higiene'],lux:['sabonete','Higiene'],protex:['sabonete','Higiene'],rexona:['desodorante','Higiene'],seda:['shampoo','Higiene'],pantene:['shampoo','Higiene'],
pampers:['fralda','Higiene'],huggies:['fralda','Higiene'],always:['absorvente','Higiene'],intimus:['absorvente','Higiene'],
whiskas:['racao','Pet'],pedigree:['racao','Pet'],
// marcas que também são palavras comuns
dia:['',''],leve:['',''],casa:['',''],ouro:['',''],real:['',''],nobre:['',''],natural:['',''],primor:['',''],pura:['',''],vitoria:['',''],
qualita:['',''],'bom preco':['',''],'mae terra':['',''],'fazenda':['',''],'campo':['',''],'boa':['',''],'pao de acucar':['','']
};
const BR=new Map(Object.entries(BRS).map(([k,v])=>[norm(k),v]));
const BRW=new Set(); for(const k of BR.keys()) k.split(' ').forEach(w=>BRW.add(w));
const ACC={"moida": "moída", "sabao": "sabão", "po": "pó", "feijao": "feijão", "macarrao": "macarrão", "acucar": "açúcar", "cafe": "café", "oleo": "óleo", "pao": "pão", "paes": "pães", "frances": "francês", "limao": "limão", "mamao": "mamão", "melao": "melão", "maca": "maçã", "maracuja": "maracujá", "abobora": "abóbora", "pimentao": "pimentão", "brocolis": "brócolis", "rucula": "rúcula", "agriao": "agrião", "hortela": "hortelã", "manjericao": "manjericão", "jilo": "jiló", "linguica": "linguiça", "acem": "acém", "musculo": "músculo", "file": "filé", "figado": "fígado", "salmao": "salmão", "tilapia": "tilápia", "hamburguer": "hambúrguer", "requeijao": "requeijão", "parmesao": "parmesão", "essencia": "essência", "fuba": "fubá", "flocao": "flocão", "cha": "chá", "agua": "água", "guarana": "guaraná", "energetico": "energético", "isotonico": "isotônico", "sanitaria": "sanitária", "alcool": "álcool", "moveis": "móveis", "aco": "aço", "chao": "chão", "higienico": "higiênico", "lenco": "lenço", "racao": "ração", "fosforo": "fósforo", "aluminio": "alumínio", "descartavel": "descartável", "carvao": "carvão", "grao": "grão", "oregano": "orégano", "lactea": "láctea", "pure": "purê", "acai": "açaí", "pacoca": "paçoca", "maco": "maço", "lampada": "lâmpada", "saude": "saúde", "pessego": "pêssego", "liquido": "líquido", "rapido": "rápido", "organico": "orgânico", "organica": "orgânica", "algodao": "algodão"};
const BRD=new Map();
function pretty(n){ const ws=n.split(' ').map(w=>ACC[w]||w).join(' '); return ws.charAt(0).toUpperCase()+ws.slice(1); }
const CONN=new Set(['de','do','da','em','com','para']);
const FLAV=new Set('chocolate morango baunilha coco laranja uva limao milho abacaxi maracuja goiaba banana leite'.split(' '));
const FLAVHEAD=new Set('bolo suco geleia doce pao sorvete iogurte biscoito bolacha torta polpa refresco cha molho creme pizza salgadinho farinha oleo queijo pudim mousse picole bala tempero sopa macarrao massa'.split(' '));
const PACK=new Set(['cx','garrafa','lata','saco','pct','pote','vidro']);
function group(toks){
  const ev=[]; let i=0;
  while(i<toks.length){
    const x=toks[i];
    if(x.k==='q'||(x.k!=='w'&&x.k!=='pc'&&!(x.k==='u'||x.k==='s'))){ ev.push(x); i++; continue; }
    // frase de 2+ palavras (palavras, unidades como "saco" e conectivos como "de")
    let name=null, len=0;
    if(x.k==='w'||x.k==='u'){
      for(let L=6;L>=2;L--){ if(i+L>toks.length) continue; const seg=toks.slice(i,i+L); if(seg.some(y=>y.k==='q')) continue;
        const ws=seg.map(y=>y.t); const p=ws.join(' ');
        if(PH.has(p)){name=p;len=L;break}
        const p2=ws.filter(w=>!CONN.has(w)).join(' '); if(!CONN.has(ws[L-1]) && PH2.has(p2)){name=PH2.get(p2);len=L;break} }
    }
    if(name){ ev.push({k:'p',name,sec:PH.get(name),mods:[],a:i,b:i+len}); i+=len; continue; }
    if(x.k==='pc'){ const lp=ev[ev.length-1]; if(lp&&lp.k==='p'){lp.mods.push(x.t); lp.b=i+1;} i++; continue; }
    if(CFG.brands && (x.k==='w'||x.k==='u')){ let hit=null,hl=0; for(let L=3;L>=1;L--){ if(i+L>toks.length) continue; const seg=toks.slice(i,i+L); if(seg.some(y=>y.k==='q'||y.k==='pc')) continue; const p=seg.map(y=>y.raw||y.t).join(' '); if(BR.has(p)&&!(L===1&&PH.has(x.t))){ const v=BR.get(p), lp=ev[ev.length-1]; if(CFG.brands!=='naive'&&!v[0]&&!v[1]&&!(lp&&lp.k==='p'&&lp.b===i&&!lp.br)) continue; hit=p;hl=L;break} }
      if(hit){ ev.push({k:'b',name:hit,v:BR.get(hit),a:i,b:i+hl}); i+=hl; continue; } }
    if(x.k!=='w'){ ev.push(x); i++; continue; }
    const last=ev[ev.length-1], adj=last&&last.k==='p'&&last.b===i;
    { // "de chocolate" (sabor) e "de caixa integral" (embalagem + tipo)
      let lp=null, gap=[]; for(let z=ev.length-1;z>=0;z--){ if(ev[z].k==='p'){lp=ev[z];break} gap.unshift(ev[z]); }
      const gapOk = lp && !lp.unknown && gap.length>0 && gap.length<=2 && gap.every(g=>(g.k==='s'&&CONN.has(g.t))||(g.k==='u'&&PACK.has(g.u)));
      if(gapOk && ((gap.length===1&&gap[0].t==='de'&&(FLAV.has(x.t)||(FLAVHEAD.has(lp.name)&&PH.has(x.t)&&!(toks[i+1]&&toks[i+1].k==='w'&&PH.has(x.t+' '+toks[i+1].t))))) || (gap.some(g=>g.k==='u')&&MOD.has(x.t)))){
        const pk=gap.find(g=>g.k==='u'); ev.splice(ev.length-gap.length,gap.length);
        lp.mods.push(pk?x.t+' ('+pk.t+')':'de '+x.t); lp.b=i+1; i++; continue; }
    }
    if(MOD.has(x.t) && adj && !last.unknown && (!PH.has(x.t) || /Limpeza|Higiene|Bebidas/.test(last.sec))){ last.mods.push(x.t); last.b=i+1; i++; continue; }
    if(!CFG.brands && BRAND[x.t]){ ev.push({k:'p',name:BRAND[x.t][0],sec:BRAND[x.t][1],mods:[],a:i,b:i+1}); i++; continue; }
    if(PH.has(x.t)){ ev.push({k:'p',name:x.t,sec:PH.get(x.t),mods:[],a:i,b:i+1}); i++; continue; }
    if(adj && last.unknown){ last.name+=' '+x.raw; last.b=i+1; i++; continue; }
    if(adj && !last.unknown){ last.join=1; }
    const pv=ev[ev.length-1], pp=ev[ev.length-2];
    if(pv&&pv.k==='s'&&CONN.has(pv.t)&&pp&&pp.k==='p'&&!pp.unknown&&pp.b===i-1){ ev.pop(); pp.name+=' '+pv.t+' '+x.raw; pp.unknown=1; pp.b=i+1; i++; continue; }
    ev.push({k:'p',name:x.raw,sec:'',mods:[],unknown:1,a:i,b:i+1}); i++;
  }
  for(let q=0;q<ev.length;q++){ const e=ev[q]; if(e.k!=='b') continue;
    const pv=ev[q-1], nx=ev[q+1]; const disp=BRD.get(e.name)||e.name.replace(/\b\w/g,c=>c.toUpperCase());
    if(pv&&pv.k==='p'&&pv.b===e.a&&!pv.br){ pv.br=1; if(e.name.startsWith(pv.name+' ')||e.name===pv.name){ pv.name=e.name; pv.mods=pv.mods.filter(m=>!e.name.includes(m)); pv.brandName=disp; } else pv.mods.push(disp); if(pv.unknown&&e.v[1]){pv.sec=e.v[1];} pv.b=e.b; if(pv.join) pv.join=0; ev.splice(q,1); q--; continue; }
    if(nx&&nx.k==='p'&&nx.a===e.b&&!nx.unknown&&!nx.br&&!(ev[q+2]&&ev[q+2].k==='b'&&ev[q+2].a===nx.b)){ nx.br=1; nx.mods.push(disp); nx.a=e.a; ev.splice(q,1); q--; continue; }
    const common=!e.v[0]&&!e.v[1];
    if(CFG.brands==='naive'){ ev[q]={k:'p',name:e.v[0]||e.name,sec:e.v[1],mods:e.v[0]?[disp]:[],a:e.a,b:e.b,br:1}; continue; }
    if(e.v[0]&&!common){ ev[q]={k:'p',name:e.v[0],sec:e.v[1],mods:(e.v[0].includes(e.name)||e.name.includes(e.v[0]))?[]:[disp],a:e.a,b:e.b,br:1}; continue; }
    ev[q]={k:'p',name:e.name,sec:e.v[1],mods:[],unknown:1,a:e.a,b:e.b};
  }
  for(let q=0;q+2<ev.length;q++){ const A=ev[q],S=ev[q+1],B=ev[q+2];
    if(A.k==='p'&&A.unknown&&S.k==='s'&&CONN.has(S.t)&&B.k==='p'&&A.b===B.a-1){ A.name+=' '+S.t+' '+B.name; A.b=B.b; ev.splice(q+1,2); } }
  // "A de B" com dois produtos conhecidos: pode ser um produto só (ex.: "filtro de café"); pergunta
  for(let q=0;q+2<ev.length;q++){ const A=ev[q],S=ev[q+1],B=ev[q+2];
    if(A.k==='p'&&S.k==='s'&&/^(de|do|da)$/.test(S.t)&&B.k==='p'&&A.b===B.a-1&&!B.unknown&&!(ev[q+3]&&ev[q+3].k==='q'&&false)){ B.join=1; B.joinWith=A.name+' '+S.t; } }
  return ev;
}
// estilo: quantidade antes do produto (pre) ou depois (post)
function evidence(ev){ const f=ev.find(x=>x.k!=='s'), l=[...ev].reverse().find(x=>x.k!=='s');
  let pre=0,post=0; if(!f) return [0,0];
  if(f.k==='q'&&!f.post) pre++; if(l&&(l.k==='q'||l.k==='u')&&f.k==='p') post++;
  ev.forEach(x=>{ if(x.k==='q'&&x.post) post++; if(x.k==='q'&&x.xpre) pre++; });
  return [pre,post]; }
function assign(ev, style){
  const items=[]; let pend=null, unsure=false;
  for(let i=0;i<ev.length;i++){
    const e=ev[i];
    if(e.k==='p'){ const it={name:e.name+(e.mods.length?' '+e.mods.join(' '):''),sec:e.sec,qty:null,unit:null,flag:e.unknown?'nova':(e.join?'junto ou separado?':null)};
      it.name=it.name.replace(/ de (\S+)$/,' de $1');
      if(pend){ it.qty=pend.n; it.unit=pend.u; if(pend.amb&&!it.flag) it.flag='qual item?'; pend=null; }
      items.push(it); continue; }
    if(e.k!=='q') continue;
    let j=i+1, u=null; while(ev[j]&&ev[j].k==='s') j++; if(ev[j]&&ev[j].k==='u'){u=ev[j].u; j++}
    let k=j; let hasDe=false; while(ev[k]&&ev[k].k==='s'){ if(CONN.has(ev[k].t)) hasDe=true; k++; }
    const next=ev[k]&&ev[k].k==='p';
    const prev=items[items.length-1], prevAdj=prev && ev[i-1] && ev[i-1].k==='p';
    const toPrev=()=>{ if(prev.qty==null){prev.qty=e.n;prev.unit=u;} else if(u){ prev.name+=` (${e.n} ${u}${ev.slice(i).some(x=>x.k==='s'&&x.t==='cada')?' cada':''})`; } };
    if(e.post){ if(prev) toPrev(); continue; }
    if(!next){ if(prev){ toPrev(); if(unsure&&!prev.flag) prev.flag='qual item?'; } continue; }
    if(hasDe||e.xpre||!prevAdj||(prev.qty!=null&&style!=='post')){ pend={n:e.n,u,amb:unsure}; continue; }
    if(style==='post'){ toPrev(); continue; }
    if(style==='pre'){ pend={n:e.n,u,amb:false}; continue; }
    unsure=true; pend={n:e.n,u,amb:true}; if(!prev.flag) prev.flag='qual item?';
  }
  return items;
}
function parseOld(text,opt={}){
  CFG=opt;
  const lines = Array.isArray(text)?text:text.split(/\n+/).map(l=>l.replace(STRIP_WA,''));
  const lineOf=[]; const rawChunks = lines.flatMap((l,li)=>{ const cs=l.split(/(?<!\d),|,(?!\d)|[;•|]+|\s-\s|\s\+\s/).map(c=>c.trim()).filter(Boolean); cs.forEach(()=>lineOf.push(li)); return cs; });
  const chunks = rawChunks.map(c=>c.replace(/^\s*(?:[-*•✓✔]|\d+[.)])\s+/,''));
  const G=chunks.map(c=>group(tokenize(c)));
  let pre=0,post=0; for(const ev of G){ const [a1,b1]=evidence(ev); pre+=a1; post+=b1; }
  const style = opt.style || (pre>post?'pre':post>pre?'post':(opt.fallback||'?'));
  const hasQ=G.map(ev=>ev.some(x=>x.k==='q'));
  const numShare=rawChunks.filter(c=>/^\d+[.)]\s/.test(c)).length/Math.max(1,rawChunks.length);
  const qShare=hasQ.filter(Boolean).length/Math.max(1,G.length);
  const items=[], ignored=[], titles=[], ignoredIdx=[];
  chunks.forEach((c,ci)=>{
    const raw=c.trim();
    const numbered=/^\d+[.)]\s/.test(rawChunks[ci]||'');
    const ws=norm(raw).replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w&&!SKIP.has(w));
    const unk=ws.filter(w=>{const c=canon(w);return !WORDS.has(c)&&!MOD.has(c)&&!BRAND[c]}).length;
    if(!hasQ[ci] && (/:\s*$/.test(raw) || (numbered && numShare<0.5) || (qShare>=0.6 && ws.length>=3 && unk*2>=ws.length))) { titles.push(raw.replace(/:\s*$/,'')); ignored.push(raw); ignoredIdx.push(ci); return; } const its=assign(G[ci],style);
    const known=its.filter(x=>x.flag!=='nova').length;
    const clean=norm(c).replace(/[^a-z ]/g,' ').trim();
    if(!its.length || (known===0 && (/\?/.test(c) || clean.split(/\s+/).length>3)) || (known===0 && /^(ok|blz|beleza|obrigad\w*|valeu|sim|nao|isso|lista( do mes)?|compra)$/.test(clean))) { ignored.push(c.trim()); ignoredIdx.push(ci); return; }
    its.forEach(x=>x.li=lineOf[ci]); items.push(...its); });
  { const ign=new Set(), byLine=new Map(); chunks.forEach((c,ci)=>{ const li=lineOf[ci]; if(!byLine.has(li)) byLine.set(li,[]); byLine.get(li).push(ci); });
    const ignIdx=[]; let k=0; // posições ignoradas por ordem
    const ignoredSet=new Set(ignoredIdx); const out=[];
    for(const [li,cis] of byLine){ if(cis.every(ci=>ignoredSet.has(ci))&&cis.length>1) out.push(lines[li].trim()); else cis.filter(ci=>ignoredSet.has(ci)).forEach(ci=>out.push(chunks[ci].trim().replace(/:\s*$/,''))); }
    ignored.length=0; ignored.push(...out); }
  for(const it of items){ it.key=norm(it.name).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); it.name=pretty(it.name); }
  return {items, ignored, titles, style};
}

// ---------- lista com marcadores: uma linha = um item ----------
const MARK=/^\s*([*•▪◦·\-–—✓✔]|\d{1,2}[.)])\s+/;
const SIZEW=new Set('grande grandes pequeno pequena pequenos pequenas medio media medios medias familia gigante mini'.split(' '));
const FRAC={'½':0.5,'¼':0.25,'¾':0.75,'⅓':1/3,'⅔':2/3};
const EMOJI=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
const TITLE_KEYS=[[/hortifruti|hortifrut|frutas|verduras|legumes|\bfeira\b|sacolao/,'Hortifrúti'],[/padaria|\bpaes\b|\bpao\b/,'Padaria'],[/acougue|\bcarnes?\b|proteinas?|\bfrangos?\b|peixes|peixaria/,'Açougue'],[/frios|laticinios|\bleites\b|derivados|queijos/,'Frios e laticínios'],[/mercearia|\bgraos\b|\bmassas\b|biscoitos|bolachas|\bbolos?\b|ingredientes|\bdoces\b|cafe da manha|enlatados|temperos|cereais|acompanhamentos/,'Mercearia'],[/bebidas/,'Bebidas'],[/congelados/,'Congelados'],[/limpeza/,'Limpeza'],[/higiene|beleza|farmacia|banheiro|perfumaria/,'Higiene'],[/\bpet\b|animais|cachorros?|\bgatos?\b/,'Pet'],[/utensilios|utilidades|\bcasa\b|domesticos?|domesticas?|\boutros\b|bazar/,'Outros']];
function titleSec(t){ const n=norm(t); let best=null,bi=1e9; for(const [re,sx] of TITLE_KEYS){ const m=n.match(re); if(m&&m.index<bi){ bi=m.index; best=sx; } } return best; }
function numOf(x){ x=String(x).trim(); if(FRAC[x]!=null) return FRAC[x]; if(/^\d+(?:[.,]\d+)?$/.test(x)) return parseFloat(x.replace(',','.')); if(/^\d+\/\d+$/.test(x)){ const [a,b]=x.split('/'); return +b?a/b:null; } return null; }
function startsKnown(words){ for(let L=Math.min(6,words.length);L>=2;L--){ const p=words.slice(0,L).join(' '); if(PH.has(p)||PH2.has(p)) return true; } return false; }
function canonKey(t){ return norm(t).replace(/[^a-z0-9% ]+/g,' ').split(/\s+/).filter(Boolean).map(w=>canon(w)).join(' '); }
function secOfName(base){
  const k1=norm(base).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(), k2=canonKey(base);
  if(PH.has(k1)) return PH.get(k1); if(PH.has(k2)) return PH.get(k2);
  const ev=group(tokenize(base));
  for(const e of ev) if(e.k==='p'&&e.sec) return e.sec;
  return '';
}
// lê uma linha que é um item só; devolve null se não der
function lineItem(content){
  let s=content.replace(EMOJI,' ').replace(/\s+/g,' ').trim();
  const notes=[]; let qty=null, unit=null;
  s=s.replace(/\(([^)]*)\)/g,(m,x)=>{ x=x.trim(); const n=numOf(x); if(n!=null&&qty==null){ qty=n; return ' '; } if(x) notes.push(x); return ' '; }).replace(/\s+/g,' ').trim();
  const mSize=s.match(/\s+de\s+((?:\d+(?:[.,]\d+)?|½|¼|¾|meio|meia)\s*(?:kg|g|gr|l|lt|litros?|ml|quilos?|kilos?|gramas?)\.?(?:\s+cada)?)\s*$/i);
  if(mSize){ notes.unshift(mSize[1].replace(/\s+/g,' ').replace(/(\d)\s*(kg|g|ml|l)\b/i,'$1 $2')); s=s.slice(0,mSize.index).trim(); }
  const w=s.split(' ').filter(Boolean); let i=0, m;
  const f=w[0]||'', fn=norm(f);
  if((m=f.match(/^(\d+(?:[.,]\d+)?)x?$/i))){ qty=parseFloat(m[1].replace(',','.')); i=1; if(norm(w[1]||'')==='x') i=2; }
  else if((m=f.match(/^x(\d+)$/i))){ qty=+m[1]; i=1; }
  else if((m=f.match(/^(\d+(?:[.,]\d+)?)([a-zA-Z]+)$/))&&UNIT[norm(m[2])]){ qty=parseFloat(m[1].replace(',','.')); unit=UNIT[norm(m[2])]; i=1; }
  else if(numOf(f)!=null){ qty=numOf(f); i=1; }
  else if(NUMW[fn]!=null&&fn!=='meia'&&fn!=='meio'){ qty=NUMW[fn]; i=1; }
  else if((fn==='meia'||fn==='meio')&&UNIT[norm(w[1]||'')]){ qty=.5; i=1; }
  let size=null, unitWord=null;
  if(i>0&&!unit){ const uw=norm(w[i]||'').replace(/[^a-z]/g,''); const u=UNIT[uw];
    if(u&&w.length>i+1&&!startsKnown(norm(w.slice(i).join(' ')).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean).map(canon))){ unit=u; unitWord=w[i].toLowerCase(); i++;
      if(SIZEW.has(norm(w[i]||''))){ size=w[i].toLowerCase(); i++; } } }
  if(i>0&&/^(de|do|da|dos|das)$/i.test(w[i]||'')) i++;
  let name=w.slice(i).join(' ');
  if(qty==null){ let mm;
    if((mm=name.match(/\s+x\s?(\d+(?:[.,]\d+)?)$/i))){ qty=parseFloat(mm[1].replace(',','.')); name=name.slice(0,mm.index); }
    else if((mm=name.match(/\s+(\d+(?:[.,]\d+)?)\s*([a-zA-Zçúã]+)?$/))&&(!mm[2]||UNIT[norm(mm[2])])){ qty=parseFloat(mm[1].replace(',','.')); unit=mm[2]?UNIT[norm(mm[2])]:null; name=name.slice(0,mm.index); }
  }
  if(size) notes.unshift(unitWord+' '+size);
  name=name.replace(/^[\s\-–—:]+|[\s.;:,!]+$/g,'').trim();
  if(!name||!/[a-zA-ZÀ-ÿ]/.test(name)) return null;
  name=name.charAt(0).toUpperCase()+name.slice(1);
  return {base:name, name:name+(notes.length?' ('+notes.join('; ')+')':''), qty, unit};
}
function qtyCount(content){
  let s=norm(content.replace(/\([^)]*\)/g,' ')).replace(/\s+de\s+(\d+([.,]\d+)?|½|¼|¾|meio|meia)\s*(kg|g|gr|l|lt|litros?|ml|quilos?|kilos?|gramas?)\.?(\s+cada)?\s*$/,'');
  const t=s.split(/\s+/).filter(Boolean); let n=0;
  t.forEach((x,k)=>{ if(/^\d+([.,]\d+)?%$/.test(x)) return; if(/^\d/.test(x)||/^x\d+$/.test(x)||FRAC[x]!=null) n++; else if(NUMW[x]!=null&&((x!=='meia'&&x!=='meio')||UNIT[t[k+1]])) n++; });
  return n;
}
function parse(text,opt={}){
  CFG=opt;
  const lines=String(text).split('\n').map(l=>l.replace(STRIP_WA,'').trim());
  const ne=lines.filter(Boolean);
  const bulletN=ne.filter(l=>/^\s*[*•▪◦·\-–—✓✔]\s+/.test(l)).length, numN=ne.filter(l=>/^\s*\d{1,2}[.)]\s+/.test(l)).length;
  const listy=ne.length>=3&&(bulletN+numN)/ne.length>=0.4;
  const kind=new Array(lines.length).fill(''), tSec=new Array(lines.length).fill(null), singles=[], titles=[], ignoredT=[];
  let cur=null;
  lines.forEach((l,li)=>{
    if(!l){ return; }
    const mk=l.match(MARK), numbered=mk&&/\d/.test(mk[1]), content=mk?l.slice(mk[0].length):l;
    const q=qtyCount(content);
    const isTitle=q===0&&(/:\s*$/.test(l)||(numbered&&bulletN>0)||(listy&&!mk));
    if(isTitle){ const ts=titleSec(content); if(ts){ cur=ts; titles.push(content.replace(/:\s*$/,'').trim()); } else ignoredT.push([li,l]); return; }
    tSec[li]=cur;
    const outsideCommas=content.replace(/\([^)]*\)/g,'').replace(/(\d),(\d)/g,'$1.$2');
    const lead=lineItem(content);
    const leadQty=lead&&lead.qty!=null&&/^\s*(\d|x\d|½|¼|¾|um\b|uma\b|dois\b|duas\b|tr[eê]s\b|quatro\b|cinco\b|seis\b|sete\b|oito\b|nove\b|dez\b|doze\b|meia\b|meio\b)/i.test(content);
    let single=false;
    if(!/[,;]/.test(outsideCommas)&&q<=1&&lead){
      if(leadQty) single=true;
      else if(mk){ // sem quantidade no começo: só divide se forem vários produtos conhecidos sem ligação entre eles
        const o=parseOld([content],opt); const allKnown=o.items.length>=2&&o.items.every(x=>!x.flag);
        const conn=/\b(de|do|da|para|pra|sem|com|em)\b|\+/i.test(norm(content));
        single=!(allKnown&&!conn);
      }
    }
    if(single){ kind[li]='single'; singles.push([li,lead]); } else kind[li]='old';
  });
  const old=parseOld(lines.map((l,li)=>kind[li]==='old'?l:''),opt);
  CFG=opt;
  for(const it of old.items){ const ts=tSec[it.li]; if(ts&&(!it.sec||it.sec==='Outros')){ if(!it.sec&&it.flag==='nova') it.flag=null; it.sec=ts; } }
  const items=old.items.slice();
  for(const [li,x] of singles){ let sec=secOfName(x.base); const ts=tSec[li]; if((!sec||sec==='Outros')&&ts) sec=ts;
    items.push({name:x.name,sec,qty:x.qty,unit:x.unit,flag:sec?null:'nova',li,key:canonKey(x.name),line:1}); }
  items.sort((a,b)=>a.li-b.li);
  const ignored=[...ignoredT.map(x=>x[1]),...old.ignored];
  return {items, ignored, titles:titles.concat(old.titles||[]), style:old.style};
}

function learn(ph,sec){ ph=norm(ph).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); if(!ph) return; PH.set(ph,sec); ph.split(' ').forEach(w=>{WORDS.add(w);FUZW.add(w)});
  const kk=ph.split(' ').filter(w=>!['de','do','da','em','com'].includes(w)).join(' '); if(kk!==ph&&!PH.has(kk)) PH2.set(kk,ph); FUZ.clear(); }
// base grande (Open Food Facts e irmãs): frases de produto e marcas. Não entra no corretor de digitação.
const SECS=Object.keys(SEC);
let baseInfo=null;
function addBase(base){
  let np=0, nb=0;
  for(const [b,prod,si,common] of base.b||[]){ const k=norm(b).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); if(!k) continue; if(!BRD.has(k)) BRD.set(k,(b===b.toUpperCase()&&b.length>3)?b.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()):b); if(BR.has(k)) continue; BR.set(k, common?['','']:[prod||'', si>=0?SECS[si]:'']); nb++; }
  const CORE=FUZW; const sing=w=>{ if(CORE.has(w)) return w; for(const x of [w.replace(/oes$/,'ao'),w.replace(/aes$/,'ao'),w.replace(/ns$/,'m'),w.replace(/is$/,'l'),w.replace(/s$/,''),w.replace(/es$/,'')]) if(CORE.has(x)) return x; return w; };
  for(const [p0,si] of base.p||[]){ const ph=norm(p0).split(' ').map(sing).join(' '); if(PH.has(ph)||BR.has(ph)) continue;
    PH.set(ph,SECS[si]); ph.split(' ').forEach(w=>WORDS.add(w)); np++; }
  if(base.acc) for(const [k,v] of Object.entries(base.acc)) if(!ACC[k]) ACC[k]=v;
  for(const [k,v] of BR){ if(/^\d/.test(k)&&k.includes(' ')&&k.length>=5){ const ph='marcanum'+NUMB.length; NUMB.push([new RegExp('(^|\\s)'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=\\s|$)','g'),'$1'+ph]); BR.set(ph,v); BRD.set(ph,BRD.get(k)||k); WORDS.add(ph); } }
  FUZ.clear(); baseInfo={phrases:np,brands:nb,products:base.n||0}; return baseInfo;
}
function knows(ph){ return PH.has(norm(ph)); }
function sectionOf(ph){ return PH.get(norm(ph))||''; }
function brandOf(b){ return BR.get(norm(b))||null; }
// lê com o jeito aprendido (quantidade antes/depois) e diz se ele foi usado
function read(text, learnedStyle){
  const base=parse(text,{brands:'safe'});
  if(base.style!=='?'||!learnedStyle) return Object.assign(base,{usedFallback:false});
  const fb=parse(text,{brands:'safe',fallback:learnedStyle});
  const sig=r=>JSON.stringify(r.items.map(i=>[i.name,i.qty,i.unit,i.flag]));
  if(sig(fb)===sig(base)) return Object.assign(base,{usedFallback:false});
  return Object.assign(fb,{usedFallback:true});
}
return {parse, read, norm, canonKey, titleSec, learn, addBase, knows, sectionOf, brandOf, sections:SECS, info:()=>baseInfo};


}
const api={createReader};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.GTReader=api;
})(typeof self!=='undefined'?self:this);
