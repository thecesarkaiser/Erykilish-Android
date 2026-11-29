'use strict';
(()=>{
 document.documentElement.classList.add('ery-desktop');
 try{document.documentElement.classList.toggle('ery-vector-icons',localStorage.getItem('ery-desktop-vector-icons')==='1');}catch{}
 const editing=el=>!!el?.closest?.('input,textarea,select,[contenteditable="true"]');
 function update(){
  const m=document.getElementById('mesa'),stage=m?.querySelector('.mst');
  if(stage&&!stage.querySelector('.ery-desk-hint')){
   const el=document.createElement('div');el.className='ery-desk-hint';el.setAttribute('aria-hidden','true');
   el.innerHTML='<span><kbd>Scroll</kbd> Zoom</span><span><kbd>Espaço</kbd> + arrastar · câmera</span><span><kbd>2 cliques</kbd> Ficha</span><span><kbd>F11</kbd> Tela cheia</span>';
   stage.append(el);
  }
  for(const b of document.querySelectorAll('#mzgr:not([hidden]) .gr-book'))if(!b.hasAttribute('tabindex')){b.tabIndex=0;b.setAttribute('aria-label','Grimório. Use as setas do teclado para virar a página.');}
  for(const h of document.querySelectorAll('.dice-prep-hint')){const text=h.textContent,next=text.replace(/Toque ou balance/gi,'Clique ou Enter').replace(/Balance algumas vezes ou toque na bandeja/gi,'Clique na bandeja ou pressione Enter');if(next!==text)h.textContent=next;}
  for(const row of document.querySelectorAll('.dice-preparing .dice-row'))if(row.getAttribute('aria-label')!=='Clique para rolar os dados')row.setAttribute('aria-label','Clique para rolar os dados');
 }
 let scheduled=false;const observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;setTimeout(()=>{scheduled=false;update();},120);}});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});update();
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||editing(e.target)||e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector('dialog[open],.dice-preparing'))return;
  const book=document.querySelector('#mzgr:not([hidden]) .gr-book');
  if(book&&['ArrowLeft','ArrowRight'].includes(e.key)&&!book.contains(e.target)){e.preventDefault();book.focus({preventScroll:true});book.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,bubbles:true,cancelable:true}));}
 },true);
})();
