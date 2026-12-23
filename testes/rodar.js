// Bateria de testes da leitura. Uso: node testes/rodar.js [v]  (v = mostra cada falha)
const fs=require('fs'), path=require('path');
const P=path.join(__dirname,'..');
const {createReader}=require(path.join(P,'app/js/leitura.js'));
const ex=(file,name)=>{ const s=fs.readFileSync(path.join(P,'prototipo-leitura',file),'utf8'); return eval(s.match(new RegExp('const '+name+'=(\\[[\\s\\S]*?\\n\\]);'))[1]); };
const SETS={
  'ajuste: corrido': ex('tests.js','RUNON'),
  'ajuste: whatsapp + 2 reais do Jonas': ex('tests.js','WA'),
  'holdout 1': ex('holdout.js','H'),
  'holdout 2': ex('holdout2.js','H'),
  'marcas': ex('brandtest.js','B'),
  'novas 1 (usadas p/ ajustar)': require('./novas.js'),
  'novas 2 (usadas p/ ajustar)': require('./novas2.js'),
  'FINAL: novas 3 (nunca vistas)': require('./novas3.js'),
};
const base=JSON.parse(fs.readFileSync(path.join(P,'app/data/base.json'),'utf8'));
const V=process.argv.includes('v');
function score(R,cases,style,label){
  let ok=0,tap=0,ask=0,bad=0,tot=0; const fails=[];
  for(const [txt,exp] of cases){
    const r=R.read(txt,style); const got=r.items.slice(); tot+=exp.length; const fb=r.usedFallback;
    const mark=(isOk,g,why)=>{ if(isOk&&!g.flag){ fb?tap++:ok++; } else if(g.flag||fb){ ask++; } else { bad++; fails.push([why,txt.slice(0,80),JSON.stringify(r.items.map(i=>[i.name,i.qty,i.unit,i.flag]))]); } };
    for(const e of exp){
      const idx=got.findIndex(g=>R.norm(g.name).includes(e[0]));
      if(idx<0){ bad++; fails.push(['faltou '+e[0],txt.slice(0,80),JSON.stringify(r.items.map(i=>[i.name,i.qty,i.unit,i.flag]))]); continue; }
      const g=got.splice(idx,1)[0];
      const qOk=(e[1]??null)===(g.qty??null)&&(e[2]==null||e[2]===g.unit)&&(e[2]!=null||e[1]==null||g.unit==null||g.unit==='un');
      mark(qOk,g,'qtd '+e.join(' ')+' → '+g.qty+' '+g.unit);
    }
    for(const g of got) mark(false,g,'sobrou '+g.name);
  }
  const pc=x=>(x/tot*100).toFixed(1)+'%';
  return {label,itens:tot,certo_sozinho:pc(ok),certo_com_1_toque:pc(tap),conferir:pc(ask),errado_sem_aviso:pc(bad),bad,fails};
}
const out=[];
for(const [cfg,mk] of [['sem base',()=>createReader()],['com base (38 mil produtos)',()=>{const R=createReader(); R.addBase(base); return R;}]]){
  for(const style of [null,'pre']){
    const R=mk();
    for(const [k,cases] of Object.entries(SETS)){ const s=score(R,cases,style,k); out.push({config:cfg+(style?' + jeito aprendido (antes)':''),...s}); }
  }
}
for(const o of out){ console.log(o.config.padEnd(42),o.label.padEnd(36),'itens',String(o.itens).padStart(3),'| certo',o.certo_sozinho.padStart(6),'| 1 toque',o.certo_com_1_toque.padStart(6),'| conferir',o.conferir.padStart(6),'| errado sem aviso',o.errado_sem_aviso.padStart(5)); if(V&&o.fails.length&&o.config.startsWith('com base')) o.fails.forEach(f=>console.log('    ',f.join(' | '))); }
module.exports={score,SETS};
