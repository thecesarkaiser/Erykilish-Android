/* V186 login retrofit for the published V184/V185 site. Runs before boot(). */
const LG186URL='https://fichaery.netlify.app/';
let LG186REC=false;
const lg186mail=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const lg186gmail=s=>/^[a-z0-9][a-z0-9.+]*@gmail\.com$/i.test(s);
const lg186msg=(s,bad=false)=>{const el=$('#lgx');el.textContent=s;el.style.color=bad?'var(--red)':'';};
function lg186err(err){
 const s=emsg(err);
 if(/email.*(not authorized|not allowed|rate limit)|over_email_send_rate_limit|email rate limit/i.test(s))return 'O envio de e-mail foi limitado pelo Supabase. Tente novamente mais tarde ou fale com o administrador.';
 return s;
}
{
 const root=$('#sLogin');root.classList.add('login186');
 root.innerHTML='<img class="login186-logo" src="icon-192.png" width="76" height="76" alt=""><small class="sxe">ERYKILISH RPG</small><h1 id="lgt">Entrar na sua conta</h1><p id="lgsub">Acesse seus personagens e campanhas.</p><form id="lgf" novalidate><label class="fld" id="lgmw"><span id="lgul">E-mail ou usuário</span><input id="lgm" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="seuemail@gmail.com"></label><label class="fld" id="lgnw" hidden><span>Nome de usuário</span><input id="lgn" maxlength="20" autocomplete="nickname" autocapitalize="none" spellcheck="false"></label><div class="fld" id="lgpw"><label for="lgp"><span id="lgpl">Senha</span></label><div class="login186-pass"><input id="lgp" type="password" autocomplete="current-password"><button class="lg-eye" type="button" data-lgshow="lgp" aria-label="Mostrar senha"></button></div></div><div class="fld" id="lgcw" hidden><label for="lgc"><span>Repetir a senha</span></label><div class="login186-pass"><input id="lgc" type="password" autocomplete="new-password"><button class="lg-eye" type="button" data-lgshow="lgc" aria-label="Mostrar senha"></button></div></div><div class="login186-options"><button type="button" id="lgforgot" class="login186-link">Esqueci minha senha</button></div><button class="sxb" id="lgb" type="submit">Entrar</button></form><p class="sxm" id="lgx" role="status" aria-live="polite"></p><div class="login186-foot"><span id="lgfoot">Ainda não tem conta?</span><button type="button" id="lgs" class="login186-link">Criar conta</button></div><p id="lglegacy" class="login186-hint">Já jogava com um usuário? Entre por ele e vincule seu Gmail na página inicial.</p>';
 const st=document.createElement('style');st.textContent=
 '#shell #sLogin.login186{max-width:405px;margin:clamp(18px,7vh,75px) auto 24px;padding:30px 24px 22px;border-radius:18px;border:1px solid #bfc7d12a;background:radial-gradient(ellipse at 50% 0%,#252832 0%,#17191e 36%,#101114 80%);box-shadow:0 18px 45px #0005;color:#e3e4e8}'+
 '#sLogin .login186-logo{display:block;margin:0 auto 14px;width:76px;height:76px;border-radius:20px;object-fit:contain}#sLogin #lgt{font-size:1.4rem;line-height:1.3;margin:9px 0 7px;color:#e6e7ec}#sLogin #lgsub{font:400 .82rem/1.5 system-ui;margin:0 0 24px;color:#a4a9b3}'+
 '#sLogin .fld,#lg186-account .fld{display:block;margin-bottom:14px;text-align:left}#sLogin [hidden]{display:none!important}#sLogin .fld span,#lg186-account .fld span{display:block;margin-bottom:7px;font:500 .77rem system-ui;color:#b8bec8}#sLogin .fld input,#lg186-account input{box-sizing:border-box;width:100%;min-height:48px;border:1px solid #646c7a56;border-radius:9px;padding:12px;color:#edf0f3;background:#0b0d12;font:400 16px system-ui;outline:none}'+
 '#sLogin .login186-pass{position:relative}#sLogin .login186-pass input{padding-right:52px}#sLogin .lg-eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:42px;height:42px;border:0;background:transparent;color:#b7c3ce}#sLogin .login186-options{display:flex;justify-content:flex-end;margin:-3px 0 9px}#sLogin .login186-link{font:600 .8rem system-ui;color:#c4d5e6;background:none;border:0;padding:8px 0;cursor:pointer}'+
 '#shell #sLogin .sxb{min-height:48px;border-radius:9px;background:linear-gradient(145deg,#d8e1e8,#a1abb9);font:700 .86rem system-ui;color:#13151b;text-transform:none}#sLogin #lgx{font:400 .78rem/1.5 system-ui;overflow-wrap:anywhere;color:#b9c7d4;margin:12px 0 0}#sLogin #lgx:empty{display:none}#sLogin .login186-foot{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:18px;padding-top:14px;border-top:1px solid #ffffff16;font:400 .8rem system-ui;color:#a5aab3}#sLogin .login186-hint{font:400 .72rem/1.5 system-ui;color:#8994a2}'+
 '#lg186-account{box-sizing:border-box;width:min(92vw,390px);max-height:90dvh;padding:24px;border:1px solid #899aad55;border-radius:18px;background:#171a22;color:#e2e5eb;font:400 14px/1.5 system-ui;z-index:12000}#lg186-account::backdrop{background:#080a10bc}#lg186-account p{color:#adb7c5;overflow-wrap:anywhere}#lg186-account .login186-account-actions{display:flex;gap:10px}#lg186-account .sxb,#lg186-account .sxg{margin:0;flex:1;min-height:44px;border-radius:8px}';
 document.head.append(st);
}
function lg186eye(id,show){
 const p=$('#'+id),b=document.querySelector('[data-lgshow="'+id+'"]');p.type=show?'text':'password';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');
 b.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 12s3.7-6 10-6 10 6 10 6-3.7 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>'+(show?'<path d="M3 3l18 18"/>':'')+'</svg>';
}
lgMode=function(m){
 LGM=m;const up=m==='up',forgot=m==='forgot',reset=m==='reset';
 $('#lgt').textContent=up?'Criar sua conta':forgot?'Recuperar senha':reset?'Escolher nova senha':'Entrar na sua conta';
 $('#lgsub').textContent=up?'Comece sua jornada em Erykilish.':forgot?'Enviaremos um link para seu e-mail cadastrado.':reset?'Crie uma nova senha.':'Acesse seus personagens e campanhas.';
 $('#lgb').textContent=up?'Criar conta':forgot?'Enviar link':reset?'Salvar nova senha':'Entrar';
 $('#lgmw').hidden=reset;$('#lgm').disabled=reset;$('#lgm').type=up||forgot?'email':'text';$('#lgul').textContent=up||forgot?'Gmail':'E-mail ou usuário';$('#lgm').autocomplete=up||forgot?'email':'username';
 $('#lgnw').hidden=!up;$('#lgn').disabled=!up;$('#lgpw').hidden=forgot;$('#lgp').disabled=forgot;$('#lgpl').textContent=reset?'Nova senha':'Senha';$('#lgp').autocomplete=up||reset?'new-password':'current-password';
 $('#lgcw').hidden=!(up||reset);$('#lgc').disabled=!(up||reset);$('#lgforgot').hidden=m!=='in';$('#lglegacy').hidden=m!=='in';$('#lgfoot').textContent=m==='in'?'Ainda não tem conta?':'';$('#lgs').textContent=m==='in'?'Criar conta':'Voltar ao login';
 lg186eye('lgp',false);lg186eye('lgc',false);$('#lgp').value='';$('#lgc').value='';lg186msg('');
};
doSignup=async function(email,u,pw){
 const r=await SB.auth.signUp({email,password:pw,options:{data:{username:u},emailRedirectTo:LG186URL}});
 if(r.error)throw r.error;if(r.data.session&&r.data.user){await enter(r.data.user);return;}
 lgMode('in');lg186msg('Confira seu Gmail para confirmar o cadastro.');
};
async function lg186Link(){
 if(!ME||!SB||$('#lg186-account'))return;
 const owner=ME.id,d=document.createElement('dialog');d.id='lg186-account';
 d.innerHTML='<form><small class="sxe">SUA CONTA</small><h2>Vincular Gmail</h2><p>O endereço novo substitui o anterior após a confirmação. Seus personagens e campanhas continuam na mesma conta.</p><label class="fld"><span>Gmail verdadeiro</span><input type="email" required autocomplete="email" placeholder="seuemail@gmail.com"></label><p role="status" aria-live="polite"></p><div class="login186-account-actions"><button type="button" class="sxg" data-cancel>Cancelar</button><button class="sxb" type="submit">Vincular</button></div></form>';
 document.body.append(d);d.addEventListener('close',()=>d.remove());d.querySelector('[data-cancel]').onclick=()=>d.close();
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(ME?.id!==owner){d.close();return;}
  const email=d.querySelector('input').value.trim().toLowerCase(),status=d.querySelector('[role=status]'),b=d.querySelector('[type=submit]');
  if(!lg186gmail(email)){status.textContent='Informe seu Gmail verdadeiro.';return;}
  if(email===ME.email){status.textContent='Este e-mail já está vinculado.';return;}
  b.disabled=true;status.textContent='Enviando confirmação…';
  try{const r=await SB.auth.updateUser({email},{emailRedirectTo:LG186URL});if(r.error)throw r.error;status.textContent='Solicitação enviada. Confirme pelo Gmail antes de sair da sua conta.';}
  catch(err){status.textContent=lg186err(err);}finally{b.disabled=false;}
 };
 d.showModal();
}
{
 const old=home;home=function(){const res=old.apply(this,arguments);if(ME){const head=$('#sHome .sxh');if(head&&!head.querySelector('#lg186-link')){const b=document.createElement('button');b.id='lg186-link';b.className='sxg';b.type='button';b.textContent=ME.email?.endsWith(DOM)?'Vincular Gmail':'Minha conta';b.onclick=lg186Link;const out=head.querySelector('[data-sx="out"]');if(out){const actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end';head.append(actions);actions.append(b,out);}else head.append(b);}}return res;};
}
$$('[data-lgshow]').forEach(b=>{lg186eye(b.dataset.lgshow,false);b.onclick=()=>lg186eye(b.dataset.lgshow,b.getAttribute('aria-pressed')!=='true');});
$('#lgs').onclick=async()=>{if(LBUSY)return;if(LGM==='reset'&&LG186REC){LG186REC=false;try{await SB.auth.signOut({scope:'local'});}catch(_){}}lgMode(LGM==='in'?'up':'in');};
$('#lgforgot').onclick=()=>{if(!LBUSY)lgMode('forgot');};
$('#lgf').addEventListener('submit',async e=>{
 e.preventDefault();if(LBUSY||!SB)return;
 const mode=LGM,raw=$('#lgm').value.trim(),email=raw.toLowerCase(),pw=$('#lgp').value,u=$('#lgn').value.trim().toLowerCase(),b=$('#lgb'),bad=m=>lg186msg(m,true);
 if(mode==='up'){if(!lg186gmail(email))return bad('Informe um Gmail real.');if(!/^[a-z0-9_]{3,20}$/.test(u)||u==='mestre')return bad('Usuário: 3 a 20 letras, números ou _.');}
 if(mode==='forgot'&&(!lg186mail(email)||email.endsWith(DOM)))return bad('Informe seu e-mail real cadastrado. Contas antigas devem vincular um Gmail primeiro.');
 if(mode==='in'&&(!raw||!pw))return bad('Preencha seu e-mail ou usuário e a senha.');
 if(mode==='up'||mode==='reset'){if(pw.length<6)return bad('A senha precisa ter pelo menos 6 caracteres.');if(pw!==$('#lgc').value)return bad('As senhas não são iguais.');}
 if(mode==='reset'&&!LG186REC)return bad('Solicite um novo link de recuperação.');
 LBUSY=true;b.disabled=true;lg186msg(mode==='forgot'?'Enviando link…':mode==='reset'?'Salvando senha…':mode==='up'?'Criando conta…':'Entrando…');
 try{
  if(mode==='forgot'){const r=await SB.auth.resetPasswordForEmail(email,{redirectTo:LG186URL});if(r.error)throw r.error;lg186msg('Se o endereço estiver cadastrado, você receberá um link. Confira também o spam.');}
  else if(mode==='reset'){const r=await SB.auth.updateUser({password:pw});if(r.error)throw r.error;LG186REC=false;await SB.auth.signOut({scope:'local'});lgMode('in');lg186msg('Senha alterada. Entre com sua nova senha.');}
  else if(mode==='up')await doSignup(email,u,pw);else await doLogin(raw,pw);
  $('#lgp').value='';$('#lgc').value='';
 }catch(err){bad(lg186err(err));}finally{LBUSY=false;b.disabled=false;}
});
lgMode('in');
