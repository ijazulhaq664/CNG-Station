const $ = id => document.getElementById(id);
async function api(url, body) {
  const res = await fetch('/api/' + url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (res.status === 401 && url !== 'login') location.href = 'login.html';
  if (!res.ok) { $('msg').textContent = data.error; throw new Error(data.error); }
  return data;
}
async function reports() {
  $('reports').replaceChildren();
  for (const [title, rows] of Object.entries(await api('reports'))) {
    const h = document.createElement('h2'); h.textContent = title;
    const table = document.createElement('table'); table.className = 'table table-bordered bg-white';
    if (rows.length) [Object.keys(rows[0]), ...rows.map(Object.values)].forEach(r => {
      const tr = table.insertRow(); r.forEach(v => tr.insertCell().textContent = v);
    });
    $('reports').append(h, table);
  }
}
document.querySelectorAll('form').forEach(form => form.onsubmit = async e => {
  e.preventDefault();
  await api(form.id, Object.fromEntries(new FormData(form)));
  if (form.id === 'login') return location.href = 'admin.html';
  form.reset();
  $('msg').textContent = '';
  alert('Saved successfully');
  if (!$('adminOnly')?.hidden && $('reports')) reports();
});
if ($('price')) api('station').then(s => {
  $('price').textContent = `Rs ${s.price} per kg`;
  $('status').textContent = s.is_open ? 'The station is open' : 'The station is closed';
});
if ($('logout')) {
  $('logout').onclick = async () => { await api('logout', {}); location.href = '/'; };
  api('me').then(u => { if (u.role === 'admin') { $('adminOnly').hidden = false; reports(); } });
}
