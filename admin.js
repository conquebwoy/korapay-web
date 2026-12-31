(() => {
const API=window.KORAPAY_API, token=sessionStorage.getItem('korapay_token');
let adminUser=null;try{adminUser=JSON.parse(sessionStorage.getItem('korapay_user')||'null')}catch{}
if(!token||!adminUser||adminUser.role!=='ADMIN'){location.replace('admin-login.html');return;}
const headers={'Authorization':`Bearer ${token}`,'Content-Type':'application/json'};
const $=id=>document.getElementById(id);
const money=n=>'GHS '+Number(n||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=value=>value?new Date(value).toLocaleString():'—';
let customerData=[],transactionData=[],walletData=[];
$('adminIdentity').textContent=adminUser.fullName||'Administrator';
$('adminEmail').textContent=adminUser.email||'Admin';
function notice(message,error=false){const n=$('adminNotice');n.textContent=message;n.className='admin-notice show'+(error?' error':'');}
async function request(path,options={}){
 const response=await fetch(API+path,{...options,headers:{...headers,...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(response.status===401||response.status===403){sessionStorage.removeItem('korapay_token');sessionStorage.removeItem('korapay_user');location.replace('admin-login.html');throw new Error('Administrator session expired or access denied.');}
 if(!response.ok)throw new Error(data.message||'Unable to load the requested data.');
 return data;
}
function statusChip(status){return `<span class="status-chip ${esc(status)}">${esc(status)}</span>`;}
function drawCustomers(items){
 $('customerCountLabel').textContent=`${items.length} customer${items.length===1?'':'s'}`;
 $('customerRows').innerHTML=items.length?items.map(c=>`<tr><td><b>${esc(c.fullName)}</b><br><span class="subtle">#${c.id}</span></td><td>${esc(c.email)}</td><td><b>${money(c.walletBalance)}</b></td><td>${c.transactionCount}</td><td>${statusChip(c.status)}</td><td>${date(c.createdAt)}</td><td><button class="admin-button secondary" data-view="${c.id}">View</button> <button class="admin-button ${c.status==='ACTIVE'?'danger':'success'}" data-status-id="${c.id}" data-next="${c.status==='ACTIVE'?'SUSPENDED':'ACTIVE'}">${c.status==='ACTIVE'?'Suspend':'Activate'}</button></td></tr>`).join(''):'<tr><td colspan="7">No customers found.</td></tr>';
}
function drawTransactions(items,target='transactionRows'){
 $(target).innerHTML=items.length?items.map(t=>`<tr><td><b>${esc(t.reference)}</b></td><td>${esc(t.customerName)}<br><span class="subtle">${esc(t.customerEmail)}</span></td><td><b>${money(t.amount)}</b></td><td>${esc(t.transactionType)}<br><span class="subtle">${esc(t.paymentMethod.replaceAll('_',' '))}</span></td><td>${statusChip(t.status)}</td><td>${date(t.createdAt)}</td></tr>`).join(''):`<tr><td colspan="${target==='recentRows'?6:6}">No transactions found.</td></tr>`;
}
function drawWallets(items){
 $('walletRows').innerHTML=items.length?items.map(w=>`<tr><td><b>${esc(w.fullName)}</b></td><td>${esc(w.email)}</td><td><b>${money(w.balance)}</b></td><td>${statusChip(w.status)}</td></tr>`).join(''):'<tr><td colspan="4">No wallets found.</td></tr>';
}
async function loadOverview(){
 const d=await request('/api/admin/overview');
 $('walletTotal').textContent=money(d.customerWalletTotal);$('customerTotal').textContent=d.customerCount;
 $('activeTotal').textContent=d.activeCustomerCount;$('suspendedTotal').textContent=d.suspendedCustomerCount;
 $('transactionTotal').textContent=d.transactionCount;$('successTotal').textContent=d.successfulTransactionCount;
 $('pendingTotal').textContent=d.pendingTransactionCount;$('failedTotal').textContent=d.failedTransactionCount;
 $('paymentVolume').textContent=money(d.successfulPaymentVolume);
}
async function loadCustomers(){
 const term=$('customerSearch').value.trim();customerData=await request('/api/admin/customers'+(term?'?search='+encodeURIComponent(term):''));drawCustomers(customerData);
}
async function loadTransactions(){
 const params=new URLSearchParams();if($('transactionSearch').value.trim())params.set('search',$('transactionSearch').value.trim());if($('transactionStatus').value)params.set('status',$('transactionStatus').value);
 transactionData=await request('/api/admin/transactions'+(params.toString()?'?'+params:''));
 drawTransactions(transactionData);drawTransactions(transactionData.slice(0,8),'recentRows');
}
async function loadWallets(){
 const term=$('walletSearch').value.trim();walletData=await request('/api/admin/wallets'+(term?'?search='+encodeURIComponent(term):''));drawWallets(walletData);
}
async function loadAdmins(){
 const admins=await request('/api/admin/administrators');
 $('adminRows').innerHTML=admins.length?admins.map(a=>`<tr><td><b>${esc(a.fullName)}</b></td><td>${esc(a.email)}</td><td>${statusChip(a.status)}</td></tr>`).join(''):'<tr><td colspan="3">No administrator accounts found.</td></tr>';
}
async function loadAudit(){
 const logs=await request('/api/admin/audit-logs');
 $('auditRows').innerHTML=logs.length?logs.map(a=>`<tr><td>${esc(a.actorEmail)}</td><td><b>${esc(a.action)}</b></td><td>${esc(a.target)}</td><td>${esc(a.details)}</td><td>${date(a.createdAt)}</td></tr>`).join(''):'<tr><td colspan="5">No administrative actions recorded yet.</td></tr>';
}
async function refresh(){
 try{await Promise.all([loadOverview(),loadCustomers(),loadTransactions(),loadWallets(),loadAdmins(),loadAudit()]);$('adminNotice').className='admin-notice';}
 catch(e){notice(e.message,true);}
}
async function showCustomer(id){
 try{
  const d=await request('/api/admin/customers/'+id),c=d.customer,w=d.wallet;
  $('customerModalContent').innerHTML=`<span class="admin-eyebrow">CUSTOMER ACCOUNT #${c.id}</span><h2>${esc(c.fullName)}</h2><p class="subtle">${esc(c.email)} · Joined ${date(c.createdAt)}</p><div class="detail-grid"><div class="detail-box"><small>Wallet balance</small><b>${money(w.balance)}</b></div><div class="detail-box"><small>Account status</small><b>${esc(c.status)}</b></div><div class="detail-box"><small>Total transactions</small><b>${c.transactionCount}</b></div></div><h3>Recent transactions</h3>${d.transactions.length?`<div class="admin-table-wrap"><table class="modal-table"><thead><tr><th>Reference</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>${d.transactions.map(t=>`<tr><td>${esc(t.reference)}</td><td>${money(t.amount)}</td><td>${statusChip(t.status)}</td><td>${date(t.createdAt)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="subtle">No transactions recorded.</p>'}<h3 style="margin-top:22px">Wallet ledger</h3>${d.ledger.length?`<div class="admin-table-wrap"><table class="modal-table"><thead><tr><th>Reference</th><th>Entry</th><th>Amount</th><th>Balance after</th><th>Date</th></tr></thead><tbody>${d.ledger.map(x=>`<tr><td>${esc(x.reference)}</td><td>${esc(x.entryType)}</td><td>${money(x.amount)}</td><td>${money(x.balanceAfter)}</td><td>${date(x.createdAt)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="subtle">No ledger entries recorded.</p>'}`;
  $('customerModal').classList.add('open');$('customerModal').setAttribute('aria-hidden','false');
 }catch(e){notice(e.message,true);}
}
async function updateStatus(id,next){
 const action=next==='SUSPENDED'?'suspend':'activate';
 if(!confirm(`Are you sure you want to ${action} this customer account?`))return;
 try{await request(`/api/admin/customers/${id}/status`,{method:'PATCH',body:JSON.stringify({status:next})});notice(`Customer account ${next === 'SUSPENDED' ? 'suspended' : 'activated'} successfully.`);await Promise.all([loadOverview(),loadCustomers(),loadWallets(),loadAudit()]);}
 catch(e){notice(e.message,true);}
}
let timers={};function debounce(key,fn){clearTimeout(timers[key]);timers[key]=setTimeout(()=>fn().catch(e=>notice(e.message,true)),250);}
document.addEventListener('click',e=>{
 const view=e.target.closest('[data-view]');if(view)showCustomer(view.dataset.view);
 const status=e.target.closest('[data-status-id]');if(status)updateStatus(status.dataset.statusId,status.dataset.next);
});
$('customerSearch').addEventListener('input',()=>debounce('customers',loadCustomers));
$('transactionSearch').addEventListener('input',()=>debounce('transactions',loadTransactions));
$('transactionStatus').addEventListener('change',()=>loadTransactions().catch(e=>notice(e.message,true)));
$('walletSearch').addEventListener('input',()=>debounce('wallets',loadWallets));
$('refreshAll').addEventListener('click',refresh);
$('createAdminForm').addEventListener('submit',async e=>{e.preventDefault();const payload={fullName:$('newAdminName').value.trim(),email:$('newAdminEmail').value.trim(),password:$('newAdminPassword').value};try{await request('/api/admin/administrators',{method:'POST',body:JSON.stringify(payload)});e.target.reset();notice('Administrator account created. Share its credentials securely.');await Promise.all([loadAdmins(),loadAudit()]);}catch(error){notice(error.message,true);}});
$('closeModal').addEventListener('click',()=>{$('customerModal').classList.remove('open');$('customerModal').setAttribute('aria-hidden','true');});
$('customerModal').addEventListener('click',e=>{if(e.target===$('customerModal'))$('closeModal').click();});
$('logoutButton').addEventListener('click',()=>{sessionStorage.removeItem('korapay_token');sessionStorage.removeItem('korapay_user');location.href='admin-login.html';});
refresh();
})();