'use strict';
const {app,BrowserWindow,session,net,Menu,shell,dialog}=require('electron');
const fs=require('node:fs/promises'),io=require('node:fs'),path=require('node:path');
const SITE='https://fichaery.netlify.app',HOME=SITE+'/';
const SMOKE=process.argv.includes('--smoke-test');
const SAFE=process.argv.includes('--safe-gpu');
if(SAFE)app.disableHardwareAcceleration();
function log(message){try{const dir=app.getPath('userData');io.mkdirSync(dir,{recursive:true});io.appendFileSync(path.join(dir,'startup.log'),new Date().toISOString()+' '+message+'\n');}catch{}}
const page=(title,detail)=>'data:text/html;charset=utf-8,'+encodeURIComponent('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Erykilish</title><style>html{color-scheme:dark;background:#111218;color:#d9dce4;font:16px system-ui}body{min-height:94vh;display:grid;place-items:center;margin:0}main{max-width:520px;padding:30px;text-align:center}h1{font-size:22px}p{color:#aab2c0;line-height:1.6}</style><main><h1>'+title+'</h1><p>'+detail+'</p></main></html>');
const loading=()=>page('ERYKILISH','Abrindo os arquivos locais…');
const failed=()=>page('Não foi possível abrir o Erykilish','Use Ctrl+R para tentar novamente. Se continuar, feche o aplicativo e execute Iniciar-em-modo-compatibilidade.cmd.');
let opening=false;
let win;
const root=path.resolve(app.isPackaged?path.join(process.resourcesPath,'site'):path.join(__dirname,'site'));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon','.mp3':'audio/mpeg','.ogg':'audio/ogg','.mp4':'video/mp4','.wasm':'application/wasm','.pdf':'application/pdf'};
const local=u=>{try{return new URL(u).origin===SITE;}catch{return false;}};
function error(status){return new Response('Arquivo local indisponível',{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}});}
async function serve(req,ses){
 const url=new URL(req.url);
 if(url.origin!==SITE){if(SMOKE)return error(503);return ses.fetch(req,{bypassCustomProtocolHandlers:true});}
 if(!['GET','HEAD'].includes(req.method))return error(405);
 try{
  let name=decodeURIComponent(url.pathname).replace(/^\/__erydesktop__\//,'').replace(/^\//,'')||'index.html';
  if(name.includes('\\')||name.includes('\0')||name.split('/').some(x=>x==='..'||x==='.')||name.includes(':'))return error(403);
  const file=path.resolve(root,name);if(!file.startsWith(root+path.sep))return error(403);
  const data=await fs.readFile(file);
  const headers={'content-type':types[path.extname(file).toLowerCase()]||'application/octet-stream','cache-control':'no-store','x-content-type-options':'nosniff','content-length':String(data.length),'access-control-allow-origin':'*','cross-origin-resource-policy':'cross-origin'};
  return new Response(req.method==='HEAD'?null:data,{status:200,headers});
 }catch{return error(404);}
}
function openExternal(u){try{const url=new URL(u);if(url.protocol==='https:'&&!url.username&&!url.password&&!local(u))shell.openExternal(url.href).catch(()=>{});}catch{}}
async function create(){
 const ses=session.fromPartition(SMOKE?'desktop-smoke':'persist:erykilish-desktop');
 ses.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 ses.setPermissionCheckHandler(()=>false);
 log('Inicializando janela; GPU '+(SAFE?'compatibilidade':'acelerada'));
 win=new BrowserWindow({width:1440,height:900,minWidth:900,minHeight:620,backgroundColor:'#0b0a0e',title:'Erykilish · V189',icon:path.join(root,'icon-512.png'),show:true,autoHideMenuBar:true,webPreferences:{session:ses,nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false,spellcheck:false,backgroundThrottling:true}});
 win.show();
 // Show the native window immediately. Do not navigate through a second splash document.
 log('Janela de abertura visível');
 // The fresh desktop partition has no registered service worker. Bound cleanup so a damaged
 // profile cannot prevent the native window from appearing.
 const cleanup=path.join(app.getPath('userData'),'local-worker-cleared-012');
 if(!io.existsSync(cleanup))try{await Promise.race([ses.clearStorageData({storages:['serviceworkers']}).then(()=>{io.mkdirSync(path.dirname(cleanup),{recursive:true});io.writeFileSync(cleanup,'ok');}),new Promise(r=>setTimeout(r,750))]);}catch{log('Limpeza do worker não concluída');}
 ses.protocol.handle('https',req=>serve(req,ses));
 async function openLocal(){
  if(opening||!win||win.isDestroyed())return;
  opening=true;let timer;
  try{
   log('Carregando index.html local');
   await Promise.race([win.loadURL(HOME),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('tempo limite')),25000);})]);
   log('Documento local carregado');
  }catch(e){
   log('Falha de carregamento local: '+(e.code|| (e.message==='tempo limite'?'tempo limite':'erro de navegação')));
   if(SMOKE)throw e;
   if(!win.isDestroyed()){win.webContents.stop();await win.loadURL(failed());}
  }finally{clearTimeout(timer);opening=false;}
 }
 win.webContents.setWindowOpenHandler(({url})=>{openExternal(url);return {action:'deny'};});
 win.webContents.on('will-navigate',(e,url)=>{if(!local(url)){e.preventDefault();if(!url.startsWith('data:'))openExternal(url);}});
 win.webContents.on('will-redirect',(e,url)=>{if(!local(url))e.preventDefault();});
 win.webContents.on('will-attach-webview',e=>e.preventDefault());
 win.webContents.on('dom-ready',()=>log('DOM local pronto'));
 win.webContents.on('render-process-gone',(_e,d)=>{log('Processo gráfico/renderer encerrado: '+d.reason);if(SMOKE){console.error(d.reason);app.exit(1);}else if(win&&!win.isDestroyed()){dialog.showErrorBox('Erykilish','A interface gráfica foi interrompida. Feche o aplicativo e tente o modo de compatibilidade.');}});
 const menu=Menu.buildFromTemplate([{label:'Erykilish',submenu:[{label:'Tela cheia',accelerator:'F11',click:()=>win?.setFullScreen(!win.isFullScreen())},{label:'Recarregar interface',accelerator:'Ctrl+R',click:()=>openLocal().catch(()=>{})},{type:'separator'},{role:'quit',label:'Sair'}]},{label:'Visualização',submenu:[{label:'Alternar ícones em giz / vetoriais',accelerator:'Ctrl+Shift+I',click:()=>win?.webContents.executeJavaScript("(()=>{const on=document.documentElement.classList.toggle('ery-vector-icons');localStorage.setItem('ery-desktop-vector-icons',on?'1':'0');return on})()").catch(()=>{})},{type:'separator'},{role:'resetZoom',label:'Tamanho original'},{role:'zoomIn',label:'Aumentar interface'},{role:'zoomOut',label:'Diminuir interface'}]}]);Menu.setApplicationMenu(menu);
 await openLocal();
 if(!SMOKE){win.maximize();if(SAFE)await win.webContents.executeJavaScript("document.documentElement.classList.add('ery-vector-icons')").catch(()=>{});}
 if(SMOKE){
  try{
   const loginVisible=()=>win.webContents.executeJavaScript("(()=>{const q=document.querySelector('#sLogin');return !!q&&q.getBoundingClientRect().height>0&&getComputedStyle(q).visibility!=='hidden'&&getComputedStyle(q).display!=='none'})()");
   const until=Date.now()+12000;while(!(await loginVisible())&&Date.now()<until)await new Promise(r=>setTimeout(r,300));
   if(!(await loginVisible()))throw Error('Login não ficou visível');
   for(const [w,h] of [[1366,768],[1920,1080],[1024,768]]){
    win.setContentSize(w,h);await new Promise(r=>setTimeout(r,350));
    const v=await win.webContents.executeJavaScript("(async()=>{const q=document.querySelector('#sLogin');return {login:!!q,eye:!!document.querySelector('[data-lgshow]'),release:document.querySelector('meta[name=erykilish-release]')?.content,desktop:document.documentElement.classList.contains('ery-desktop'),script:!!window.supabase,overflow:document.documentElement.scrollWidth>innerWidth+2,local:await fetch('release.json').then(r=>r.json()).then(r=>r.version)}})()");
    log('SMOKE '+w+'x'+h+' '+JSON.stringify(v));console.log('SMOKE',w,h,JSON.stringify(v));if(!win.isVisible()||!v.login||!v.eye||v.release!=='189'||!v.desktop||!v.script||v.overflow||v.local!==189)throw Error('Desktop smoke test failed');
   }
   // Verify painted pixels, not merely the presence of SVG elements.
   const wc=win.webContents;
   await wc.executeJavaScript("(()=>{const el=document.createElement('div');el.id='ery-icon-probe';el.style.cssText='position:fixed;left:8px;top:8px;width:96px;height:96px;background:#111;color:#eee;z-index:2147483647';el.innerHTML='<svg width=\"96\" height=\"96\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\"><path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/></svg>';document.body.append(el)})()");
   try{
    const end=Date.now()+4000;
    while(Date.now()<end&&!(await wc.executeJavaScript("!!document.querySelector('#ery-icon-probe .chalk142-ink')")))await new Promise(r=>setTimeout(r,100));
    if(!(await wc.executeJavaScript("!!document.querySelector('#ery-icon-probe .chalk142-ink')")))throw Error('Chalk tile did not load');
    for(const vector of [false,true]){
     await wc.executeJavaScript("document.documentElement.classList.toggle('ery-vector-icons',"+vector+")");
     await new Promise(r=>setTimeout(r,180));
     const img=await wc.capturePage({x:8,y:8,width:96,height:96});
     const bytes=img.toBitmap();let visible=0;
     for(let i=0;i<bytes.length;i+=4)if(bytes[i]>70&&bytes[i+1]>70&&bytes[i+2]>70)visible++;
     log('Ícones '+(vector?'vetoriais':'giz')+': '+visible+' pixels visíveis');
     if(visible<200)throw Error('Icon rendering failed');
    }
   }finally{await wc.executeJavaScript("document.getElementById('ery-icon-probe')?.remove();document.documentElement.classList.remove('ery-vector-icons')");}
   log('SMOKE aprovado: janela, login e ícones realmente renderizados');
   if(process.env.ERY_SMOKE_SCREENSHOT){const shot=await win.webContents.capturePage();await fs.writeFile(process.env.ERY_SMOKE_SCREENSHOT,shot.toPNG());}
   app.exit(0);
  }catch(e){console.error(e);app.exit(1);}
 }
}
if(SMOKE){const temp=path.join(app.getPath('temp'),'erykilish-smoke-'+process.pid);require('node:fs').mkdirSync(temp,{recursive:true});app.setPath('userData',temp);setTimeout(()=>app.exit(1),45000).unref();}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
 app.whenReady().then(create).catch(e=>{console.error(e);log('Falha na inicialização: '+(e.code||e.name||'erro'));if(!SMOKE)dialog.showErrorBox('Erykilish','Não foi possível abrir a interface local. Consulte startup.log na pasta de dados do aplicativo ou tente o modo de compatibilidade.');app.exit(1);});
 app.on('window-all-closed',()=>app.quit());
}
