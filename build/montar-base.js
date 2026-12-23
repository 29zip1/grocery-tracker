// Monta a base embutida do app a partir dos dados do Open Food Facts, Open Products Facts,
// Open Beauty Facts e Open Pet Food Facts (só produtos marcados como vendidos no Brasil).
// Licença dos dados: ODbL (Open Database License). Uso: node montar-base.js <pasta com food.tsv, beauty.tsv, products.tsv, pet.tsv> <pasta de saída>
const fs=require('fs'), path=require('path');
const R=require('../app/js/leitura.js').createReader();
const norm=R.norm, SECS=R.sections;
const [,, IN, OUT]=process.argv;
const rows=[];
for(const src of ['food','beauty','products','pet']){
  const f=path.join(IN,src+'.tsv'); if(!fs.existsSync(f)) continue;
  for(const line of fs.readFileSync(f,'utf8').split('\n')){ if(!line) continue;
    const [code,name,generic,brands,cats,main,qty]=line.split('\t');
    const nm=(name||generic||'').replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
    if(!nm || nm.length<3) continue;
    rows.push({src,code,name:nm,brand:(brands||'').split(',')[0].trim(),tags:((cats||'')+','+(main||'')).toLowerCase()});
  }
}
function secOf(r){
  const T=new Set(r.tags.split(',').map(x=>x.trim()).filter(Boolean)); const t=[...T].join(',');
  const has=(...a)=>a.some(x=>T.has(x)); const re=x=>x.test(t);
  if(r.src==='beauty') return 'Higiene';
  if(r.src==='pet') return 'Pet';
  if(r.src==='products'){
    if(re(/limpeza|cleaning|detergent|desinfet|sanit|amaciante|laundry|dishwash|lava-|lavar|alvejante|inseticida/)) return 'Limpeza';
    if(re(/higien|toilet|fralda|diaper|absorvente|dental|toothpaste|sabonete|soap|shampoo/)) return 'Higiene';
    if(re(/pilha|batter|vela|candle/)) return 'Outros';
    return '';
  }
  if(!T.size) return '';
  if(re(/pet-food|animal-food|racao|ração/)) return 'Pet';
  if(re(/en:frozen|congelad|en:ice-creams|sorvete|en:ice-pops|picol/)) return 'Congelados';
  if(has('en:breads','en:sliced-breads','en:toasts','en:rusks','en:white-breads','en:wholemeal-breads','en:special-breads')) return 'Padaria';
  if(re(/en:canned-fish|en:canned-meat|en:canned-tunas|en:canned-sardines/)) return 'Mercearia';
  if(re(/en:hams|cooked-ham|salami|mortadel|bologna|turkey-breast|en:sliced-meats|presunto/)) return 'Frios e laticínios';
  if(re(/en:meats\b|en:poultr|en:fishes\b|en:seafood|en:sausages|en:chickens|en:beef|en:pork|en:meats-and-their-products/)) return 'Açougue';
  if(has('en:coffees','en:ground-coffees','en:instant-coffees','en:coffee-capsules','en:teas','en:herbal-teas','en:cocoa-and-chocolate-powders','en:instant-beverages','en:chocolate-powders','en:powdered-drink-mixes','en:beverage-preparations')) return 'Mercearia';
  if(re(/en:dairies|en:cheeses|en:milks|en:yogurts|en:butters|en:margarines|en:creams\b|requeij|lácteos|lacteos|en:fermented-milk|en:yogures|en:dairy|en:fermented-dairy|en:dairy-desserts/)) return 'Frios e laticínios';
  if(re(/en:beverages|en:waters|en:sodas|en:juices|en:alcoholic|en:beers|en:wines|en:bebidas|en:carbonated-drinks|en:energy-drinks|en:nectars|en:fruit-juices/)) return 'Bebidas';
  if(has('en:fresh-fruits','en:fresh-vegetables','en:eggs','en:chicken-eggs','en:fresh-plant-based-foods')) return 'Hortifrúti';
  return 'Mercearia';
}
rows.forEach(r=>{ r.sec=secOf(r); r.toks=norm(r.name).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean); r.btoks=new Set(norm(r.brand).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean)); });

// 1) acentos: forma mais comum de cada palavra
const forms=new Map();
for(const r of rows){ for(const w of r.name.toLowerCase().split(/[^a-zà-ÿç]+/i)){ if(w.length<2) continue; const k=norm(w); if(k===w) { const m=forms.get(k)||new Map(); m.set(w,(m.get(w)||0)+1); forms.set(k,m); continue;} const m=forms.get(k)||new Map(); m.set(w,(m.get(w)||0)+1); forms.set(k,m); } }
const acc={}; for(const [k,m] of forms){ let best=k,bc=0,tot=0; for(const [w,c] of m){ tot+=c; if(c>bc){bc=c;best=w} } if(best!==k && bc>=3 && bc>=tot*0.5) acc[k]=best; }

// 2) frases de produto (começo do nome, antes da marca/números), com a seção da maioria
const STOP=new Set('de do da dos das e com em para por o a os as um uma ao aos no na nos nas ou sabor tipo kit mini novo nova the and of with sem zero light diet mais pack leve pague gratis grátis original tradicional classico clássico premium especial'.split(' '));
const UNITS=/^(kg|g|gr|ml|l|lt|un|und|cx|pct|x)$/;
const PHR=new Map(); // frase -> {n, sec: Map}
for(const r of rows){
  const out=[]; for(const t of r.toks){ if(/\d/.test(t)||UNITS.test(t)||r.btoks.has(t)) break; out.push(t); if(out.length>=4) break; }
  for(let L=1;L<=out.length;L++){ const ws=out.slice(0,L); if(STOP.has(ws[0])||STOP.has(ws[L-1])) continue; if(L===4&&!STOP.has(ws[2])&&!STOP.has(ws[1])) continue; const p=ws.join(' ');
    const o=PHR.get(p)||{n:0,sec:new Map()}; o.n++; if(r.sec) o.sec.set(r.sec,(o.sec.get(r.sec)||0)+1); PHR.set(p,o); }
}
const MODW=new Set('integral desnatado desnatada semidesnatado zero light diet grande grandes pequeno pequena medio media branco branca preto preta vermelho vermelha verde maduro madura natural moido moida ralado ralada fatiado fatiada congelado congelada fresco fresca tradicional sem lactose extra virgem parboilizado agulhinha liquido neutro limao lavanda refil fino finos fina finas grosso espaguete penne parafuso instantaneo caseiro caseira organico organica nanica prata pera morango chocolate baunilha morena coco laranja uva milho abacaxi maracuja goiaba banana leite'.split(' '));
const NOTPROD=new Set('bebida biscoito produto alimento composto preparo mistura bolinho salgadinho doce creme molho po massa suco cha cafe pasta oleo farinha barra barras pote lata caixa caixinha pacote garrafa saco sache tablete rolo vidro frasco display fardo unidade embalagem refil bandeja kit combo'.split(' ')); // palavras-guarda: só entram se já são do dicionário
const phrases=[];
for(const [p,o] of PHR){
  const ws=p.split(' ');
  if(R.knows(p)) continue;
  let best='',bc=0,tot=0; for(const [s,c] of o.sec){ tot+=c; if(c>bc){bc=c;best=s} }
  if(!best||tot<2) continue;
  const share=bc/tot;
  if(ws.length===1){
    const w=ws[0]; if(w.length<4||MODW.has(w)||NOTPROD.has(w)||o.n<8||share<0.75) continue;
  } else {
    if(o.n<3||share<0.65) continue;
    if(ws.some(w=>w.length<2)) continue;
  }
  phrases.push([p,SECS.indexOf(best),o.n]);
}
// tira frases de uma palavra que são marca (ex.: "nescau" já vem como marca)
// 3) marcas
const BR=new Map();
for(const r of rows){ if(!r.brand) continue; const k=norm(r.brand).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); if(!k||k.length<2||/^\d+$/.test(k)) continue;
  const o=BR.get(k)||{disp:new Map(),n:0,sec:new Map(),prod:new Map()}; o.n++; o.disp.set(r.brand,(o.disp.get(r.brand)||0)+1);
  if(r.sec) o.sec.set(r.sec,(o.sec.get(r.sec)||0)+1);
  // produto típico: frase conhecida mais longa no começo do nome
  for(let L=Math.min(4,r.toks.length);L>=1;L--){ const p=r.toks.slice(0,L).join(' '); if(R.knows(p)){ o.prod.set(p,(o.prod.get(p)||0)+1); break; } }
  BR.set(k,o); }
// palavras comuns: aparecem no nome de produtos de outras marcas
const inOther=new Map(); // palavra -> quantas marcas diferentes usam a palavra no nome do produto
for(const r of rows){ const own=norm(r.brand).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
  for(const t of new Set(r.toks)){ if(r.btoks.has(t)) continue; const m=inOther.get(t)||new Set(); m.add(own); inOther.set(t,m); } }
const brands=[];
for(const [k,o] of BR){
  let disp='',dc=0; for(const [d,c] of o.disp) if(c>dc){dc=c;disp=d}
  let sec='',sc=0,st=0; for(const [s,c] of o.sec){st+=c; if(c>sc){sc=c;sec=s}}
  let prod='',pc=0; for(const [p,c] of o.prod) if(c>pc){pc=c;prod=p}
  const ws=k.split(' ');
  const common = k.length<=3 || R.knows(k) || ws.every(w=>MODW.has(w)||STOP.has(w)||R.knows(w)||(inOther.get(w)?inOther.get(w).size:0)>=6);
  const si = st&&sc/st>=0.6 ? SECS.indexOf(sec) : -1;
  const pr = o.n>=2 && pc/o.n>=0.5 ? prod : '';
  brands.push([disp, pr, si, common?1:0, o.n]);
}
brands.sort((a,b)=>b[4]-a[4]); phrases.sort((a,b)=>b[2]-a[2]);
// 4) nomes para o autocompletar (nome, marca, seção)
const seen=new Set(), names=[];
for(const r of rows){ const k=norm(r.name); if(seen.has(k)) continue; seen.add(k); names.push([r.name, r.brand, r.sec?SECS.indexOf(r.sec):-1]); }
const counts={}; for(const r of rows) counts[r.src]=(counts[r.src]||0)+1;
const base={v:1, n:rows.length, fontes:counts, p:phrases.map(x=>[x[0],x[1]]), b:brands.map(x=>[x[0],x[1],x[2],x[3]]), acc};
fs.writeFileSync(path.join(OUT,'base.json'), JSON.stringify(base));
fs.writeFileSync(path.join(OUT,'nomes.json'), JSON.stringify(names));
console.log({produtos:rows.length, fontes:counts, frases:phrases.length, marcas:brands.length, comuns:brands.filter(b=>b[3]).length, acentos:Object.keys(acc).length, nomes:names.length, sem_secao:rows.filter(r=>!r.sec).length});
console.log('frases exemplo', phrases.slice(0,60).map(x=>x[0]+':'+SECS[x[1]]).join(' | '));
console.log('marcas exemplo', brands.slice(0,50).map(x=>x[0]+'→'+x[1]+'/'+(SECS[x[2]]||'-')+(x[3]?'(comum)':'')).join(' | '));
