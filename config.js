// Change the second address to the one Render gives you (no slash at the end)
window.KORAPAY_API = ['localhost','127.0.0.1'].includes(location.hostname)
  ? 'http://localhost:8080'
  : 'https://korapay-api-pu1g.onrender.com';
