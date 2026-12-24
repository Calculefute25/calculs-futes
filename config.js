/* =====================================================================
   CALCULS FUTÉS — RÉGLAGES DE MONÉTISATION
   C'est le SEUL endroit à remplir. Laissez une valeur vide ('') pour
   désactiver la fonction correspondante : rien ne s'affiche alors.
   ===================================================================== */
window.CF_CONFIG = {
  /* Google AdSense : votre identifiant éditeur, ex. 'ca-pub-1234567890123456'.
     Active les « annonces automatiques » de Google sur toutes les pages. */
  adsense: '',

  /* Bouton de don : l'adresse de votre page Ko-fi, Buy Me a Coffee ou PayPal.me,
     ex. 'https://ko-fi.com/calculsfutes' */
  don: 'https://ko-fi.com/calculefute',

  /* Liens d'affiliation : chaque offre s'affiche sous les calculateurs concernés.
     outils : 'hypotheque', 'epargne', 'dette', 'budget' (un ou plusieurs).
     Exemple :
     { titre: 'Livre : Le petit guide du budget', texte: 'Pour aller plus loin.',
       url: 'https://www.amazon.ca/dp/XXXXXXXX?tag=votretag-20', outils: ['budget'] } */
  offres: []
};

/* ---- Ne rien modifier sous cette ligne ---- */
(function () {
  var C = window.CF_CONFIG || {};
  var EN = /^en/i.test(document.documentElement.lang || '');
  var L = EN
    ? { soutien: 'This tool is free and needs no account. If it helped you, you can support the site.', bouton: 'Buy me a coffee', plus: 'Go further', mention: 'Affiliate links: the site may earn a commission at no cost to you.' }
    : { soutien: 'Cet outil est gratuit et sans compte. S’il vous a été utile, vous pouvez soutenir le site.', bouton: 'Offrir un café', plus: 'Pour aller plus loin', mention: 'Liens affiliés : le site peut toucher une commission, sans frais pour vous.' };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var safeUrl = function (u) { return /^https:\/\//.test(u) ? esc(u) : '#'; };

  if (/^ca-pub-\d{10,20}$/.test(C.adsense || '')) {
    var s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsense;
    document.head.appendChild(s);
  }

  function render() {
    document.querySelectorAll('[data-soutien]').forEach(function (el) {
      if (!C.don) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = '<p>' + esc(L.soutien) + '</p>' +
        '<a class="cf-btn" href="' + safeUrl(C.don) + '" target="_blank" rel="noopener">' + esc(L.bouton) + '</a>';
    });
    document.querySelectorAll('[data-offres]').forEach(function (el) {
      var outil = el.getAttribute('data-offres');
      var list = (C.offres || []).filter(function (o) { return !outil || (o.outils || []).indexOf(outil) > -1; });
      if (!list.length) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = '<h3>' + esc(L.plus) + '</h3>' + list.map(function (o) {
        return '<a class="cf-offre" href="' + safeUrl(o.url) + '" target="_blank" rel="sponsored noopener"><b>' + esc(o.titre) + '</b><span>' + esc(o.texte || '') + '</span></a>';
      }).join('') + '<p class="cf-mention">' + esc(L.mention) + '</p>';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();

/* ---- Bouton « Menu » sur téléphone : tous les outils, classés par besoin ----
   Sans JavaScript, la barre défilante d'origine reste affichée. */
(function () {
  var EN = /^en/i.test(document.documentElement.lang || '');
  var G = EN ? [["Housing",[["mortgage-calculator.html","Mortgage"],["mortgage-affordability-calculator.html","Affordability"],["mortgage-canada.html","How a mortgage payment is calculated"],["down-payment.html","Down payment and first home"]]],["Pay and budget",[["hourly-to-salary-calculator.html","Hourly ↔ salary"],["hourly-wage-to-salary-table.html","Salary table"],["budget-calculator.html","50/30/20 budget"],["50-30-20-rule.html","The 50/30/20 rule"],["gross-vs-net-pay.html","Gross or net pay"],["minimum-wage-by-province.html","Minimum wage"]]],["Savings",[["savings-calculator.html","Savings"],["tfsa-vs-rrsp-calculator.html","TFSA or RRSP?"],["tfsa-rrsp-fhsa.html","TFSA, RRSP or FHSA: the guide"]]],["Debt and purchases",[["debt-payoff-calculator.html","Debt payoff"],["car-loan-calculator.html","Car loan"],["sales-tax-calculator.html","Sales tax"],["pay-off-credit-card.html","Paying off a credit card faster"]]],["Help",[["methodology.html","Methodology"],["glossary.html","Glossary"],["about.html","About"],["contact.html","Contact"]]]] : [["Maison",[["calculatrice-hypothecaire.html","Hypothèque"],["calculatrice-capacite-emprunt.html","Capacité d’emprunt"],["hypotheque-canada.html","Comment se calcule un paiement hypothécaire"],["mise-de-fonds.html","Mise de fonds et premier achat"]]],["Salaire et budget",[["calculatrice-salaire.html","Salaire horaire ↔ annuel"],["taux-horaire-en-salaire-annuel.html","Tableau des salaires"],["calculatrice-budget.html","Budget 50/30/20"],["regle-50-30-20.html","La règle 50/30/20"],["salaire-brut-net.html","Salaire brut ou net"],["salaire-minimum-par-province.html","Salaire minimum"]]],["Épargne",[["calculatrice-epargne.html","Épargne"],["celi-ou-reer.html","CELI ou REER ?"],["celi-reer-celiapp.html","CELI, REER ou CELIAPP : le guide"]]],["Dettes et achats",[["calculatrice-remboursement-dette.html","Remboursement de dette"],["calculatrice-pret-auto.html","Prêt auto"],["calculatrice-taxes.html","Taxes de vente"],["rembourser-carte-de-credit.html","Rembourser une carte de crédit plus vite"]]],["Aide",[["methodologie.html","Méthodologie"],["lexique.html","Lexique"],["a-propos.html","À propos"],["contact.html","Contact"]]]];
  function build() {
    var nav = document.querySelector('.menu'), row = nav && nav.querySelector('.menu-row');
    if (!row) return;
    var here = location.pathname.split('/').pop() || 'index.html';
    var b = document.createElement('button'), p = document.createElement('div');
    b.type = 'button'; b.className = 'menu-b';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'menu-p');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Menu';
    p.id = 'menu-p'; p.className = 'menu-p'; p.hidden = true;
    p.innerHTML = G.map(function (g, i) {
      return '<div><p id="menu-g' + i + '">' + g[0] + '</p><ul aria-labelledby="menu-g' + i + '">' + g[1].map(function (l) {
        return '<li><a href="' + l[0] + '"' + (l[0] === here ? ' aria-current="page"' : '') + '>' + l[1] + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('');
    row.insertBefore(p, row.firstChild); row.insertBefore(b, p); nav.classList.add('has-b');
    var set = function (open, back) { p.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (back) b.focus(); };
    b.addEventListener('click', function () { set(p.hidden); });
    nav.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) set(false, true); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) set(false); });
    nav.addEventListener('focusout', function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget)) set(false); });
    matchMedia('(min-width:821px)').addEventListener('change', function () { set(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
