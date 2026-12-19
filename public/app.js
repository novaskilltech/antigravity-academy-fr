"use strict";
const visuals=window.VISUALS||[];
const data=window.COURSE_DATA, lessons=window.LESSONS, modules=data.modules, tracks=data.tracks, sources=data.sources;
const $=s=>document.querySelector(s), main=$("#main"), saveKey="academy-antigravity-fr-local-v1";
const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
let state={done:{},practice:{},passed:{},last:1};
let persistent=true;
try{
 const stored=JSON.parse(localStorage.getItem(saveKey)||"null");
 if(stored&&typeof stored==="object") state={done:stored.done||{},practice:stored.practice||{},passed:stored.passed||{},last:Number(stored.last)||1};
}catch(e){persistent=false}
function persist(){try{localStorage.setItem(saveKey,JSON.stringify(state));persistent=true}catch(e){persistent=false}}
const count=()=>modules.filter(m=>state.done[m.id]).length;
const trackMods=i=>modules.filter(m=>m.track===i);
const trackDone=i=>trackMods(i).filter(m=>state.done[m.id]).length;
const pct=(done,total)=>Math.round(100*done/Math.max(total,1));
const nextModule=()=>modules.find(m=>m.id===state.last&&!state.done[m.id])||modules.find(m=>!state.done[m.id])||modules[0];
const firstInTrack=i=>trackMods(i).find(m=>!state.done[m.id])||trackMods(i)[0];
const dur=m=>m.duration===60?"1 h":m.duration/60+" h";
const item=(m,pattern)=>m.items.find(x=>new RegExp(pattern,"i").test(x.label))?.text||"";
function progressBar(val){return '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+val+'" aria-label="Progression"><div style="width:'+val+'%"></div></div>'}
function updateShell(page){
 $("#side-progress").textContent=count()+" / 28";
 $("#side-fill").style.width=pct(count(),28)+"%";
 const active=page==="module"?"programme":page;
 document.querySelectorAll(".nav-link").forEach(el=>{el.classList.toggle("active",el.dataset.page===active);if(el.dataset.page===active)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current")});
 const title={accueil:"Votre espace d’apprentissage",programme:"Programme de formation",module:"Cours et ateliers",suivi:"Ma progression",ressources:"Référentiel documentaire",captures:"Galerie des captures officielles"};
 $("#breadcrumb").textContent=title[page]||title.accueil;
 $("#sidebar").classList.remove("open");$("#menu").setAttribute("aria-expanded","false");
 document.title=(title[page]||title.accueil)+" · Antigravity Academy FR";
}
function toast(message){const t=$("#toast");t.textContent=message;t.style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.style.display="none",3200)}
function moduleRow(m,small=false){
 let goal=item(m,"Objectif");
 return '<a class="module-row" href="#module/'+m.id+'"><span class="module-id '+(state.done[m.id]?"complete":"")+'">'+(state.done[m.id]?"✓":"M"+pad(m.id))+'</span><div class="module-name"><strong>'+h(m.title)+'</strong>'+(small?"":"<p>"+h(goal)+"</p>")+'</div><span class="module-time">'+dur(m)+'</span><span class="module-action">'+(state.done[m.id]?"Revoir":"Étudier")+'</span></a>';
}
function visual(id){return visuals.find(v=>v.id===id)}
function imageButton(v,cls="",lazy=true){
 if(!v)return "";
 return '<button type="button" class="visual-trigger '+cls+'" data-visual="'+h(v.id)+'" aria-label="Agrandir : '+h(v.title)+'"><img '+(lazy?'loading="lazy" ':'')+'src="'+h(v.file)+'" alt="'+h(v.title)+'"><span class="visual-zoom" aria-hidden="true">Agrandir</span></button>';
}
function imageFigure(v,cls=""){
 if(!v)return "";
 return '<figure class="visual-figure '+cls+'">'+imageButton(v)+'<figcaption><strong>'+h(v.title)+'</strong><p>'+h(v.caption)+'</p><a class="visual-source" href="'+h(v.source)+'" target="_blank" rel="noopener">Source : documentation Google</a></figcaption></figure>';
}
function lessonVisuals(id){
 const images=visuals.filter(v=>v.modules.includes(id));
 if(!images.length)return "";
 return '<section class="lesson-panel visuals-panel" id="illustrations"><div class="visual-head"><div><h2>Captures d’écran</h2><p>Observez les exemples de l’application publiés par Google. Cliquez pour agrandir.</p></div><span class="visual-source-badge">Google Antigravity</span></div><div class="lesson-visuals">'+images.map(v=>imageFigure(v)).join("")+'</div><p class="visual-credit">Images de la documentation officielle, susceptibles d’illustrer une autre version ou surface. Vérifiez les menus de votre App 2.41.3.</p></section>';
}
function trackCard(t,i){
 const total=trackMods(i).length,d=trackDone(i);
 return '<article class="track-card" style="--track:'+t.color+'"><div class="track-top"><div class="track-icon" aria-hidden="true">'+["✦","✓","≋","◎"][i]+'</div><span class="tag '+(!t.required?"optional":"")+'">'+(t.required?"Tronc commun":"Optionnel")+'</span></div><div class="track-image">'+imageButton(visual(["onboarding","plan","marketplace","browser"][i]))+'</div><div><h3>'+h(t.title)+'</h3><p>'+h(t.hint)+'</p></div><div class="meta"><span>'+total+' modules</span><span class="dot"></span><span>'+t.duration+' h environ</span></div><div class="track-progress">'+progressBar(pct(d,total))+'<span>'+d+'/'+total+'</span></div><div class="track-bottom"><a href="#programme/'+i+'">Voir le programme</a><a class="button button-outline small" href="#module/'+firstInTrack(i).id+'">'+(d===total?"Revoir":d?"Continuer":"Commencer")+'</a></div></article>';
}
function home(){
 const next=nextModule(),complete=count(),percent=pct(complete,28),heroImage=visual("overview");
 main.innerHTML='<section class="hero visual-hero"><div class="hero-copy"><img class="official-lockup" src="media/official-lockup.png" alt="Google Antigravity" fetchpriority="high"><div class="eyebrow">Formation francophone · Version 2.41.3</div><h1>Maîtrisez Antigravity, à votre rythme.</h1><p>Découvrez le vrai logiciel avec notre formation indépendante : interface, agents, projets, captures officielles et exercices pratiques.</p><div class="hero-actions"><a class="button" href="#module/'+next.id+'">'+(complete===28?"Revoir une leçon":state.last!==1||complete?"Reprendre ma formation":"Commencer la formation")+'</a><a class="button button-outline" href="#captures">Voir les captures</a></div></div><figure class="hero-figure">'+imageButton(heroImage,"hero-screenshot",false)+'<figcaption><strong>Interface Google Antigravity</strong><a href="'+h(heroImage?.source||"https://antigravity.google/docs/")+'" target="_blank" rel="noopener">Capture officielle · Google</a></figcaption></figure></section>'+
 '<div class="stats-row visual-stats"><div class="stat"><span class="stat-symbol" aria-hidden="true">▤</span><div><strong>28</strong><span>Modules de cours</span></div></div><div class="stat"><span class="stat-symbol" aria-hidden="true">◷</span><div><strong>30 h</strong><span>Temps indicatif</span></div></div><div class="stat"><span class="stat-symbol" aria-hidden="true">✓</span><div><strong>'+percent+'%</strong><span>'+complete+' modules validés</span></div></div></div>'+
 '<section><div class="section-header"><div><h2>Le parcours de formation</h2><p>Deux niveaux essentiels, deux niveaux à la carte.</p></div><a href="#programme" class="heading-note">Tous les modules</a></div><div class="track-grid">'+tracks.map(trackCard).join("")+'</div></section>'+
 '<section><div class="section-header"><div><h2>Découvrez le logiciel en images</h2><p>Des captures officielles intégrées aux cours et disponibles dans la galerie.</p></div><a href="#captures">Galerie complète ('+visuals.length+')</a></div><div class="visual-grid home-gallery">'+["side-panel","diff","workflow-agent"].map(id=>imageFigure(visual(id))).join("")+'</div></section>'+
 '<div class="note"><strong>Une formation sûre et vérifiable</strong><p>Utilisez des données fictives et un dossier d’entraînement. Les captures proviennent de la documentation de Google ; les menus et fonctions peuvent varier selon votre version et votre compte. Antigravity Academy est une formation indépendante.</p></div>';
}
let programFilter="all",programSearch="";
function program(group){
 programFilter=group!==undefined&&/^[0-3]$/.test(group)?group:"all";programSearch="";
 main.innerHTML='<div class="page-heading"><div><h1>Programme de formation</h1><p>28 modules de 1 h, sauf le projet final de 3 h. Choisissez une étape ou recherchez une notion.</p></div></div><label class="sr-only" for="module-search">Rechercher dans le programme</label><input id="module-search" class="search-input" placeholder="Rechercher par sujet ou numéro de module…"><div class="course-filters" aria-label="Filtrer le programme" id="course-filters"></div><div id="module-groups"></div>';
 $("#module-search").addEventListener("input",e=>{programSearch=e.target.value;renderProgram()});
 renderProgram();
}
function includesSearch(m,search){
 const normalized=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 return normalized(["M"+pad(m.id),m.title,...m.items.map(i=>i.text)].join(" ")).includes(normalized(search.trim()));
}
function renderProgram(){
 const options=[["all","Tous les niveaux"],...tracks.map((t,i)=>[String(i),t.title])];
 $("#course-filters").innerHTML=options.map(([key,title])=>'<button class="filter '+(key===programFilter?"active":"")+'" data-filter="'+key+'" aria-pressed="'+(key===programFilter)+'">'+h(title)+'</button>').join("");
 $("#course-filters").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{programFilter=b.dataset.filter;renderProgram();}));
 const groups=tracks.map((t,i)=>{
 if(programFilter!=="all"&&programFilter!==String(i))return "";
 const ms=trackMods(i).filter(m=>includesSearch(m,programSearch));if(!ms.length)return "";
 return '<section class="course-group" style="--track:'+t.color+'"><div class="group-head"><div class="group-title"><span></span><div><h2>'+h(t.title)+'</h2><p>'+trackMods(i).length+' modules · '+t.duration+' h · '+(t.required?'Tronc commun':'Perfectionnement facultatif')+'</p></div></div><span class="tag">'+trackDone(i)+' / '+trackMods(i).length+' validés</span></div><div class="module-list">'+ms.map(m=>moduleRow(m)).join("")+'</div></section>';
 }).join("");
 $("#module-groups").innerHTML=groups||'<div class="empty">Aucun module ne correspond à votre recherche.</div>';
}
let activeQuiz=null,currentModule=null;
function lessonPage(id){
 const m=modules.find(x=>x.id===id);if(!m){location.hash="#programme";return}
 const l=lessons[id-1],t=tracks[m.track];state.last=id;persist();currentModule=id;activeQuiz=state.passed[id]?l.correct:null;
 const sourceHTML=m.sources.map(code=>{const r=sources.find(s=>s.code===code);return r?'<a class="source-link" href="'+h(r.urls[0])+'" target="_blank" rel="noopener">'+h(r.title)+'</a>':""}).join("");
 const goal=item(m,"Objectif");
 const practice=m.items.filter(i=>!(/Objectif|Notions|Réussite|Validation|Critère|Sources?/.test(i.label)));
 const criterion=item(m,"Réussite|Validation|Critère");
 main.innerHTML='<div class="lesson-titlebar"><a class="back-link" href="#programme/'+m.track+'">Retour au parcours '+h(t.title)+'</a><div class="lesson-meta"><span>Module '+pad(id)+' / 28</span><span class="dot"></span><span>'+h(t.title)+'</span><span class="dot"></span><span>'+dur(m)+'</span>'+(state.done[id]?'<span class="tag done">Validé</span>':'')+'</div><h1>'+h(m.title)+'</h1><p class="goal">'+h(goal)+'</p></div>'+
 '<div class="lesson-layout"><div><section class="lesson-panel" id="comprendre"><h2>Comprendre</h2>'+l.body.map(p=>'<p>'+h(p)+'</p>').join("")+(item(m,"Notions")?'<div class="concepts"><b>Notions à retenir</b>'+h(item(m,"Notions"))+'</div>':"")+'</section>'+
 lessonVisuals(id)+
 '<section class="lesson-panel" id="pratique"><h2>Atelier pratique</h2><p>Appliquez la notion dans un dossier fictif. Si une fonctionnalité n’est pas disponible, utilisez une simulation et expliquez le résultat attendu.</p>'+practice.map(i=>'<div class="practice-card"><h3>'+h(i.label)+'</h3><p>'+h(i.text)+'</p></div>').join("")+(criterion?'<div class="criterion"><strong>Critère de réussite :</strong> '+h(criterion)+'</div>':"")+
 '<div class="exercise-btns"><button class="button button-outline small" id="copy-prompt">Copier une consigne pour pratiquer</button><a class="button button-outline small" href="https://chatgpt.com/" target="_blank" rel="noopener">Ouvrir ChatGPT</a></div><label class="exercise-check"><input type="checkbox" id="practice-done" '+(state.practice[id]?"checked":"")+'> <span>J’ai réalisé l’exercice (ou sa simulation) et vérifié le résultat selon les critères.</span></label></section>'+
 '<section class="lesson-panel" id="quiz"><h2>Vérifier mes acquis</h2><p class="quiz-title">'+h(l.q)+'</p><div id="quiz-inner"></div></section>'+
 '<div class="completion-card" id="completion"></div><div class="lesson-nav">'+(id>1?'<a class="button button-outline" href="#module/'+(id-1)+'">Module précédent</a>':'<a class="button button-outline" href="#programme">Programme</a>')+(id<28?'<a class="button" href="#module/'+(id+1)+'">Module suivant</a>':'<a class="button" href="#suivi">Voir ma progression</a>')+'</div></div>'+
 '<aside class="lesson-aside"><section class="aside-card"><h3>Dans ce module</h3><div class="mini-nav"><a href="#" data-scroll="comprendre"><span>1</span> Comprendre</a><a href="#" data-scroll="illustrations"><span>2</span> Captures d’écran</a><a href="#" data-scroll="pratique"><span>3</span> Atelier pratique</a><a href="#" data-scroll="quiz"><span>4</span> Quiz</a></div><p>Validation : réussir le quiz et déclarer l’exercice vérifié.</p>'+progressBar(pct(Number(!!state.practice[id])+Number(!!state.passed[id]),2))+'</section><section class="aside-card"><h3>Sources officielles</h3>'+sourceHTML+'<a class="source-link" href="#ressources">Voir le référentiel complet</a><p>Vérifiez les différences d’interface et de version avant d’appliquer un tutoriel.</p></section></aside></div>';
 $("#practice-done").addEventListener("change",e=>{state.practice[id]=e.target.checked;if(!e.target.checked)delete state.done[id];persist();renderCompletion(m);updateShell("module")});
 $("#copy-prompt").addEventListener("click",()=>copyText('Je suis débutant et je suis le module M'+pad(id)+' : '+m.title+'. Mon objectif : '+goal+' Exercice : '+practice.map(i=>i.text).join(" ")+' Vérifie la version 2.41.3, demande mon système si nécessaire, explique chaque étape et ne propose aucune action irréversible ni donnée réelle. Attends ma tentative avant de donner la correction. Critère de réussite : '+criterion));
 document.querySelectorAll("[data-scroll]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();document.getElementById(a.dataset.scroll).scrollIntoView({behavior:"smooth",block:"start"})}));
 renderQuiz(m,l);renderCompletion(m);
}
async function copyText(str){try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(str)}else{const ta=document.createElement("textarea");ta.value=str;ta.style.position="fixed";ta.style.opacity=0;document.body.appendChild(ta);ta.select();if(!document.execCommand("copy"))throw new Error();ta.remove()}toast("Consigne copiée. Collez-la dans votre assistant.")}catch(e){const dialog=document.createElement("dialog");dialog.innerHTML='<h2>Votre consigne</h2><p>Copiez manuellement le texte ci-dessous.</p><textarea style="width:100%;min-height:180px;margin:12px 0"></textarea><button class="button button-outline">Fermer</button>';document.body.appendChild(dialog);dialog.querySelector("textarea").value=str;dialog.querySelector("button").onclick=()=>{dialog.close();dialog.remove()};dialog.showModal();dialog.querySelector("textarea").select()}}
function renderQuiz(m,l,feedback){
 const passed=!!state.passed[m.id];
 const wrong=feedback==="wrong";
 $("#quiz-inner").innerHTML='<div class="quiz-choices" role="group" aria-label="Réponses du quiz">'+l.choices.map((c,i)=>'<button type="button" class="choice '+(passed&&i===l.correct?"correct":wrong&&i===activeQuiz?"wrong":!passed&&i===activeQuiz?"selected":"")+'" data-index="'+i+'" aria-pressed="'+(i===activeQuiz)+'" '+(passed?"disabled":"")+'><span>'+String.fromCharCode(65+i)+'</span>'+h(c)+'</button>').join("")+'</div>'+
 (passed?'<div class="quiz-feedback ok" role="status"><strong>Bonne réponse.</strong> '+h(l.why)+'</div>':wrong?'<div class="quiz-feedback bad" role="status"><strong>Pas tout à fait.</strong> Relisez les notions et essayez une autre réponse.</div>':"")+
 '<div class="quiz-actions">'+(passed?'<button class="button button-outline small" id="retry-quiz">Refaire le quiz</button>':'<button class="button small" id="validate-answer" '+(activeQuiz===null?"disabled":"")+'>Vérifier ma réponse</button>')+'</div>';
 $("#quiz-inner").querySelectorAll("[data-index]").forEach(btn=>btn.addEventListener("click",()=>{activeQuiz=Number(btn.dataset.index);renderQuiz(m,l)}));
 $("#validate-answer")?.addEventListener("click",()=>{if(activeQuiz===l.correct){state.passed[m.id]=true;persist();renderQuiz(m,l);renderCompletion(m)}else{renderQuiz(m,l,"wrong")}});
 $("#retry-quiz")?.addEventListener("click",()=>{delete state.passed[m.id];delete state.done[m.id];activeQuiz=null;persist();renderQuiz(m,l);renderCompletion(m);updateShell("module")});
}
function renderCompletion(m){
 const passed=!!state.passed[m.id],practiced=!!state.practice[m.id],done=!!state.done[m.id];
 $("#completion").innerHTML='<div><h3>'+(done?"Module validé":"Valider ce module")+'</h3><p>'+(done?"Votre progression a été enregistrée.":(passed?"Quiz réussi":"Quiz à réussir")+' · '+(practiced?"Exercice déclaré vérifié":"Exercice à vérifier"))+'</p></div>'+(done?'<span class="tag done">Terminé ✓</span>':'<button class="button" id="mark-done" '+(practiced&&passed?"":"disabled")+'>Marquer comme validé</button>');
 $("#mark-done")?.addEventListener("click",()=>{state.done[m.id]=new Date().toISOString();persist();renderCompletion(m);updateShell("module");toast("Module "+pad(m.id)+" validé. Bien joué !")});
 const asideProgress=document.querySelector(".lesson-aside .progress-track");
 if(asideProgress){const val=pct(Number(passed)+Number(practiced),2);asideProgress.setAttribute("aria-valuenow",val);asideProgress.firstElementChild.style.width=val+"%"}
}
function resources(){
 main.innerHTML='<div class="page-heading"><div><h1>Documentation officielle</h1><p>29 rubriques vérifiées dans le référentiel du 19 décembre 2026. Retrouvez les sources Google par sujet.</p></div><a class="button button-outline" target="_blank" rel="noopener" href="https://antigravity.google/docs/">Ouvrir la documentation</a></div>'+
 '<div class="note" style="margin-top:0"><strong>Attention aux versions</strong><p>Ce parcours vise Antigravity App 2.41.3, publiée le 17 décembre 2026. La documentation publique évolue et peut déjà présenter des versions plus récentes. Ce site propose une formation indépendante, non certifiée par Google.</p></div>'+
 '<label class="sr-only" for="resource-search">Rechercher une source</label><input id="resource-search" class="search-input resource-search" placeholder="Rechercher une source, ex. Skills, Permissions…"><div id="sources-list" class="resource-grid"></div>';
 function list(q){const rs=sources.filter(r=>(r.title+" "+r.purpose+" "+r.code).toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr")));$("#sources-list").innerHTML=rs.map(r=>'<article class="resource-card"><h3>'+h(r.title)+'</h3><p>'+h(r.purpose)+'</p>'+r.urls.map(url=>'<a href="'+h(url)+'" target="_blank" rel="noopener">'+h(url.replace("https://antigravity.google/docs/","docs/"))+'</a>').join("")+'</article>').join("")||'<div class="empty">Aucune référence trouvée.</div>'}
 $("#resource-search").addEventListener("input",e=>list(e.target.value));list("");
}
function follow(){
 const complete=modules.filter(m=>state.done[m.id]),d=count(),core=modules.filter(m=>m.track<2&&state.done[m.id]).length,mins=complete.reduce((sum,m)=>sum+m.duration,0);
 main.innerHTML='<div class="page-heading"><div><h1>Ma progression</h1><p>Votre suivi est enregistré dans ce navigateur uniquement. La validation est une auto-évaluation, pas une certification Google.</p></div><a class="button" href="#module/'+nextModule().id+'">Reprendre</a></div>'+
 '<div class="progress-overview"><section class="progress-panel"><h2>Progression globale</h2><div class="progress-value">'+pct(d,28)+'%</div>'+progressBar(pct(d,28))+'<p>'+d+' module'+(d===1?' validé':'s validés')+' sur 28 · '+mins/60+' h indicatives parcourues</p><h3 style="margin-top:20px">Tronc commun</h3>'+progressBar(pct(core,12))+'<p>'+core+' / 12 modules essentiels</p></section><section class="progress-panel"><h2>Progression par niveau</h2>'+tracks.map((t,i)=>'<div class="track-summary"><div class="row-label"><span>'+h(t.title)+'</span><span>'+trackDone(i)+' / '+trackMods(i).length+'</span></div>'+progressBar(pct(trackDone(i),trackMods(i).length))+'</div>').join("")+'</section></div>'+
 '<section class="lesson-panel"><h2>Modules validés</h2>'+(complete.length?'<div class="history">'+complete.map(m=>'<div class="history-row"><a href="#module/'+m.id+'">M'+pad(m.id)+' · '+h(m.title)+'</a><span class="tag done">Validé</span></div>').join("")+'</div>':'<div class="empty"><strong>Vous n’avez pas encore validé de module.</strong><p>Explorez le premier cours et passez le quiz à votre rythme.</p><a class="button button-outline small" href="#module/1">Commencer</a></div>')+
 '<div class="exercise-btns"><button class="button button-outline small" id="export-progress">Télécharger mon bilan</button><button class="button button-danger small" id="reset-progress">Réinitialiser ma progression</button></div></section><div class="note"><strong>À savoir</strong><p>'+(persistent?"Votre progression est conservée localement tant que les données du navigateur sont disponibles.":"Le stockage local est actuellement indisponible : exportez votre bilan avant de quitter.")+' Elle n’est pas synchronisée entre appareils ni transmise à un compte.</p></div>';
 $("#export-progress").addEventListener("click",()=>{
 const txt=["# Mon bilan Antigravity Academy FR","Date : "+new Date().toLocaleDateString("fr-FR"),"Version cible : 2.41.3","Modules validés : "+d+"/28","Tronc commun : "+core+"/12","",...modules.map(m=>"- M"+pad(m.id)+" "+m.title+" : "+(state.done[m.id]?"Validé (auto-évaluation)":state.passed[m.id]||state.practice[m.id]?"En cours":"À étudier")),"","Validation pédagogique indépendante, non officielle."].join("\n");
 const blob=new Blob([txt],{type:"text/markdown;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="bilan-antigravity-academy.md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast("Bilan exporté.")
 });
 $("#reset-progress").addEventListener("click",()=>{if(confirm("Effacer les résultats et exercices déclarés dans ce navigateur ? Cette opération ne peut pas être annulée.")){state={done:{},practice:{},passed:{},last:1};persist();updateShell("suivi");follow();toast("Progression réinitialisée.")}});
}
function gallery(){
 main.innerHTML='<div class="page-heading"><div><h1>Captures d’écran officielles</h1><p>'+visuals.length+' exemples de l’interface Google Antigravity pour visualiser les leçons. Zoom et liens vers la source originale.</p></div><a class="button button-outline" href="https://antigravity.google/docs/" target="_blank" rel="noopener">Documentation Google</a></div><div class="note gallery-note"><strong>Version et sources</strong><p>Les captures sont celles de la documentation Google ; la version exacte présentée n’est pas toujours précisée. Les menus peuvent différer de votre version 2.41.3. Chaque exemple renvoie à sa source officielle.</p></div><label class="sr-only" for="visual-search">Rechercher une capture</label><input id="visual-search" class="search-input resource-search" placeholder="Rechercher une capture, ex. Git, projet, MCP…"><div id="visual-filter" class="course-filters"><button class="filter active" data-vtrack="all" aria-pressed="true">Toutes les captures</button>'+tracks.map((t,i)=>'<button class="filter" data-vtrack="'+i+'" aria-pressed="false">'+h(t.title)+'</button>').join("")+'</div><div class="visual-grid" id="gallery-grid"></div>';
 let term="",track="all";
 const redraw=()=>{
  const normalized=x=>String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const results=visuals.filter(v=>(track==="all"||v.modules.some(id=>modules[id-1]?.track===Number(track)))&&normalized(v.title+" "+v.caption+" "+v.modules.map(id=>modules[id-1]?.title).join(" ")).includes(normalized(term)));
  $("#gallery-grid").innerHTML=results.map(v=>'<article class="gallery-card">'+imageFigure(v)+'<div class="related-modules"><span>Modules associés :</span>'+v.modules.map(id=>'<a class="tag" href="#module/'+id+'">M'+pad(id)+'</a>').join("")+'</div></article>').join("")||'<div class="empty">Aucune capture correspondante.</div>';
 };
 $("#visual-search").addEventListener("input",e=>{term=e.target.value;redraw()});
 $("#visual-filter").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{track=b.dataset.vtrack;$("#visual-filter").querySelectorAll("button").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});redraw()}));redraw();
}
const visualDialog=$("#visual-dialog");
function openVisual(v){
 if(!v)return;
 $("#visual-title").textContent=v.title;
 $("#visual-full").src=v.file;$("#visual-full").alt=v.title;
 $("#visual-caption").textContent=v.caption;
 $("#visual-source").href=v.source;$("#visual-original").href=v.original;
 visualDialog.showModal();
}
document.addEventListener("click",e=>{const trigger=e.target.closest("[data-visual]");if(trigger)openVisual(visual(trigger.dataset.visual));});
$("#visual-close").addEventListener("click",()=>visualDialog.close());
visualDialog.addEventListener("click",e=>{if(e.target===visualDialog)visualDialog.close()});
function route(){
 const hash=location.hash.slice(1)||"accueil",parts=hash.split("/"),page=parts[0];
 if(!["accueil","programme","module","suivi","ressources","captures"].includes(page)){location.hash="#accueil";return}
 updateShell(page);
 if(page==="accueil")home();
 else if(page==="programme")program(parts[1]);
 else if(page==="module")lessonPage(Number(parts[1]));
 else if(page==="suivi")follow();
 else if(page==="captures")gallery();
 else resources();
 window.scrollTo(0,0);
 main.focus({preventScroll:true});
}
const searchDialog=$("#search-dialog");
function searchList(q){
 const ms=modules.filter(m=>includesSearch(m,q)).slice(0,12);
 $("#search-results").innerHTML=ms.map(m=>moduleRow(m,true)).join("")||'<div class="empty">Aucun résultat.</div>';
 $("#search-results").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>searchDialog.close()));
}
$("#search-open").addEventListener("click",()=>{searchDialog.showModal();$("#global-search").value="";searchList("");$("#global-search").focus()});
$("#search-close").addEventListener("click",()=>searchDialog.close());
$("#global-search").addEventListener("input",e=>searchList(e.target.value));
$("#menu").addEventListener("click",()=>{const on=$("#sidebar").classList.toggle("open");$("#menu").setAttribute("aria-expanded",String(on))});
document.querySelector(".skip").addEventListener("click",e=>{e.preventDefault(); main.focus(); main.scrollIntoView({block:"start"})});
window.addEventListener("hashchange",route);
route();
