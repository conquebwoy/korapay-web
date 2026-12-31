const API=window.KORAPAY_API;const token=sessionStorage.getItem('korapay_token');const user=JSON.parse(sessionStorage.getItem('korapay_user')||'null');if(!token){location.href='login.html'}else if(user&&String(user.role||'').toUpperCase()==='ADMIN'){location.replace('admin.html')}const headers={'Authorization':`Bearer ${token}`,'Content-Type':'application/json'};const el=id=>document.getElementById(id);if(user){el('name').textContent=(user.fullName||'Customer').split(' ')[0];el('user-chip').textContent=user.email||'Customer account'}async function request(path,options={}){const r=await fetch(API+path,{...options,headers:{...headers,...(options.headers||{})}});if(r.status===401||r.status===403){sessionStorage.removeItem('korapay_token');sessionStorage.removeItem('korapay_user');location.href='login.html';throw new Error('Your session has expired. Please sign in again.')}const data=await r.json().catch(()=>({message:'Unexpected server response'}));if(!r.ok)throw new Error(data.message||'Request failed');return data}function money(n){return 'GHS '+Number(n||0).toFixed(2)}function drawRows(items){el('rows').innerHTML=items.length?items.map(t=>`<tr><td>${t.reference}</td><td>${t.paymentMethod.replaceAll('_',' ')}</td><td>${money(t.amount)}</td><td><span class="status ${t.status}">${t.status}</span></td><td>${new Date(t.createdAt).toLocaleString()}</td></tr>`).join(''):'<tr><td colspan="5">No transactions yet. Run a test payment to get started.</td></tr>'}async function load(){try{const d=await request('/api/customer/dashboard');el('name').textContent=d.fullName.split(' ')[0];el('user-chip').textContent=d.email;el('balance').textContent=money(d.wallet.balance);el('count').textContent=d.transactionCount;el('success').textContent=d.successfulTransactions;drawRows(d.recentTransactions)}catch(e){el('notice').textContent=e.message}}el('payment-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);const payload={amount:Number(f.get('amount')),paymentMethod:f.get('paymentMethod'),testOutcome:f.get('testOutcome'),description:f.get('description')};el('notice').textContent='Submitting test payment…';try{const result=await request('/api/customer/payments/simulate',{method:'POST',body:JSON.stringify(payload)});el('notice').textContent=`${result.status}: ${result.reference}. This was a simulated transaction.`;await load()}catch(err){el('notice').textContent=err.message}});el('refresh').onclick=load;el('logout').onclick=()=>{sessionStorage.removeItem('korapay_token');sessionStorage.removeItem('korapay_user');location.href='login.html'};load();
// Sidebar navigation: smooth scrolling and active-item highlighting
(()=>{
  const links=[...document.querySelectorAll('.sidebar nav a[href^="#"]')];
  // Sorted by page position, which differs from sidebar order
  const sections=links.map(a=>el(a.hash.slice(1))).filter(Boolean)
    .sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
  let clicked=false;

  const sidebar=document.querySelector('.sidebar');
  const nav=sidebar.querySelector('nav');
  const mobile=window.matchMedia('(max-width: 850px)');
  const top=s=>s.getBoundingClientRect().top+window.scrollY;
  // Height of the part of the menu that stays pinned on small screens
  let offset=0;
  function measure(){
    offset=0;
    if(!mobile.matches)return;
    const hidden=Math.max(0,nav.offsetTop-12); // logo and badge scroll away
    sidebar.style.setProperty('--pin-top',`${-hidden}px`);
    offset=sidebar.offsetHeight-hidden;
  }

  const setActive=id=>links.forEach(a=>{
    const on=a.hash==='#'+id;
    a.classList.toggle('active',on);
    // Keep the highlighted item in view when the mobile menu scrolls sideways
    if(on&&(a.offsetLeft<nav.scrollLeft||a.offsetLeft+a.offsetWidth>nav.scrollLeft+nav.clientWidth))
      nav.scrollLeft=a.offsetLeft-nav.offsetLeft;
    if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  });

  function update(){
    if(clicked)return; // keep the clicked item until the user scrolls again
    const max=document.documentElement.scrollHeight-window.innerHeight;
    // If the page is too short to bring the last section to the top, scale all positions
    // to fit the available scroll distance so that no item is skipped
    const scale=Math.min(1,max/(top(sections[sections.length-1])-offset));
    let current=sections[0];
    if(window.scrollY>5)sections.forEach(s=>{if(window.scrollY>=(top(s)-offset)*scale-60)current=s});
    setActive(current.id);
  }

  links.forEach(a=>a.addEventListener('click',e=>{
    const target=el(a.hash.slice(1));
    if(!target)return;
    e.preventDefault();
    clicked=true;
    setActive(target.id);
    history.replaceState(null,'',a.hash);
    const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
    if(target===sections[0])window.scrollTo({top:0,behavior});
    else window.scrollTo({top:top(target)-offset-8,behavior});
  }));

  ['wheel','touchmove','keydown','mousedown'].forEach(type=>
    window.addEventListener(type,()=>{clicked=false},{passive:true}));
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',()=>{measure();update()});
  measure();

  const initial=links.find(a=>a.hash===location.hash);
  if(initial){clicked=true;setActive(initial.hash.slice(1))}else update();
})();

// Keep the Wallet section's balance in step with the balance card
new MutationObserver(()=>{el('wallet-balance').textContent=el('balance').textContent}).observe(el('balance'),{childList:true});
