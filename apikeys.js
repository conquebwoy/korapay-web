document.getElementById('new-key').onclick=async()=>{
  const out=document.getElementById('key-output');
  try{
    const d=await request('/api/customer/keys',{method:'POST'});
    out.textContent='Copy now, keep it on your server only: '+d.secretKey;
    out.style.overflowWrap='anywhere';
  }catch(e){out.textContent=e.message}
};
