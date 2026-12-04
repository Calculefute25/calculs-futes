/* Calculs futés — moteur partagé des calculatrices (FR/EN). La page indique sa calculatrice par <body data-calc="..."> */
{
const EN=/^en/i.test(document.documentElement.lang||'');
const LOC=EN?'en-CA':'fr-CA';
const T=(fr,en)=>EN?en:fr;
const $=id=>document.getElementById(id);
const m0=new Intl.NumberFormat(LOC,{style:'currency',currency:'CAD',maximumFractionDigits:0});
const m2=new Intl.NumberFormat(LOC,{style:'currency',currency:'CAD',minimumFractionDigits:2,maximumFractionDigits:2});
const nf=new Intl.NumberFormat(LOC,{maximumFractionDigits:3});
const pc=v=>nf.format(v)+(EN?'%':' %');
const num=id=>Math.max(0,parseFloat($(id).value)||0);
const stat=(v,l)=>`<div><b>${v}</b><small>${l}</small></div>`;
const dur=m=>{const y=Math.floor(m/12),r=Math.round(m%12);
  const yy=y?(EN?`${y} year${y>1?'s':''}`:`${y} an${y>1?'s':''}`):'';const rr=r?(EN?`${r} month${r>1?'s':''}`:`${r} mois`):'';
  return [yy,rr].filter(Boolean).join(' ')||T('0 mois','0 months')};
const short=v=>EN?(v>=1e6?'$'+(v/1e6).toFixed(1)+'M':v>=1e3?'$'+Math.round(v/1e3)+'k':'$'+Math.round(v))
                 :(v>=1e6?(v/1e6).toFixed(1).replace('.',',')+' M$':v>=1e3?Math.round(v/1e3)+' k$':Math.round(v)+' $');
const YRS=T('ans','yrs');
const bars=rows=>rows.map(([l,v,w,extra])=>`<div class="row"><div class="t"><span>${l}</span><span>${v}${extra?` <small style="color:var(--mute);font-weight:400">${extra}</small>`:''}</span></div><div class="bar"><i style="width:${Math.max(0,Math.min(100,w))}%"></i></div></div>`).join('');

/* Graphique en aires cumulées : series=[{pts,fill,stroke}] ; un point par année */
let ro=null,drawFn=null;
function area(svgId,series,xMax){
  const s=$(svgId);if(!s)return;
  drawFn=()=>{
    const W=s.clientWidth,H=s.clientHeight;if(!W||!H)return;
    const small=W<520,L=small?54:64,R=12,Tp=12,B=30;
    const top=Math.max(1,...series[series.length-1].pts);
    const n=series[0].pts.length-1||1;
    const X=i=>L+(W-L-R)*i/n,Y=v=>Tp+(H-Tp-B)*(1-v/top);
    let g='';
    for(let k=0;k<=4;k++){const v=top*k/4,y=Y(v);g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--rule)"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="12" fill="var(--mute)">${short(v)}</text>`}
    const ticks=Math.min(small?3:6,xMax);
    for(let k=0;k<=ticks;k++){const yr=Math.round(xMax*k/ticks),x=L+(W-L-R)*yr/xMax;g+=`<text x="${x}" y="${H-8}" text-anchor="middle" font-size="12" fill="var(--mute)">${yr}${k===ticks&&!small?' '+YRS:''}</text>`}
    let prev=null;
    for(const se of series){
      const up=se.pts.map((v,i)=>`${X(i)},${Y(v)}`).join(' ');
      const down=prev?prev.map((v,i)=>`${X(i)},${Y(v)}`).reverse().join(' '):`${X(n)},${Y(0)} ${X(0)},${Y(0)}`;
      g+=`<polygon points="${up} ${down}" fill="${se.fill}" ${se.stroke?`stroke="${se.stroke}"`:''}/>`;prev=se.pts;
    }
    s.innerHTML=g;
  };
  if(!ro){ro=new ResizeObserver(()=>drawFn&&drawFn());ro.observe(s)}
  drawFn();
}
const effRate=(r,f,comp)=>r?Math.pow(1+r/comp,comp/f)-1:0;
const payment=(P,i,n)=>n?(i?P*i/(1-Math.pow(1+i,-n)):P/n):0;
/* Durée saisie en années ou en mois (sélecteur id+'u') → nombre de mois */
const months=id=>{const v=num(id),u=$(id+'u');return Math.max(1,Math.round(u&&u.value==='m'?v:v*12))};
/* Solde d'un prêt : un point par année + le point final ; renvoie aussi le solde après k périodes */
const balance=(P,i,pay,N,f)=>{const pts=[P];let b=P;for(let k=1;k<=N;k++){b=Math.max(0,b*(1+i)-pay);if(k%f===0||k===N)pts.push(b)}return pts};
const balAt=(P,i,pay,k)=>{let b=P;for(let j=0;j<k;j++)b=Math.max(0,b*(1+i)-pay);return b};
/* Apport initial saisi en $ ou en % du prix (sélecteur id+'u') */
const down=(id,base)=>{const v=num(id),u=$(id+'u');return Math.min(base,u&&u.value==='%'?base*Math.min(100,v)/100:v)};
/* Mise de fonds minimale au Canada et prime d'assurance SCHL (barème des propriétaires-occupants) */
const minDown=V=>V<=5e5?V*.05:V<1.5e6?25000+(V-5e5)*.1:V*.2;
const premRate=ltv=>ltv<=.8?0:ltv<=.85?.028:ltv<=.9?.031:.04;
const pl=(n,fr,en)=>EN?`${n} ${en}${n>1?'s':''}`:`${n} ${fr}`;
/* Tableau d'amortissement annuel : [année, capital, intérêts, solde] */
const amort=(P,i,pay,N,f)=>{const rows=[];let b=P,ip=0,cp=0,ci=0,cc=0;for(let k=1;k<=N;k++){const it=b*i,pr=Math.min(b,pay-it);ip+=it;cp+=pr;b=Math.max(0,b-pr);if(k%f===0||k===N){cc+=cp;ci+=ip;rows.push([Math.ceil(k/f),cp,ip,cc,ci,b]);ip=0;cp=0}}return rows};
let MET=null,ROWS=null;/* indicateurs (comparaison) et lignes d'amortissement de la calculatrice courante */
function showAmort(){const box=$('amort');if(!box||!ROWS)return;
  box.querySelector('tbody').innerHTML=ROWS.map(([y,c,it,cc,ci,b])=>`<tr><td>${y}</td><td class="n">${m0.format(c)}</td><td class="n">${m0.format(it)}</td><td class="n"><b>${m0.format(cc)}</b></td><td class="n"><b>${m0.format(ci)}</b></td><td class="n">${m0.format(b)}</td></tr>`).join('')}

/* Taux de taxe de vente vérifiés auprès de l'ARC (canada.ca), décembre 2026 */
const PROV=[
 ['AB','Alberta','Alberta',5,0,0,''],['BC','Colombie-Britannique','British Columbia',5,0,7,T('TVP','PST')],
 ['MB','Manitoba','Manitoba',5,0,7,T('TVD','RST')],['NB','Nouveau-Brunswick','New Brunswick',0,15,0,''],
 ['NL','Terre-Neuve-et-Labrador','Newfoundland and Labrador',0,15,0,''],['NS','Nouvelle-Écosse','Nova Scotia',0,14,0,''],
 ['NT','Territoires du Nord-Ouest','Northwest Territories',5,0,0,''],['NU','Nunavut','Nunavut',5,0,0,''],
 ['ON','Ontario','Ontario',0,13,0,''],['PE','Île-du-Prince-Édouard','Prince Edward Island',0,15,0,''],
 ['QC','Québec','Quebec',5,0,9.975,T('TVQ','QST')],['SK','Saskatchewan','Saskatchewan',5,0,6,T('TVP','PST')],['YT','Yukon','Yukon',5,0,0,'']];

const C={
hypotheque(){
  const V=num('h-v'),D=down('h-d',V),base=V-D,r=num('h-r')/100,M=months('h-y'),f=+$('h-f').value,tm=Math.min(+$('h-t').value*12,M);
  const mn=minDown(V),ok=D+0.5>=mn,pr=ok&&V<1.5e6&&V>0?premRate(base/V):0,prem=base*pr,P=base+prem,dp=V?D/V*100:0;
  $('h-msg').innerHTML=!V?'':!ok?`<span class="warn">${T(`Mise de fonds trop basse : il faut au moins ${m0.format(mn)} pour ce prix.`,`Down payment too low: you need at least ${m0.format(mn)} at this price.`)}</span>`
    :T(`Mise de fonds : ${m0.format(D)} (${nf.format(Math.round(dp*10)/10)} %)`,`Down payment: ${m0.format(D)} (${nf.format(Math.round(dp*10)/10)}%)`)+(pr?T(` · prime SCHL de ${pc(pr*100)} ajoutée au prêt`,` · ${pc(pr*100)} CMHC premium added to the loan`):'');
  const i=effRate(r,f,2),n=Math.max(1,Math.round(M/12*f)),pay=payment(P,i,n);
  $('h-lab').textContent={12:T('Paiement mensuel','Monthly payment'),26:T('Paiement aux deux semaines','Bi-weekly payment'),52:T('Paiement hebdomadaire','Weekly payment')}[f];
  $('out').textContent=m2.format(pay||0);
  const tot=pay*n,kt=Math.round(tm/12*f),bt=balAt(P,i,pay,kt),it=pay*kt-(P-bt),ty=tm/12;
  const tl=Number.isInteger(ty)?pl(ty,'ans','year').replace(/^1 ans$/,'1 an'):dur(tm);
  $('stats').innerHTML=stat(m0.format(P),T('montant du prêt'+(prem?' (prime incluse)':''),'loan amount'+(prem?' (premium included)':'')))+(prem?stat(m0.format(prem),T('prime d’assurance SCHL','CMHC insurance premium')):'')+stat(m0.format(bt),T(`solde à la fin du terme (${tl})`,`balance at end of term (${tl})`))+stat(m0.format(it),T('intérêts payés pendant le terme','interest paid during the term'))+stat(m0.format(tot-P),T('intérêts sur tout l’amortissement','interest over the full amortization'))+(f===12?'':stat(m0.format(pay*f/12),T('équivalent par mois','monthly equivalent')));
  const pts=balance(P,i,pay,n,f);
  area('fig',[{pts,fill:'var(--teal)'}],pts.length-1);
  ROWS=amort(P,i,pay,n,f);
  MET=[[$('h-lab').textContent,pay,m2],[T('Montant du prêt','Loan amount'),P,m0],[T('Solde à la fin du terme','Balance at end of term'),bt,m0],[T('Intérêts pendant le terme','Interest during the term'),it,m0],[T('Intérêts sur tout l’amortissement','Interest over the amortization'),tot-P,m0]];
},
epargne(){
  const P=num('e-p'),Cm=num('e-c'),r=num('e-r')/100,M=months('e-y'),i=r/12;
  let v=P,dep=P;const pv=[P],pd=[P];
  for(let m=1;m<=M;m++){v=v*(1+i)+Cm;dep+=Cm;if(m%12===0||m===M){pv.push(v);pd.push(dep)}}
  const y=pv.length-1;
  $('out').textContent=m0.format(v);
  $('stats').innerHTML=stat(m0.format(dep),T('versé par vous','paid in by you'))+stat(m0.format(v-dep),T('intérêts gagnés','interest earned'))+stat(v?Math.round((v-dep)/v*100)+(EN?'%':' %'):'—',T('part due aux intérêts','share from interest'));
  area('fig',[{pts:pd,fill:'var(--soft)',stroke:'var(--teal)'},{pts:pv,fill:'var(--teal)'}],y);
},
dette(){
  const B0=num('d-b'),I0=Math.min(B0,num('d-i')),B=B0-I0,i=num('d-r')/100/12,M=num('d-m'),tg=Math.max(1,Math.round(num('d-t')));
  const need=payment(B,i,tg);
  $('need').textContent=B?m2.format(need):'—';
  $('needlab').textContent=T(`par mois pour rembourser en ${dur(tg)}`,`per month to pay it off in ${dur(tg)}`);
  const lump=I0?stat(m0.format(I0),T('versement initial','upfront payment'))+stat(m0.format(B),T('solde après le versement','balance after the payment')):'';
  if(!B){$('out').textContent=T('0 mois','0 months');$('stats').innerHTML=lump;$('fig').innerHTML='';return}
  if(M<=B*i){$('out').innerHTML=`<span class="warn">${T('jamais','never')}</span>`;
    $('stats').innerHTML=lump+stat(m2.format(B*i),T('intérêts chaque mois','interest each month'))+stat(m2.format(B*i+1),T('paiement minimum pour avancer','minimum payment to make progress'));$('fig').innerHTML='';return}
  let b=B,m=0,int=0;const pts=[B];
  while(b>0.005&&m<1200){const it=b*i;int+=it;b=b+it-M;m++;if(m%12===0)pts.push(Math.max(0,b))}
  if(m%12)pts.push(0);
  $('out').textContent=dur(m);
  $('stats').innerHTML=lump+stat(m0.format(int),T('intérêts payés','interest paid'))+stat(m0.format(B0+int),T('total remboursé','total repaid'))+stat(m0.format(need*tg-B),T(`intérêts si remboursé en ${dur(tg)}`,`interest if paid off in ${dur(tg)}`));
  area('fig',[{pts,fill:'var(--teal)'}],pts.length-1);
},
budget(){
  const I=num('b-i'),N=num('b-n'),W=num('b-w'),S=I-N-W;
  $('out').textContent=m0.format(S);
  const p=v=>I?Math.round(v/I*100):0,P=v=>p(v)+(EN?'%':' %');
  $('msg').textContent=!I?T('Entrez votre revenu net.','Enter your take-home pay.'):S<0?T('Vos dépenses dépassent votre revenu.','Your spending is higher than your income.'):p(S)>=20?T(`Vous mettez ${P(S)} de côté : objectif de 20 % atteint.`,`You set aside ${P(S)}: the 20% goal is met.`):T(`Vous mettez ${P(S)} de côté ; il manque ${m0.format(I*.2-S)} par mois pour atteindre 20 %.`,`You set aside ${P(S)}; you need ${m0.format(I*.2-S)} more per month to reach 20%.`);
  $('rows').innerHTML=bars([[T('Besoins','Needs'),N,.5],[T('Envies','Wants'),W,.3],[T('Épargne et dettes','Savings and debt'),Math.max(0,S),.2]].map(([l,v,t])=>[l,`${m0.format(v)} · ${P(v)}`,p(v),`(${T('cible','target')} ${t*100}${EN?'%':' %'} = ${m0.format(I*t)})`]));
},
salaire(){
  const a=num('s-a'),u=$('s-u').value,h=Math.max(.1,num('s-h')),w=Math.max(1,num('s-w'));
  const f={hour:h*w,day:w*5,week:w,two:w/2,semi:24,month:12,year:1}[u];
  const Y=a*f,H=Y/(h*w);
  const toYear=u!=='year';
  $('cap').textContent=toYear?T('Salaire annuel brut','Gross annual salary'):T('Taux horaire brut','Gross hourly rate');
  $('out').textContent=toYear?m0.format(Y):m2.format(H);
  const rows=[[T('Horaire','Hourly'),H],[T('Quotidien','Daily'),Y/(w*5)],[T('Hebdomadaire','Weekly'),Y/w],[T('Aux deux semaines','Every two weeks'),Y/w*2],[T('Deux fois par mois','Twice a month'),Y/24],[T('Mensuel','Monthly'),Y/12],[T('Annuel','Annual'),Y]];
  $('tbl').innerHTML=rows.map(([l,v])=>`<tr><td>${l}</td><td class="n">${m2.format(v)}</td></tr>`).join('');
},
taxes(){
  const a=num('t-a'),code=$('t-p').value,mode=$('t-m').value;
  const [c,fr,en,g,hst,p,pl]=PROV.find(x=>x[0]===code);
  const rate=g+hst+p,base=mode==='add'?a:a/(1+rate/100),total=base*(1+rate/100);
  $('cap').textContent=mode==='add'?T('Prix avec taxes','Price with tax'):T('Prix avant taxes','Price before tax');
  $('out').textContent=m2.format(mode==='add'?total:base);
  const parts=[];
  if(hst)parts.push([T('TVH','HST')+' '+pc(hst),base*hst/100]);
  if(g)parts.push([T('TPS','GST')+' '+pc(g),base*g/100]);
  if(p)parts.push([pl+' '+pc(p),base*p/100]);
  $('tbl').innerHTML=[[T('Montant avant taxes','Amount before tax'),base],...parts,[T('Total des taxes','Total tax')+' ('+pc(rate)+')',total-base],[T('Total','Total'),total]].map(([l,v],k,arr)=>`<tr${k===arr.length-1?' style="font-weight:600"':''}><td>${l}</td><td class="n">${m2.format(v)}</td></tr>`).join('');
},
auto(){
  const P=num('a-p'),D=down('a-d',P),Tr=num('a-t'),r=num('a-r')/100,n=Math.min(120,Math.max(1,Math.round(num('a-n')))),f=+$('a-f').value;
  const L=Math.max(0,P-D-Tr),i=effRate(r,f,12),N=Math.round(n/12*f),pay=payment(L,i,N);
  $('cap').textContent={12:T('Paiement mensuel','Monthly payment'),26:T('Paiement aux deux semaines','Bi-weekly payment'),52:T('Paiement hebdomadaire','Weekly payment')}[f];
  $('out').textContent=m2.format(pay||0);
  $('stats').innerHTML=stat(m0.format(D),T('apport initial','down payment'))+stat(m0.format(L),T('montant financé','amount financed'))+stat(m0.format(pay*N-L),T('intérêts payés','interest paid'))+stat(m0.format(pay*N+D+Tr),T('coût total du véhicule','total cost of the vehicle'));
  const pts=balance(L,i,pay,N,f);
  area('fig',[{pts,fill:'var(--teal)'}],pts.length-1);
  ROWS=amort(L,i,pay,N,f);
  MET=[[$('cap').textContent,pay,m2],[T('Montant financé','Amount financed'),L,m0],[T('Intérêts payés','Interest paid'),pay*N-L,m0],[T('Coût total du véhicule','Total cost of the vehicle'),pay*N+D+Tr,m0]];
},
celi(){
  const A=num('c-a'),tn=Math.min(99,num('c-n'))/100,tr=Math.min(99,num('c-r'))/100,g=num('c-g')/100,y=Math.round(num('c-y'));
  const grow=Math.pow(1+g,y),rrsp=A*grow*(1-tr),tfsa=A*(1-tn)*grow,d=Math.abs(rrsp-tfsa);
  const win=Math.abs(rrsp-tfsa)<.5?'eq':rrsp>tfsa?'rrsp':'tfsa';
  $('out').textContent=win==='eq'?T('Égalité','A tie'):win==='rrsp'?T('REER','RRSP'):T('CELI','TFSA');
  $('msg').textContent=win==='eq'?T('Avec le même taux d’imposition aujourd’hui et au retrait, les deux comptes donnent le même résultat.','With the same tax rate now and at withdrawal, both accounts give the same result.'):T(`Avantage de ${m0.format(d)} après ${y} ans, une fois l’impôt payé.`,`Ahead by ${m0.format(d)} after ${y} years, once tax is paid.`);
  const mx=Math.max(rrsp,tfsa,1);
  $('rows').innerHTML=bars([[T('REER, après impôt au retrait','RRSP, after tax at withdrawal'),m0.format(rrsp),rrsp/mx*100],[T('CELI, retrait libre d’impôt','TFSA, tax-free withdrawal'),m0.format(tfsa),tfsa/mx*100]]);
}};

{const m=document.querySelector('.menu-in'),cur=m&&m.querySelector('[aria-current]');if(cur&&cur.offsetLeft+cur.offsetWidth>m.clientWidth)m.scrollLeft=cur.offsetLeft-24}
const k=document.body.dataset.calc,run0=C[k];
if(run0){
  const KEY='cf-'+k+(EN?'-en':'-fr'),KA=KEY+'-A';let saved={},A=null;
  const store=(key,v)=>{try{v==null?localStorage.removeItem(key):localStorage.setItem(key,JSON.stringify(v))}catch(e){}};
  try{saved=JSON.parse(localStorage.getItem(KEY))||{};A=JSON.parse(localStorage.getItem(KA))}catch(e){}
  const tp=$('t-p');if(tp&&!tp.options.length){tp.innerHTML=PROV.map(p=>`<option value="${p[0]}">${EN?p[2]:p[1]}</option>`).join('');tp.value='ON'}
  const fields=[...document.querySelectorAll('form input,form select')];
  const defs={};for(const el of fields)defs[el.id]=el.value;
  const qs=new URLSearchParams(location.search),fromLink=fields.some(el=>qs.has(el.id));
  for(const el of fields){const v=fromLink?qs.get(el.id):saved[el.id];if(v!=null)el.value=v}
  const out=document.querySelector('.out');
  /* Barre d'outils : partager, imprimer, réinitialiser (+ comparer pour l'hypothèque et le prêt auto) */
  const cmp=k==='hypotheque'||k==='auto';
  const bar=document.createElement('div');bar.className='toolbar';
  bar.innerHTML=`<button type="button" data-a="share">${T('Partager ce calcul','Share this calculation')}</button><button type="button" data-a="print">${T('Imprimer / PDF','Print / PDF')}</button><button type="button" data-a="reset">${T('Réinitialiser','Reset')}</button>`+(cmp?`<button type="button" data-a="keep">${T('Mémoriser comme scénario A','Save as scenario A')}</button>`:'')+`<span class="msg" role="status" aria-live="polite"></span>`;
  out.appendChild(bar);
  let cmpBox=null;
  if(cmp){cmpBox=document.createElement('div');cmpBox.id='cmp';cmpBox.hidden=true;out.appendChild(cmpBox);
    const am=document.createElement('details');am.id='amort';am.innerHTML=`<summary>${T('Remboursement année par année : capital et intérêts cumulés','Year by year: cumulative principal and interest')}</summary><div class="scroll"><table><thead><tr><th>${T('Année','Year')}</th><th class="n">${T('Capital de l’année','Principal that year')}</th><th class="n">${T('Intérêts de l’année','Interest that year')}</th><th class="n">${T('Capital cumulé','Total principal')}</th><th class="n">${T('Intérêts cumulés','Total interest')}</th><th class="n">${T('Solde','Balance')}</th></tr></thead><tbody></tbody></table></div>`;if(k==='hypotheque')am.open=true;out.appendChild(am)}
  const say=t=>{const m=bar.querySelector('.msg');m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>m.textContent='',4000)};
  const label=el=>(el.closest('label')?.childNodes[0]?.textContent||el.id).trim();
  const showVal=el=>{if(el.tagName==='SELECT')return el.options[el.selectedIndex]?.text;const nx=el.nextElementSibling,v=nf.format(+el.value||0);return v+(nx?.tagName==='SPAN'?' '+nx.textContent:nx?.classList.contains('u')?' '+nx.options[nx.selectedIndex].text:'')};
  function drawCmp(){if(!cmpBox)return;if(!A||!MET){cmpBox.hidden=true;return}
    cmpBox.hidden=false;
    const rows=MET.map(([l,v,f],j)=>{const a=A.met[j]?.[1]??0,d=v-a;return `<tr><td>${l}</td><td class="n">${f.format(a)}</td><td class="n">${f.format(v)}</td><td class="n ${d>0.5?'up':d<-0.5?'down':''}">${d>0?'+':''}${f.format(d)}</td></tr>`}).join('');
    cmpBox.innerHTML=`<h3>${T('Comparaison','Comparison')}</h3><p class="cap">${T('Scénario A','Scenario A')} : ${A.desc}</p><div class="scroll"><table><thead><tr><th></th><th class="n">${T('Scénario A','Scenario A')}</th><th class="n">${T('Actuel','Current')}</th><th class="n">${T('Écart','Difference')}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="cap">${T('Modifiez les champs pour comparer avec le scénario A.','Change the fields to compare with scenario A.')} <button type="button" class="link" data-a="clear">${T('Effacer le scénario A','Clear scenario A')}</button></p>`}
  const outEl=$('out');let last=null,first=true;
  const run=()=>{run0();showAmort();drawCmp();
    if(outEl&&last!==null&&outEl.textContent!==last){outEl.classList.remove('flash');void outEl.offsetWidth;outEl.classList.add('flash')}
    if(outEl)last=outEl.textContent;
    if(first){first=false;const f=$('fig');if(f)f.classList.add('drawn')}};
  out.addEventListener('click',async e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='share'){const p=new URLSearchParams();for(const el of fields)p.set(el.id,el.value);const url=location.origin+location.pathname+'?'+p;
      try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:document.title,url});return}await navigator.clipboard.writeText(url);say(T('Lien copié : collez-le où vous voulez.','Link copied: paste it anywhere.'))}catch(err){say(url)}}
    if(a==='print'){try{window.print()}catch(err){}}
    if(a==='reset'){for(const el of fields)el.value=defs[el.id];saved={};store(KEY,null);history.replaceState(null,'',location.pathname);run();say(T('Valeurs par défaut rétablies.','Defaults restored.'))}
    if(a==='keep'){A={met:MET.map(r=>[r[0],r[1]]),desc:fields.filter(el=>!el.classList.contains('u')).map(el=>`${label(el)} ${showVal(el)}`).join(' · ')};store(KA,A);drawCmp();say(T('Scénario A mémorisé : modifiez les champs pour comparer.','Scenario A saved: change the fields to compare.'));cmpBox.scrollIntoView({behavior:'smooth',block:'nearest'})}
    if(a==='clear'){A=null;store(KA,null);drawCmp()}});
  for(const el of fields)el.addEventListener('input',()=>{run();saved[el.id]=el.value;store(KEY,saved)});
  for(const f of document.querySelectorAll('form'))f.addEventListener('submit',e=>e.preventDefault());
  addEventListener('beforeprint',()=>{const d=$('amort');if(d)d.open=true});
  run();
}
}
