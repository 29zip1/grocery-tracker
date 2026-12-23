// Teste do app inteiro num navegador simulado (jsdom): telas, toques, salvar e reabrir.
// Uso: NODE_PATH=<pasta com jsdom e xlsx> node testes/app.test.js
const fs=require('fs'), path=require('path');
const {JSDOM}=require('jsdom');
const APP=path.join(__dirname,'..','app');
const html=fs.readFileSync(path.join(APP,'index.html'),'utf8').replace(/<script[^>]*><\/script>/g,'');
const espera=(ms=30)=>new Promise(r=>setTimeout(r,ms));
let falhas=0, ok=0;
function confere(c,msg){ if(c){ ok++; console.log('  ✓',msg); } else { falhas++; console.log('  ✗',msg); } }
async function abrir(storage){
  const dom=new JSDOM(html,{url:'https://exemplo.github.io/grocery-tracker/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;
  if(storage) for(const [k,v] of Object.entries(storage)) w.localStorage.setItem(k,v);
  w.fetch=async u=>{ const p=path.join(APP,String(u).split('?')[0]); const t=fs.readFileSync(p,'utf8'); return {ok:true,json:async()=>JSON.parse(t),text:async()=>t}; };
  w.scrollTo=()=>{};
  w.navigator.clipboard={writeText:async t=>{ w.__copiado=t; }, readText:async()=>w.__colar||''};
  w.eval(fs.readFileSync(path.join(APP,'js/leitura.js'),'utf8'));
  w.eval(fs.readFileSync(path.join(APP,'js/app.js'),'utf8'));
  await w.__gt.baseOk; await espera();
  return w;
}
const $=(w,s)=>w.document.querySelector(s), $$=(w,s)=>[...w.document.querySelectorAll(s)];
const clica=async(w,el,ms)=>{ if(typeof el==='string') el=$(w,el); if(!el) throw new Error('não achei o botão'); el.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await espera(ms); };
const muda=async(w,el,v)=>{ el.value=v; el.dispatchEvent(new w.Event('change',{bubbles:true})); await espera(); };
const texto=w=>w.document.body.textContent.replace(/\s+/g,' ');

(async()=>{
  console.log('1. Primeira abertura e lista em branco');
  let w=await abrir();
  confere(/Minhas listas/.test(texto(w)),'abre na tela Minhas listas');
  await clica(w,'[data-nova="branco"]'); $(w,'#nm').value='Compra do mês'; await clica(w,'#ok',60);
  confere(/Compra do mês/.test($(w,'#titulo').textContent),'cria a lista com o nome escolhido');
  $(w,'#novo').value='2kg arroz'; await clica(w,'#add',60);
  let E=w.__gt.E(); let l=E.listas[0];
  confere(l.itens.length===1&&l.itens[0].name==='Arroz'&&l.itens[0].qty===2&&l.itens[0].unit==='kg'&&l.itens[0].sec==='Mercearia','digitar "2kg arroz" vira Arroz, 2 kg, Mercearia');

  console.log('2. Colar a mensagem real do Jonas (texto corrido)');
  w.__colar='Cinco quilos de peito de frango 10 quilos de arroz branco dois quilos de feijão um pacote de farinha Panco dois amaciante 15 detergentes dois pacotes de leite em pó desnatado';
  await clica(w,'#colar',60); await clica(w,'#colar',30); await clica(w,'#ler',80);
  confere(/Confirmar 7 itens/.test(texto(w)),'tela de conferência mostra 7 itens');
  confere($$(w,'.conf.duvida').length===0,'nenhum item em amarelo');
  await clica(w,'#confirmar',80);
  E=w.__gt.E(); l=E.listas[0];
  const nomes=l.itens.map(i=>i.name+'|'+i.qty+'|'+(i.unit||'')+'|'+i.sec);
  confere(nomes.includes('Peito de frango|5|kg|Açougue'),'peito de frango 5 kg no Açougue');
  confere(nomes.includes('Detergente|15||Limpeza'),'15 detergentes na Limpeza');
  confere(nomes.some(n=>/^Leite em pó desnatado\|2\|pct\|Frios/.test(n)),'leite em pó desnatado, 2 pacotes');
  confere(nomes.includes('Arroz|2|kg|Mercearia')&&nomes.some(n=>n.startsWith('Arroz branco|10|kg')),'arroz digitado continua e arroz branco 10 kg entra');
  // seções aparecem na ordem do caminho
  const secs=$$(w,'.secao-h span:first-child').map(s=>s.textContent);
  const ordem=E.caminho.filter(s=>secs.includes(s));
  confere(JSON.stringify(secs)===JSON.stringify(ordem),'seções na ordem do caminho: '+secs.join(' > '));

  console.log('3. No mercado: marcar, Não tinha, filtros');
  const it0=$(w,'.item .item-in'); await clica(w,it0,40);
  E=w.__gt.E(); l=E.listas[0];
  confere(l.itens.filter(i=>i.est==='peguei').length===1,'um toque marca como pego');
  confere(/1 de 8/.test(texto(w)),'contador mostra 1 de 8 no carrinho');
  await clica(w,'[data-f="peguei"]'); confere($$(w,'.item').length===1,'filtro Peguei mostra 1 item');
  await clica(w,'[data-f="tudo"]'); confere($$(w,'.item').length===8,'filtro Tudo mostra 8 itens');
  await clica(w,'[data-f="faltam"]'); confere($$(w,'.item').length===7,'filtro Faltam mostra 7 itens');
  await clica(w,$$(w,'.item .mais')[0]); await clica(w,'#e-nt',40);
  E=w.__gt.E(); l=E.listas[0];
  confere(l.itens.filter(i=>i.est==='naotinha').length===1,'menu do item marca Não tinha');
  // toque no item pego desmarca
  await clica(w,'[data-f="peguei"]'); const pego=$$(w,'.item.peguei .item-in')[0]; await clica(w,pego,40);
  E=w.__gt.E(); confere(E.listas[0].itens.filter(i=>i.est==='peguei').length===0,'outro toque desmarca');
  await clica(w,'[data-f="faltam"]');

  console.log('4. Fechar e abrir o app de novo: nada se perde');
  const salvo={'gt:v1':w.localStorage.getItem('gt:v1')};
  w.close(); w=await abrir(salvo);
  E=w.__gt.E();
  confere(E.listas.length===1&&E.listas[0].itens.length===8&&E.listas[0].itens.filter(i=>i.est==='naotinha').length===1,'lista, itens e marcações continuam lá');

  console.log('5. Meu caminho: mudar a ordem das seções');
  w.location.hash='#/caminho'; await espera(60);
  const limp=$$(w,'.rota').find(r=>r.dataset.s==='Limpeza');
  for(let k=0;k<8&&limp.previousElementSibling;k++) await clica(w,limp.querySelector('[data-up]'),10);
  E=w.__gt.E(); confere(E.caminho[0]==='Limpeza','Limpeza vai para o começo do caminho');
  w.location.hash='#/lista/'+E.listas[0].id; await espera(60);
  confere($$(w,'.secao-h span:first-child')[0].textContent==='Limpeza','na lista, Limpeza aparece primeiro');

  console.log('6. Item novo: o app pergunta a seção e aprende');
  w.__colar='2 ração úmida sachê de gato 1 kg de jabuticaba';
  await clica(w,'#colar',60); await clica(w,'#colar',30); await clica(w,'#ler',80);
  const novos=$$(w,'.conf.duvida');
  confere(novos.length>=1,'produto desconhecido aparece em amarelo ('+novos.length+')');
  const jab=$$(w,'.conf').find(c=>/jabuticaba/i.test(c.querySelector('.nm').value));
  confere(!!jab,'jabuticaba foi lida');
  if(jab){ await muda(w,jab.querySelector('.sec'),'Hortifrúti'); }
  $$(w,'.conf.duvida').forEach(c=>{ const s=c.querySelector('.sec'); if(!s.value){ s.value='Pet'; s.dispatchEvent(new w.Event('change',{bubbles:true})); } });
  await espera(40); await clica(w,'#confirmar',80);
  E=w.__gt.E();
  confere(E.aprendido.frases['jabuticaba']==='Hortifrúti','aprendeu: jabuticaba fica no Hortifrúti');
  w.__colar='3 kg de jabuticaba'; await clica(w,'#colar',60); await clica(w,'#colar',30); await clica(w,'#ler',80);
  const j2=$$(w,'.conf')[0];
  confere(j2&&!j2.classList.contains('duvida')&&j2.querySelector('.sec').value==='Hortifrúti','na segunda vez entra sozinho, sem perguntar');
  await clica(w,'#cancelar',60);

  console.log('7. Jeito de escrever: número entre dois produtos');
  E=w.__gt.E(); confere(E.aprendido.estilo.pre>=1,'aprendeu que você escreve a quantidade antes ('+JSON.stringify(E.aprendido.estilo)+')');
  w.__colar='frango 3kg carne moida 1kg bacon'; await clica(w,'#colar',60); await clica(w,'#colar',30); await clica(w,'#ler',80);
  confere(/usei o seu jeito/.test(texto(w)),'avisa que usou o seu jeito e pede um toque');
  await clica(w,'#j-outro',60);
  const lidos=$$(w,'.conf').map(c=>c.querySelector('.nm').value+'|'+c.querySelector('.q').value+'|'+c.querySelector('.u').value);
  confere(lidos.includes('Frango|3|kg')&&lidos.includes('Carne moída|1|kg'),'com um toque em "vem depois" relê tudo certo: '+lidos.join(', '));
  await clica(w,'#cancelar',60);

  console.log('8. Concluir compra e sugestões na próxima lista');
  E=w.__gt.E(); const lid=E.listas[0].id; w.location.hash='#/lista/'+lid; await espera(60);
  await clica(w,'#menu'); await clica(w,'#m-fim'); await clica(w,'#c1',80);
  E=w.__gt.E(); confere(E.listas[0].feita===true,'lista concluída');
  confere(E.listas[0].itens.every(i=>i.est!=='falta'),'o que faltou ficou como Não tinha');
  await clica(w,'[data-nova="antiga"]'); await clica(w,'[data-de]',80);
  E=w.__gt.E(); confere(E.listas.length===2&&E.listas[1].itens.length===E.listas[0].itens.length&&E.listas[1].itens.every(i=>i.est==='falta'),'partir de uma lista antiga copia os itens, todos faltando');
  // nova lista em branco: sugere o que não tinha
  w.location.hash='#/'; await espera(60);
  await clica(w,'[data-nova="branco"]'); $(w,'#nm').value='Semana'; await clica(w,'#ok',80);
  confere(/Talvez esteja faltando/.test(texto(w))&&/não tinha/.test(texto(w)),'nova lista sugere o que ficou como Não tinha');
  const antes=w.__gt.E().listas[2].itens.length; await clica(w,'[data-sug]',60);
  confere(w.__gt.E().listas[2].itens.length===antes+1,'um toque na sugestão inclui o item (só com toque)');

  console.log('9. Mandar como texto e backup');
  await clica(w,'#menu'); await clica(w,'#m-comp',60);
  confere(/Semana/.test(w.__copiado||''),'lista copiada como texto para o WhatsApp');
  const bk=JSON.parse(w.localStorage.getItem('gt:v1')); confere(Array.isArray(bk.listas)&&bk.listas.length===3,'dados prontos para backup');

  console.log('10. Excel e CSV');
  const XLSX=require('xlsx');
  const linhas=w.__gt.linhasDaPlanilha([['Produto','Qtd','Unidade','Categoria'],['Arroz','5','kg','Mercearia'],['Detergente Ypê','3','',''],['Banana','1','dz','Hortifruti'],['Sabão em pó Omo','1','cx','Limpeza']]);
  confere(linhas.length===4&&linhas[0].qtd===5&&linhas[0].unid==='kg'&&linhas[2].unid==='dz'&&linhas[3].sec==='Limpeza','acha colunas Produto, Qtd, Unidade e Categoria');
  const sem=w.__gt.linhasDaPlanilha([['leite','6'],['café','2']]); confere(sem.length===2&&sem[0].texto==='leite'&&sem[0].qtd===6,'sem cabeçalho: produto na 1ª coluna e quantidade na 2ª');
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Item','Quantidade'],['Papel higiênico','2 fardos'],['Pasta de dente','3']]),'Lista');
  const buf=XLSX.write(wb,{type:'buffer',bookType:'xlsx'});
  w.eval(fs.readFileSync(path.join(APP,'vendor/xlsx.mini.min.js'),'utf8'));
  const arq={name:'lista.xlsx',arrayBuffer:async()=>{ const u=new w.Uint8Array(buf.length); u.set(buf); return u.buffer; }};
  await w.__gt.lerArquivo(arq,''); await espera(80); if(!$$(w,'.conf').length) console.log('    toast:',$(w,'#toast').textContent, 'hash', w.location.hash);
  const xl=$$(w,'.conf').map(c=>c.querySelector('.nm').value+'|'+c.querySelector('.q').value+'|'+c.querySelector('.u').value+'|'+c.querySelector('.sec').value);
  confere(xl.includes('Papel higiênico|2|fardo|Higiene')&&xl.some(x=>/^Pasta de dente\|3\|\|Higiene/.test(x)),'arquivo .xlsx de verdade vira itens: '+xl.join(', '));
  await clica(w,'#cancelar',60);

  console.log('11. Itens ignorados e repetidos');
  w.__gt.abrirConferencia('[23/12/26, 09:41] Ana: Amor, traz do mercado:\n2 detergentes\n1 detergente\nok 👍',''); await espera(80);
  confere(/Ignorados \(2\)/.test(texto(w)),'saudação e "ok" vão para Ignorados, nada some');
  const dets=$$(w,'.conf').filter(c=>/Detergente/.test(c.querySelector('.nm').value));
  confere(dets.length===1&&dets[0].querySelector('.q').value==='3','itens repetidos com a mesma unidade são somados (2+1=3)');
  await clica(w,'#cancelar',60);

  console.log(`\nResultado: ${ok} certos, ${falhas} falhas`);
  process.exit(falhas?1:0);
})().catch(e=>{ console.error('ERRO',e); process.exit(2); });
