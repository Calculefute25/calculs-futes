/* Calculs futés — moteur partagé des calculatrices (FR/EN). La page indique sa calculatrice par <body data-calc="..."> */
{
const EN=/^en/i.test(document.documentElement.lang||'');
const LOC=EN?'en-CA':'fr-CA';
const T=(fr,en)=>EN?en:fr;
const $=id=>document.getElementById(id);
const m0=new Intl.NumberFormat(LOC,{style:'currency',currency:'CAD',maximumFractionDigits:0});
const m2=new Intl.NumberFormat(LOC,{style:'currency',currency:'CAD',minimumFractionDigits:2,maximumFractionDigits:2});
const nf=new Intl.NumberFormat(LOC,{maximumFractionDigits:3});
const pc=v=>nf.format(Math.round(v*1000)/1000)+(EN?"%":" %");
const pc1=v=>nf.format(Math.round(v*10)/10)+(EN?"%":" %");
/* Lecture tolérante : « 4,79 », « 4.79 », « 450 000 », « 450,000 » (anglais), « 25 $ » */
const parseNum=raw=>{let s=String(raw??'').trim().replace(/[\s  $%]/g,'');if(!s)return 0;
  const lc=s.lastIndexOf(','),ld=s.lastIndexOf('.');
  if(lc>-1&&ld>-1)s=lc>ld?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(lc>-1)s=(EN&&/^\d{1,3}(,\d{3})+$/.test(s))?s.replace(/,/g,''):s.replace(',','.');
  const v=parseFloat(s);return isFinite(v)?v:0};
const num=id=>{const e=$(id);return e?Math.max(0,parseNum(e.value)):0};
const fmtIn=v=>{const t=String(Math.round(v*1e6)/1e6);return EN?t:t.replace('.',',')};
const stat=(v,l)=>`<div><b>${v}</b><small>${l}</small></div>`;
const dur=m=>{m=Math.round(m);const y=Math.floor(m/12),r=m%12;
  const yy=y?(EN?`${y} year${y>1?'s':''}`:`${y} an${y>1?'s':''}`):'';const rr=r?(EN?`${r} month${r>1?'s':''}`:`${r} mois`):'';
  return [yy,rr].filter(Boolean).join(' ')||T('0 mois','0 months')};
const short=v=>EN?(v>=1e6?'$'+(v/1e6).toFixed(1)+'M':v>=1e3?'$'+Math.round(v/1e3)+'k':'$'+Math.round(v))
                 :(v>=1e6?(v/1e6).toFixed(1).replace('.',',')+' M$':v>=1e3?Math.round(v/1e3)+' k$':Math.round(v)+' $');
const YRS=T('ans','yrs');
const bars=rows=>rows.map(([l,v,w,extra])=>`<div class="row"><div class="t"><span>${l}</span><span>${v}${extra?` <small style="color:var(--mute);font-weight:400">${extra}</small>`:''}</span></div><div class="bar"><i style="width:${Math.max(0,Math.min(100,w))}%"></i></div></div>`).join('');
const warn=t=>`<span class="warn">${t}</span>`;
let PLAIN='';

/* Graphique en aires cumulées : series=[{pts,fill,stroke}] ; un point par année */
let ro=null,drawFn=null;
/* Description du graphique pour les lecteurs d'écran */
const figLab=(s,t)=>{s.dataset.l??=s.getAttribute('aria-label')||'';s.setAttribute('aria-label',s.dataset.l+(t?(EN?': ':'\u00a0: ')+t:''))};
const noFig=()=>{const s=$('fig');drawFn=null;s.innerHTML='';figLab(s,T('aucune donnée à afficher','no data to show'))};
function area(svgId,series,xMax){
  const s=$(svgId);if(!s)return;
  {const p=series[series.length-1].pts,e=p.length-1,h=Math.floor(e/2);
   figLab(s,[`${m0.format(p[0])} ${T('au début','at the start')}`,...(h?[`${m0.format(p[h])} ${EN?`after ${h} year${h>1?'s':''}`:`après ${h} an${h>1?'s':''}`}`]:[]),`${m0.format(p[e])} ${T('à la fin','at the end')}`].join(', '))}
  drawFn=()=>{
    const W=s.clientWidth,H=s.clientHeight;if(!W||!H)return;
    const small=W<520,L=small?54:64,R=12,Tp=12,B=30;
    const top=Math.max(1,...series[series.length-1].pts);
    const n=series[0].pts.length-1||1;
    const X=i=>L+(W-L-R)*i/n,Y=v=>Tp+(H-Tp-B)*(1-v/top);
    let g='';
    for(let k=0;k<=4;k++){const v=top*k/4,y=Y(v);g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--rule)"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="12" fill="var(--mute)">${short(v)}</text>`}
    xMax=Math.max(1,xMax);const ticks=Math.min(small?3:6,xMax);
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
const rawMonths=id=>{const v=num(id),u=$(id+'u');return u&&u.value==='m'?v:v*12};
const months=id=>Math.max(1,Math.round(rawMonths(id)));
const balance=(P,i,pay,N,f)=>{const pts=[P];let b=P;for(let k=1;k<=N;k++){b=Math.max(0,b*(1+i)-pay);if(k%f===0||k===N)pts.push(b)}return pts};
/* Échéancier : paiement régulier + versement annuel facultatif → lignes annuelles [année, capital, intérêts, capital cumulé, intérêts cumulés, solde] */
function sim(P,i,pay,lump,f,maxK){
  let b=P,k=0,ip=0,cp=0,ci=0,cc=0,tot=0;const rows=[],pts=[P];
  if(P<=0)return{rows,pts:[0,0],K:0,int:0,b:0};
  if(pay<=P*i+1e-9)return null;
  while(b>0.005&&k<maxK){k++;const it=b*i,pr=Math.min(b,pay-it);tot+=it;ip+=it;cp+=pr;b-=pr;
    if(k%f===0&&lump>0&&b>0.005){const l=Math.min(b,lump);b-=l;cp+=l}
    if(k%f===0||b<=0.005||k===maxK){cc+=cp;ci+=ip;rows.push([Math.ceil(k/f),cp,ip,cc,ci,Math.max(0,b)]);pts.push(Math.max(0,b));ip=0;cp=0}}
  return{rows,pts,K:k,int:tot,b:Math.max(0,b)};
}
const amort=(P,i,pay,N,f)=>sim(P,i,pay,0,f,N)?.rows||[];
const pl=(n,fr,en)=>EN?`${n} ${en}${n>1?'s':''}`:`${n} ${fr}`;
/* Apport initial saisi en $ ou en % du prix (sélecteur id+'u') */
const down=(id,base)=>{const v=num(id),u=$(id+'u');return Math.min(base,u&&u.value==='%'?base*Math.min(100,v)/100:v)};
/* Mise de fonds minimale au Canada et prime d'assurance SCHL (barème des propriétaires-occupants) */
const minDown=V=>V<=5e5?V*.05:V<1.5e6?25000+(V-5e5)*.1:V*.2;
const premRate=(ltv,long)=>ltv<=.8?0:(ltv<=.85?.028:ltv<=.9?.031:.04)+(long?.002:0);/* long : amortissement de plus de 25 ans, majoration SCHL de 0,20 point */
/* Test de résistance du BSIF : le plus élevé entre taux + 2 % et 5,25 % */
const qualRate=r=>Math.max(r+.02,.0525);
let MET=null,ROWS=null;/* indicateurs (comparaison) et lignes d'amortissement de la calculatrice courante */
function showAmort(){const box=$('amort');if(!box||!ROWS)return;
  box.querySelector('tbody').innerHTML=ROWS.map(([y,c,it,cc,ci,b])=>`<tr><th scope="row">${y}</th><td class="n">${m0.format(c)}</td><td class="n">${m0.format(it)}</td><td class="n"><b>${m0.format(cc)}</b></td><td class="n"><b>${m0.format(ci)}</b></td><td class="n">${m0.format(b)}</td></tr>`).join('')}

/* Taux de taxe de vente vérifiés auprès de l'ARC (canada.ca), décembre 2026 */
const PROV=[
 ['AB','Alberta','Alberta',5,0,0,''],['BC','Colombie-Britannique','British Columbia',5,0,7,T('TVP','PST')],
 ['MB','Manitoba','Manitoba',5,0,7,T('TVD','RST')],['NB','Nouveau-Brunswick','New Brunswick',0,15,0,''],
 ['NL','Terre-Neuve-et-Labrador','Newfoundland and Labrador',0,15,0,''],['NS','Nouvelle-Écosse','Nova Scotia',0,14,0,''],
 ['NT','Territoires du Nord-Ouest','Northwest Territories',5,0,0,''],['NU','Nunavut','Nunavut',5,0,0,''],
 ['ON','Ontario','Ontario',0,13,0,''],['PE','Île-du-Prince-Édouard','Prince Edward Island',0,15,0,''],
 ['QC','Québec','Quebec',5,0,9.975,T('TVQ','QST')],['SK','Saskatchewan','Saskatchewan',5,0,6,T('TVP','PST')],['YT','Yukon','Yukon',5,0,0,'']];
const PREP={QC:'au Québec',MB:'au Manitoba',NB:'au Nouveau-Brunswick',NU:'au Nunavut',YT:'au Yukon',NT:'dans les Territoires du Nord-Ouest',PE:'à l’Île-du-Prince-Édouard',NL:'à Terre-Neuve-et-Labrador'};
const FREQW={12:T('par mois','a month'),24:T('deux fois par mois','twice a month'),26:T('aux deux semaines','every two weeks'),52:T('par semaine','a week')};
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);

const C={
hypotheque(){
  const V=num('h-v'),D=down('h-d',V),base=Math.max(0,V-D),r=num('h-r')/100;
  const Mraw=rawMonths('h-y'),M=Math.min(480,Math.max(1,Math.round(Mraw)));
  const fv=$('h-f').value,f=parseInt(fv,10)||12,acc=/a$/.test(fv),tm=Math.min(+$('h-t').value*12,M);
  const X=num('h-x'),LS=num('h-l');
  const mn=minDown(V),ok=D+0.5>=mn,pr=ok&&V<1.5e6&&V>0?premRate(base/V,M>300):0,prem=base*pr,P=base+prem,dp=V?D/V*100:0;
  const i=effRate(r,f,2),n=Math.max(1,Math.round(M/12*f));
  const regular=payment(P,i,n);
  const pay=acc?payment(P,effRate(r,12,2),M)/(f===26?2:4):regular;
  $('h-lab').textContent={12:T('Paiement mensuel','Monthly payment'),24:T('Paiement deux fois par mois','Semi-monthly payment'),26:acc?T('Paiement aux deux semaines accéléré','Accelerated bi-weekly payment'):T('Paiement aux deux semaines','Bi-weekly payment'),52:acc?T('Paiement hebdomadaire accéléré','Accelerated weekly payment'):T('Paiement hebdomadaire','Weekly payment')}[f];
  $('out').textContent=m2.format(pay||0);
  /* Messages : mise de fonds, règles d'amortissement */
  const msg=[];
  if(V){if(!ok)msg.push(warn(T(`Mise de fonds trop basse : il faut au moins ${m0.format(mn)} pour ce prix.`,`Down payment too low: you need at least ${m0.format(mn)} at this price.`)));
    else msg.push(T(`Mise de fonds : ${m0.format(D)} (${pc1(dp)})`,`Down payment: ${m0.format(D)} (${pc1(dp)})`)+(pr?T(` · prime SCHL de ${pc(pr*100)} ajoutée au prêt`,` · ${pc(pr*100)} CMHC premium added to the loan`):''))}
  if(Mraw<1)msg.push(warn(T('Entrez un amortissement d’au moins 1 mois.','Enter an amortization of at least 1 month.')));
  if(Mraw>480)msg.push(warn(T('Amortissement limité à 40 ans dans le calcul.','Amortization capped at 40 years in the calculation.')));
  if(pr&&M>360)msg.push(warn(T('Un prêt assuré (moins de 20 % de mise de fonds) ne peut pas dépasser 30 ans.','An insured mortgage (under 20% down) cannot exceed 30 years.')));
  else if(pr&&M>300)msg.push(T('Prêt assuré sur plus de 25 ans : permis seulement pour un premier achat ou une construction neuve.','Insured mortgage over 25 years: only allowed for a first-time buyer or a newly built home.'));
  else if(!pr&&M>360&&V)msg.push(T('La plupart des prêteurs limitent l’amortissement à 30 ans.','Most lenders cap amortization at 30 years.'));
  $('h-msg').innerHTML=msg.join(' · ');
  /* Échéanciers : avec options (accéléré, versements) et sans, pour mesurer l'économie */
  const S=sim(P,i,pay+X,LS,f,n*3)||{rows:[],pts:[P],K:n,int:0,b:P},S0=sim(P,i,regular,0,f,n+2)||S;
  const kt=Math.round(tm/12*f),St=sim(P,i,pay+X,LS,f,kt)||S,bt=St.b,it=St.int,ty=tm/12;
  const tl=Number.isInteger(ty)?pl(ty,'ans','year').replace(/^1 ans$/,'1 an'):dur(tm);
  const totMonths=S.K*12/f,faster=(acc||X||LS)&&P>0,saved=S0.int-S.int;
  $('stats').innerHTML=stat(m0.format(P),T('montant du prêt'+(prem?' (prime incluse)':''),'loan amount'+(prem?' (premium included)':'')))+(prem?stat(m0.format(prem),T('prime d’assurance SCHL','CMHC insurance premium')):'')
    +stat(m0.format(bt),T(`solde à la fin du terme (${tl})`,`balance at end of term (${tl})`))+stat(m0.format(it),T('intérêts payés pendant le terme','interest paid during the term'))
    +stat(m0.format(S.int),T('intérêts sur toute la durée','interest over the life of the loan'))
    +(faster?stat(dur(totMonths),T('durée réelle du remboursement','actual payoff time'))+stat(m0.format(Math.max(0,saved)),T('intérêts économisés','interest saved')):'')
    +(f===12?'':stat(m0.format(pay*f/12),T('équivalent par mois','monthly equivalent')))
    +stat(pc(qualRate(r)*100),T('taux du test de résistance','stress-test qualifying rate'));
  area('fig',[{pts:S.pts,fill:'var(--teal)'}],S.pts.length-1);
  ROWS=S.rows;
  MET=[[$('h-lab').textContent,pay,m2],[T('Montant du prêt','Loan amount'),P,m0],[T('Solde à la fin du terme','Balance at end of term'),bt,m0],[T('Intérêts pendant le terme','Interest during the term'),it,m0],[T('Intérêts sur toute la durée','Interest over the life of the loan'),S.int,m0]];
  PLAIN=!V||!P?T('Entrez le prix de la propriété pour voir votre paiement.','Enter the purchase price to see your payment.')
    :T(`Pour une propriété de ${m0.format(V)} avec ${m0.format(D)} de mise de fonds, vous empruntez ${m0.format(P)}${prem?' (prime SCHL incluse)':''}. Vous paierez ${m2.format(pay+X)} ${FREQW[f]} pendant environ ${dur(totMonths)}. Au total, les intérêts coûteront ${m0.format(S.int)}, soit ${Math.round(S.int/P*100)} % de la somme empruntée.${faster&&saved>0?` Vos choix vous font économiser ${m0.format(saved)} d’intérêts.`:''}`,
       `For a ${m0.format(V)} home with ${m0.format(D)} down, you borrow ${m0.format(P)}${prem?' (CMHC premium included)':''}. You will pay ${m2.format(pay+X)} ${FREQW[f]} for about ${dur(totMonths)}. In total, interest will cost ${m0.format(S.int)}, or ${Math.round(S.int/P*100)}% of the amount borrowed.${faster&&saved>0?` Your choices save you ${m0.format(saved)} in interest.`:''}`);
},
capacite(){
  const I=num('k-i'),Dt=num('k-d'),D=num('k-a'),r=num('k-r')/100,Y=+$('k-y').value,hc=num('k-t')/12+num('k-c')+num('k-f')*.5;
  const Im=I/12,q=qualRate(r),qi=effRate(q,12,2),n=Y*12;
  const maxG=.39*Im-hc,maxT=.44*Im-hc-Dt,maxPI=Math.min(maxG,maxT);
  if(!I||maxPI<=0){$('out').textContent='—';$('k-msg').innerHTML=warn(T('Avec ces montants, les frais de logement et les dettes dépassent déjà les limites des prêteurs.','With these amounts, housing costs and debts already exceed lenders’ limits.'));$('stats').innerHTML='';$('rows').innerHTML='';
    PLAIN=I?T('Réduire vos autres dettes ou augmenter le revenu du ménage permettrait de vous qualifier.','Lowering your other debts or raising household income would help you qualify.'):T('Entrez le revenu brut annuel du ménage.','Enter the household gross annual income.');return}
  const Lq=maxPI*(1-Math.pow(1+qi,-n))/qi;
  const feas=p=>{if(p<=D)return true;if(D+.5<minDown(p))return'down';const base=p-D,ins=D/p<.2;if(ins&&(p>=1.5e6||Y>30))return'down';const L=ins?base*(1+premRate(base/p,Y>25)):base;return L<=Lq?true:'income'};
  let p=D;for(let x=D,stop=D+Lq*1.05+100;x<=stop;x+=100)if(feas(x)===true)p=x;
  const why=feas(p+100),base=p-D,ins=p>0&&D<.2*p,pr=ins?premRate(base/p,Y>25):0,L=base*(1+pr),pay=payment(L,effRate(r,12,2),n);
  const gds=Im?(payment(L,qi,n)+hc)/Im*100:0,tds=gds+(Im?Dt/Im*100:0);
  $('out').textContent=m0.format(p);
  const lim=why==='down'?T('Votre mise de fonds fixe la limite : le minimum exigé augmente avec le prix.','Your down payment sets the limit: the required minimum rises with the price.')
    :maxG<maxT?T('Vos frais de logement fixent la limite (ABD de 39 %).','Your housing costs set the limit (39% GDS).'):T('Vos autres dettes fixent la limite (ATD de 44 %).','Your other debts set the limit (44% TDS).');
  $('k-msg').innerHTML=lim+(ins&&Y>25?' · '+T('30 ans avec moins de 20 % : premier achat ou construction neuve seulement.','30 years with under 20% down: first-time buyers or new builds only.'):'');
  $('stats').innerHTML=stat(m0.format(L),T('prêt hypothécaire'+(pr?' (prime incluse)':''),'mortgage'+(pr?' (premium included)':'')))+stat(m2.format(pay),T(`paiement mensuel à ${pc(r*100)}`,`monthly payment at ${pc(r*100)}`))
    +stat(p?pc1(D/p*100):'—',T('mise de fonds','down payment'))+stat(pc(q*100),T('taux du test de résistance','stress-test rate'))+(pr?stat(m0.format(base*pr),T('prime SCHL','CMHC premium')):'');
  $('rows').innerHTML=bars([[T('ABD : frais de logement','GDS: housing costs'),pc(gds),gds/39*100,T('(limite 39 %)','(limit 39%)')],[T('ATD : logement et dettes','TDS: housing and debts'),pc(tds),tds/44*100,T('(limite 44 %)','(limit 44%)')]]);
  PLAIN=T(`Avec un revenu de ${m0.format(I)} par année et ${m0.format(D)} de mise de fonds, vous pourriez viser une propriété d’environ ${m0.format(p)}. Le prêt serait de ${m0.format(L)}, avec un paiement d’environ ${m2.format(pay)} par mois au taux de ${pc(r*100)}. Les prêteurs vérifieront que vous pourriez payer à ${pc(q*100)}.`,
    `With an income of ${m0.format(I)} a year and ${m0.format(D)} down, you could aim for a home of about ${m0.format(p)}. The mortgage would be ${m0.format(L)}, with a payment of about ${m2.format(pay)} a month at ${pc(r*100)}. Lenders will check that you could pay at ${pc(q*100)}.`);
},
epargne(){
  /* Limites : 100 ans et 100 % par année, pour éviter un résultat infini */
  const Mr=months('e-y'),rr=num('e-r')/100,over=Mr>1200||rr>1;
  const P=num('e-p'),Cm=num('e-c'),r=Math.min(1,rr),M=Math.min(1200,Mr),i=r/12,inf=num('e-i')/100;
  let v=P,dep=P;const pv=[P],pd=[P];
  for(let m=1;m<=M;m++){v=v*(1+i)+Cm;dep+=Cm;if(m%12===0||m===M){pv.push(v);pd.push(dep)}}
  const y=pv.length-1,real=v/Math.pow(1+inf,M/12);
  $('out').textContent=m0.format(v);
  $('stats').innerHTML=stat(m0.format(dep),T('versé par vous','paid in by you'))+stat(m0.format(v-dep),T('intérêts gagnés','interest earned'))+stat(v?Math.round((v-dep)/v*100)+(EN?'%':' %'):'—',T('part due aux intérêts','share from interest'))+(inf?stat(m0.format(real),T('en dollars d’aujourd’hui','in today’s dollars')):'');
  area('fig',[{pts:pd,fill:'var(--soft)',stroke:'var(--teal)'},{pts:pv,fill:'var(--teal)'}],y);
  PLAIN=T(`En plaçant ${m0.format(P)} aujourd’hui puis ${m0.format(Cm)} chaque mois pendant ${dur(M)} à ${pc(r*100)} par année, vous aurez environ ${m0.format(v)}. De ce montant, ${m0.format(dep)} vient de vous et ${m0.format(v-dep)} des intérêts.${inf?` Avec ${pc(inf*100)} d’inflation, cela équivaut à ${m0.format(real)} d’aujourd’hui.`:''}`,
    `Investing ${m0.format(P)} today and then ${m0.format(Cm)} every month for ${dur(M)} at ${pc(r*100)} a year, you will have about ${m0.format(v)}. Of that, ${m0.format(dep)} comes from you and ${m0.format(v-dep)} from interest.${inf?` With ${pc(inf*100)} inflation, that is worth ${m0.format(real)} in today’s money.`:''}`);
  if(over)PLAIN+=T(' Le calcul est limité à 100 ans et à 100 % par année.',' The calculation is capped at 100 years and 100% a year.');
},
dette(){
  const B0=num('d-b'),I0=Math.min(B0,num('d-i')),B=B0-I0,i=num('d-r')/100/12,M=num('d-m'),tg=Math.max(1,Math.round(num('d-t')));
  const need=payment(B,i,tg);
  $('need').textContent=B?m2.format(need):'—';
  $('needlab').textContent=T(`par mois pour rembourser en ${dur(tg)}`,`per month to pay it off in ${dur(tg)}`);
  const lump=I0?stat(m0.format(I0),T('versement initial','upfront payment'))+stat(m0.format(B),T('solde après le versement','balance after the payment')):'';
  if(!B){$('out').textContent=T('0 mois','0 months');$('stats').innerHTML=lump;noFig();PLAIN=B0?T('Votre versement initial rembourse toute la dette.','Your upfront payment clears the whole debt.'):T('Entrez le solde de la dette.','Enter the debt balance.');return}
  if(M<=B*i||!M){$('out').innerHTML=warn(T('jamais','never'));
    $('stats').innerHTML=lump+stat(m2.format(B*i),T('intérêts chaque mois','interest each month'))+stat(m2.format(Math.max(1,B*i+1)),T('paiement minimum pour avancer','minimum payment to make progress'));noFig();
    PLAIN=T(`À ${m2.format(M)} par mois, vous ne couvrez pas les intérêts (${m2.format(B*i)} par mois) : la dette ne baissera jamais. Il faudrait payer, par exemple, ${m2.format(need)} par mois pour en finir en ${dur(tg)}.`,`At ${m2.format(M)} a month, you don’t cover the interest (${m2.format(B*i)} a month): the debt will never go down. You would need to pay, for example, ${m2.format(need)} a month to be done in ${dur(tg)}.`);return}
  let b=B,m=0,int=0;const pts=[B];
  while(b>0.005&&m<1200){const it=b*i;int+=it;b=b+it-M;m++;if(m%12===0)pts.push(Math.max(0,b))}
  if(b>0.005){$('out').textContent=T('plus de 100 ans','over 100 years');$('stats').innerHTML=lump+stat(m2.format(need),T(`par mois pour finir en ${dur(tg)}`,`a month to finish in ${dur(tg)}`));area('fig',[{pts,fill:'var(--teal)'}],pts.length-1);
    PLAIN=T('Votre paiement couvre à peine les intérêts : la dette mettrait plus de 100 ans à disparaître.','Your payment barely covers the interest: the debt would take over 100 years to clear.');return}
  if(m%12)pts.push(0);
  $('out').textContent=dur(m);
  $('stats').innerHTML=lump+stat(m0.format(int),T('intérêts payés','interest paid'))+stat(m0.format(B0+int),T('total remboursé','total repaid'))+stat(m0.format(need*tg-B),T(`intérêts si remboursé en ${dur(tg)}`,`interest if paid off in ${dur(tg)}`));
  area('fig',[{pts,fill:'var(--teal)'}],pts.length-1);
  PLAIN=T(`En payant ${m2.format(M)} par mois, votre dette de ${m0.format(B)} sera remboursée dans ${dur(m)}, avec ${m0.format(int)} d’intérêts. Pour en finir en ${dur(tg)}, il faudrait payer ${m2.format(need)} par mois.`,
    `Paying ${m2.format(M)} a month, your ${m0.format(B)} debt will be paid off in ${dur(m)}, with ${m0.format(int)} in interest. To be done in ${dur(tg)}, you would need to pay ${m2.format(need)} a month.`);
},
budget(){
  const I=num('b-i'),N=num('b-n'),W=num('b-w'),S=I-N-W;
  $('out').textContent=m0.format(S);
  const p=v=>I?Math.round(v/I*100):0,P=v=>p(v)+(EN?'%':' %');
  $('msg').textContent=!I?T('Entrez votre revenu net.','Enter your take-home pay.'):S<0?T(`Vos dépenses dépassent votre revenu de ${m0.format(-S)} par mois.`,`Your spending is ${m0.format(-S)} a month higher than your income.`):p(S)>=20?T(`Vous mettez ${P(S)} de côté : objectif de 20 % atteint.`,`You set aside ${P(S)}: the 20% goal is met.`):T(`Vous mettez ${P(S)} de côté ; il manque ${m0.format(I*.2-S)} par mois pour atteindre 20 %.`,`You set aside ${P(S)}; you need ${m0.format(I*.2-S)} more per month to reach 20%.`);
  $('rows').innerHTML=bars([[T('Besoins','Needs'),N,.5],[T('Envies','Wants'),W,.3],[T('Épargne et dettes','Savings and debt'),Math.max(0,S),.2]].map(([l,v,t])=>[l,`${m0.format(v)} · ${P(v)}`,p(v),`(${T('cible','target')} ${t*100}${EN?'%':' %'} = ${m0.format(I*t)})`]));
},
salaire(){
  const a=num('s-a'),u=$('s-u').value,h=Math.max(1,num('s-h')),w=Math.min(53,Math.max(1,num('s-w')));
  const f={hour:h*w,day:w*5,week:w,two:w/2,semi:24,month:12,year:1}[u];
  const Y=a*f,H=Y/(h*w);
  const toYear=u!=='year';
  $('cap').textContent=toYear?T('Salaire annuel brut','Gross annual salary'):T('Taux horaire brut','Gross hourly rate');
  $('out').textContent=toYear?m0.format(Y):m2.format(H);
  const rows=[[T('Horaire','Hourly'),H],[T('Quotidien (5 jours par semaine)','Daily (5 days a week)'),Y/(w*5)],[T('Hebdomadaire','Weekly'),Y/w],[T('Aux deux semaines','Every two weeks'),Y/w*2],[T('Deux fois par mois','Twice a month'),Y/24],[T('Mensuel','Monthly'),Y/12],[T('Annuel','Annual'),Y]];
  $('tbl').innerHTML=rows.map(([l,v])=>`<tr><th scope="row">${l}</th><td class="n">${m2.format(v)}</td></tr>`).join('');
  PLAIN=T(`Pour ${nf.format(h)} heures par semaine et ${nf.format(w)} semaines payées, cela représente ${m0.format(Y)} par année, soit ${m2.format(H)} de l’heure et ${m0.format(Y/12)} par mois, avant impôts et retenues.`,
    `At ${nf.format(h)} hours a week and ${nf.format(w)} paid weeks, that is ${m0.format(Y)} a year, or ${m2.format(H)} an hour and ${m0.format(Y/12)} a month, before tax and deductions.`);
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
  $('tbl').innerHTML=[[T('Montant avant taxes','Amount before tax'),base],...parts,[T('Total des taxes','Total tax')+' ('+pc(rate)+')',total-base],[T('Total','Total'),total]].map(([l,v],k,arr)=>`<tr${k===arr.length-1?' style="font-weight:600"':''}><th scope="row"${k===arr.length-1?' style="font-weight:600"':''}>${l}</th><td class="n">${m2.format(v)}</td></tr>`).join('');
  PLAIN=T(`${cap1(PREP[c]||'en '+fr)}, un achat de ${m2.format(base)} coûte ${m2.format(total)} avec les taxes (${pc(rate)}), dont ${m2.format(total-base)} de taxes.`,`In ${en}, a ${m2.format(base)} purchase costs ${m2.format(total)} with tax (${pc(rate)}), including ${m2.format(total-base)} in tax.`);
},
auto(){
  const P=num('a-p'),D=down('a-d',P),Tr=num('a-t'),r=num('a-r')/100,nr=num('a-n'),n=Math.min(120,Math.max(1,Math.round(nr))),f=+$('a-f').value;
  const L=Math.max(0,P-D-Tr),i=effRate(r,f,12),N=Math.max(1,Math.round(n/12*f)),pay=payment(L,i,N);
  $('cap').textContent={12:T('Paiement mensuel','Monthly payment'),26:T('Paiement aux deux semaines','Bi-weekly payment'),52:T('Paiement hebdomadaire','Weekly payment')}[f];
  $('out').textContent=m2.format(pay||0);
  $('stats').innerHTML=stat(m0.format(D),T('apport initial','down payment'))+stat(m0.format(L),T('montant financé','amount financed'))+stat(m0.format(pay*N-L),T('intérêts payés','interest paid'))+stat(m0.format(pay*N+D+Tr),T('coût total du véhicule','total cost of the vehicle'));
  const pts=balance(L,i,pay,N,f);
  area('fig',[{pts,fill:'var(--teal)'}],pts.length-1);
  ROWS=amort(L,i,pay,N,f);
  MET=[[$('cap').textContent,pay,m2],[T('Montant financé','Amount financed'),L,m0],[T('Intérêts payés','Interest paid'),pay*N-L,m0],[T('Coût total du véhicule','Total cost of the vehicle'),pay*N+D+Tr,m0]];
  PLAIN=!L?T('L’apport et l’échange couvrent tout le prix : aucun financement nécessaire.','Your down payment and trade-in cover the whole price: no financing needed.')
    :T(`Vous financez ${m0.format(L)} et paierez ${m2.format(pay)} ${FREQW[f]} pendant ${dur(n)}. Les intérêts coûteront ${m0.format(pay*N-L)} ; le véhicule vous reviendra à ${m0.format(pay*N+D+Tr)} au total.${nr>120?' La durée est limitée à 120 mois.':''}`,
       `You finance ${m0.format(L)} and will pay ${m2.format(pay)} ${FREQW[f]} for ${dur(n)}. Interest will cost ${m0.format(pay*N-L)}; the vehicle will cost you ${m0.format(pay*N+D+Tr)} in total.${nr>120?' The term is capped at 120 months.':''}`);
},
celi(){
  const A=num('c-a'),tn=Math.min(99,num('c-n'))/100,tr=Math.min(99,num('c-r'))/100,gr=num('c-g')/100,yr=Math.round(num('c-y')),g=Math.min(1,gr),y=Math.min(100,yr);
  const grow=Math.pow(1+g,y),rrsp=A*grow*(1-tr),tfsa=A*(1-tn)*grow,d=Math.abs(rrsp-tfsa);
  const win=Math.abs(rrsp-tfsa)<.5?'eq':rrsp>tfsa?'rrsp':'tfsa';
  $('out').textContent=win==='eq'?T('Égalité','A tie'):win==='rrsp'?T('REER','RRSP'):T('CELI','TFSA');
  $('msg').textContent=win==='eq'?T('Avec le même taux d’imposition aujourd’hui et au retrait, les deux comptes donnent le même résultat.','With the same tax rate now and at withdrawal, both accounts give the same result.'):T(`Avantage de ${m0.format(d)} après ${y} ans, une fois l’impôt payé.`,`Ahead by ${m0.format(d)} after ${y} years, once tax is paid.`);
  if(yr>100||gr>1)$('msg').textContent+=T(' Le calcul est limité à 100 ans et à 100 % par année.',' The calculation is capped at 100 years and 100% a year.');
  const mx=Math.max(rrsp,tfsa,1);
  $('rows').innerHTML=bars([[T('REER, après impôt au retrait','RRSP, after tax at withdrawal'),m0.format(rrsp),rrsp/mx*100],[T('CELI, retrait libre d’impôt','TFSA, tax-free withdrawal'),m0.format(tfsa),tfsa/mx*100]]);
}};

{const m=document.querySelector('.menu-in'),cur=m&&m.querySelector('[aria-current]');if(cur&&cur.offsetLeft+cur.offsetWidth>m.clientWidth)m.scrollLeft=cur.offsetLeft-24}
/* Aide « ? » sur chaque champ */
document.addEventListener('click',e=>{const q=e.target.closest('button.q');if(!q)return;const h=$(q.getAttribute('aria-controls'));if(!h)return;const open=h.hidden;h.hidden=!open;q.setAttribute('aria-expanded',String(open))});
const k=document.body.dataset.calc,run0=C[k];
if(run0){
  const KEY='cf-'+k+(EN?'-en':'-fr'),KA=KEY+'-A';let saved={},A=null;
  const store=(key,v)=>{try{v==null?localStorage.removeItem(key):localStorage.setItem(key,JSON.stringify(v))}catch(e){}};
  try{saved=JSON.parse(localStorage.getItem(KEY))||{};A=JSON.parse(localStorage.getItem(KA))}catch(e){}
  const tp=$('t-p');if(tp&&!tp.options.length){tp.innerHTML=PROV.map(p=>`<option value="${p[0]}">${EN?p[2]:p[1]}</option>`).join('');tp.value='ON'}
  const fields=[...document.querySelectorAll('form input,form select')];
  const defs={};for(const el of fields)defs[el.id]=el.value;
  const qs=new URLSearchParams(location.search);
  if(qs.has('h-p')&&!qs.has('h-v')){qs.set('h-v',String(parseNum(qs.get('h-p'))*1.25));qs.set('h-d','20');qs.set('h-du','%')}/* anciens liens partagés */
  const fromLink=fields.some(el=>qs.has(el.id));
  for(const el of fields){const v=fromLink?qs.get(el.id):saved[el.id];if(v!=null){if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===v))continue;el.value=v}}
  /* Options avancées ouvertes si une valeur a été modifiée */
  for(const d of document.querySelectorAll('details.opt'))if([...d.querySelectorAll('input,select')].some(el=>el.value!==defs[el.id]))d.open=true;
  const out=document.querySelector('.out'),outEl=$('out');
  /* Résumé en langage clair, annoncé par les lecteurs d'écran */
  const plain=document.createElement('p');plain.className='plain';plain.id='plain';
  const hasPlain=!['budget','celi'].includes(k);
  if(hasPlain)($('h-msg')||$('k-msg')||outEl).after(plain);
  /* Annonce vocale : une seule fois, quand la saisie s'arrête */
  const live=document.createElement('div');live.className='sr';live.setAttribute('role','status');out.after(live);
  const announce=()=>{clearTimeout(announce.t);announce.t=setTimeout(()=>{
    const t=[...document.querySelectorAll('.err,#h-msg .warn')].map(e=>e.textContent);
    t.push(hasPlain?PLAIN:`${out.querySelector('.cap')?.textContent||''} ${outEl.textContent}. ${$('msg')?.textContent||''}`);live.textContent=t.join(' ')},900)};
  for(const t of document.querySelectorAll('.tool .scroll')){t.tabIndex=0;t.setAttribute('role','region');t.setAttribute('aria-label',T('Tableau des résultats','Results table'))}
  /* Barre d'outils : partager, imprimer, réinitialiser (+ comparer et exporter pour l'hypothèque et le prêt auto) */
  const cmp=k==='hypotheque'||k==='auto';
  const bar=document.createElement('div');bar.className='toolbar';
  bar.innerHTML=`<button type="button" data-a="share">${T('Partager ce calcul','Share this calculation')}</button><button type="button" data-a="print">${T('Imprimer / PDF','Print / PDF')}</button><button type="button" data-a="reset">${T('Réinitialiser','Reset')}</button>`+(cmp?`<button type="button" data-a="keep">${T('Mémoriser comme scénario A','Save as scenario A')}</button><button type="button" data-a="csv">${T('Tableau en CSV (Excel)','Table as CSV (Excel)')}</button>`:'')+`<span class="msg" role="status" aria-live="polite"></span>`;
  out.appendChild(bar);
  /* Téléphone : rappel du résultat au-dessus du formulaire (affiché par calc.css) */
  const frm=document.querySelector('.tool form'),mini=document.createElement('button');mini.type='button';mini.className='mini';
  mini.innerHTML=`<span><span class="ml"></span><b></b></span><span class="det">${T('Voir le détail','See details')}</span>`;
  const boxF=document.createElement('div');frm.before(boxF);boxF.append(mini,frm);
  mini.addEventListener('click',()=>out.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));
  const drawMini=()=>{mini.querySelector('.ml').textContent=out.querySelector('.cap')?.textContent||'';mini.querySelector('b').textContent=outEl.textContent};
  let cmpBox=null;
  if(cmp){cmpBox=document.createElement('div');cmpBox.id='cmp';cmpBox.hidden=true;out.appendChild(cmpBox);
    const am=document.createElement('details');am.id='amort';am.innerHTML=`<summary>${T('Remboursement année par année : capital et intérêts cumulés','Year by year: cumulative principal and interest')}</summary><div class="scroll" tabindex="0" role="region" aria-label="${T('Tableau d’amortissement','Amortization table')}"><table><thead><tr><th scope="col">${T('Année','Year')}</th><th scope="col" class="n">${T('Capital de l’année','Principal that year')}</th><th scope="col" class="n">${T('Intérêts de l’année','Interest that year')}</th><th scope="col" class="n">${T('Capital cumulé','Total principal')}</th><th scope="col" class="n">${T('Intérêts cumulés','Total interest')}</th><th scope="col" class="n">${T('Solde','Balance')}</th></tr></thead><tbody></tbody></table></div>`;if(k==='hypotheque')am.open=true;out.appendChild(am)}
  const say=t=>{const m=bar.querySelector('.msg');m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>m.textContent='',8000)};
  const label=el=>(document.querySelector(`label[for="${el.id}"]`)?.textContent||el.getAttribute('aria-label')||el.id).trim();
  const showVal=el=>{if(el.tagName==='SELECT')return el.options[el.selectedIndex]?.text;const nx=el.nextElementSibling,v=nf.format(parseNum(el.value));return v+(nx?.tagName==='SPAN'?' '+nx.textContent:nx?.classList.contains('u')?' '+nx.options[nx.selectedIndex].text:'')};
  function drawCmp(){if(!cmpBox)return;if(!A||!MET){cmpBox.hidden=true;return}
    cmpBox.hidden=false;
    const rows=MET.map(([l,v,f],j)=>{const a=A.met[j]?.[1]??0,d=v-a;return `<tr><th scope="row">${l}</th><td class="n">${f.format(a)}</td><td class="n">${f.format(v)}</td><td class="n ${d>0.5?'up':d<-0.5?'down':''}">${d>0?'+':''}${f.format(d)}</td></tr>`}).join('');
    cmpBox.innerHTML=`<h2>${T('Comparaison','Comparison')}</h2><p class="cap">${T('Scénario A','Scenario A')} : ${A.desc}</p><div class="scroll" tabindex="0" role="region" aria-label="${T('Tableau de comparaison','Comparison table')}"><table><thead><tr><td></td><th scope="col" class="n">${T('Scénario A','Scenario A')}</th><th scope="col" class="n">${T('Actuel','Current')}</th><th scope="col" class="n">${T('Écart','Difference')}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="cap">${T('Modifiez les champs pour comparer avec le scénario A.','Change the fields to compare with scenario A.')} <button type="button" class="link" data-a="clear">${T('Effacer le scénario A','Clear scenario A')}</button></p>`}
  /* Saisie : signale les caractères non numériques */
  const check=el=>{if(el.tagName!=='INPUT')return;const bad=!/^[\d\s  .,$%]*$/.test(el.value);el.setAttribute('aria-invalid',String(bad));el.closest('.in')?.classList.toggle('bad',bad);
    const id=el.id+'-err';let p=$(id);
    if(bad&&!p){p=document.createElement('p');p.className='err';p.id=id;p.textContent=T('Entrez seulement des chiffres, par exemple 1500 ou 4,79.','Enter numbers only, for example 1500 or 4.79.');el.closest('.in').after(p);el.setAttribute('aria-describedby',((el.getAttribute('aria-describedby')||'')+' '+id).trim())}
    else if(!bad&&p){p.remove();el.setAttribute('aria-describedby',(el.getAttribute('aria-describedby')||'').replace(id,'').trim())}};
  for(const u of document.querySelectorAll('select.u')){const l=u.closest('.fld')?.querySelector('label');if(l)u.setAttribute('aria-label',T('Unité\u00a0: ','Unit: ')+l.textContent)}
  let last=null,first=true;
  const run=()=>{if(!first)announce();PLAIN='';run0();drawMini();showAmort();drawCmp();if(hasPlain){plain.textContent=PLAIN;plain.hidden=!PLAIN}
    if(outEl&&last!==null&&outEl.textContent!==last){outEl.classList.remove('flash');void outEl.offsetWidth;outEl.classList.add('flash')}
    if(outEl)last=outEl.textContent;
    if(first){first=false;const f=$('fig');if(f)f.classList.add('drawn')}};
  const csv=()=>{if(!ROWS||!ROWS.length)return;const sep=EN?',':';',fx=v=>{const t=(Math.round(v*100)/100).toFixed(2);return EN?t:t.replace('.',',')};
    const head=[T('Année','Year'),T('Capital de l’année','Principal that year'),T('Intérêts de l’année','Interest that year'),T('Capital cumulé','Total principal'),T('Intérêts cumulés','Total interest'),T('Solde','Balance')];
    const txt='﻿'+[head.join(sep),...ROWS.map(r=>[r[0],...r.slice(1).map(fx)].join(sep))].join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'}));a.download=T('amortissement','amortization')+'-'+k+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);say(T('Tableau téléchargé.','Table downloaded.'))};
  out.addEventListener('click',async e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='share'){const p=new URLSearchParams();for(const el of fields)p.set(el.id,el.value);const url=location.origin+location.pathname+'?'+p;
      try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:document.title,url});return}await navigator.clipboard.writeText(url);say(T('Lien copié : collez-le où vous voulez.','Link copied: paste it anywhere.'))}catch(err){say(url)}}
    if(a==='print'){try{window.print()}catch(err){}}
    if(a==='csv')csv();
    if(a==='reset'){for(const el of fields){el.value=defs[el.id];check(el)}saved={};store(KEY,null);history.replaceState(null,'',location.pathname);run();say(T('Valeurs par défaut rétablies.','Defaults restored.'))}
    if(a==='keep'){A={met:MET.map(r=>[r[0],r[1]]),desc:fields.filter(el=>!el.classList.contains('u')).map(el=>`${label(el)} ${showVal(el)}`).join(' · ')};store(KA,A);drawCmp();say(T('Scénario A mémorisé : modifiez les champs pour comparer.','Scenario A saved: change the fields to compare.'));cmpBox.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'})}
    if(a==='clear'){A=null;store(KA,null);drawCmp()}});
  for(const el of fields){
    el.addEventListener('input',()=>{check(el);run();saved[el.id]=el.value;store(KEY,saved)});
    if(el.tagName==='SELECT')el.addEventListener('change',()=>{run();saved[el.id]=el.value;store(KEY,saved)});
    if(el.dataset.step)el.addEventListener('keydown',e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();
      const st=parseFloat(el.dataset.step)||1,v=Math.max(0,parseNum(el.value)+(e.key==='ArrowUp'?st:-st));el.value=fmtIn(Math.round(v/st)*st);el.dispatchEvent(new Event('input'))});
  }
  for(const f of document.querySelectorAll('form'))f.addEventListener('submit',e=>e.preventDefault());
  addEventListener('beforeprint',()=>{const d=$('amort');if(d)d.open=true});
  for(const el of fields)check(el);
  run();
}
}
