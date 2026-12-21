import { useEffect, useState } from 'react';
import { api } from './api.js';

function GuestRow({ g, reload }) {
  const [qr, setQr] = useState(null);
  useEffect(() => { api(`/admin/guests/${g.id}/qr`, { admin: true }).then(setQr); }, [g.id]);
  return <tr><td>{g.name}</td><td>{g.count}/{g.limit}</td><td>{qr && <> <a href={qr.dataUrl} download={`qr-${g.name}.png`}><img src={qr.dataUrl} width="80" alt={`QR for ${g.name}`} /></a> <button className="btn sm" onClick={() => { const a = document.createElement('a'); a.href = qr.dataUrl; a.download = `qr-${g.name}.png`; a.click(); }}>Download</button> </>}</td>
    <td><button onClick={async () => { await api(`/admin/guests/${g.id}`, { method: 'PATCH', admin: true, body: { count: 0 } }); reload(); }}>Reset roll</button> <button onClick={async () => { if (confirm('Delete guest?')) { await api(`/admin/guests/${g.id}`, { method: 'DELETE', admin: true }); reload(); } }}>Delete</button></td></tr>;
}

export default function Admin() {
  const [ok, setOk] = useState(!!sessionStorage.getItem('adm')), [pw, setPw] = useState(''), [tab, setTab] = useState('rsvps');
  const [rsvps, setR] = useState([]), [guests, setG] = useState([]), [photos, setP] = useState([]), [wishes, setW] = useState([]), [q, setQ] = useState(''), [flt, setF] = useState('all'), [pf, setPf] = useState('pending'), [gn, setGn] = useState(''), [gl, setGl] = useState('');
  const loadAll = () => Promise.all([api('/admin/rsvps', { admin: true }).then(setR), api('/admin/guests', { admin: true }).then(setG), api('/admin/photos', { admin: true }).then(setP), api('/admin/wishes', { admin: true }).then(setW)]).catch(() => { sessionStorage.removeItem('adm'); setOk(false); });
  useEffect(() => { if (ok) loadAll(); }, [ok]);
  const login = async (e) => { e.preventDefault(); try { const r = await api('/admin/login', { method: 'POST', body: { password: pw } }); sessionStorage.setItem('adm', r.token); setOk(true); } catch { alert('Wrong password'); } };
  if (!ok) return <form className="form adm-login" onSubmit={login}><h2>Admin</h2><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" /><button className="btn">Sign in</button></form>;
  const yes = rsvps.filter((r) => r.attending), expected = yes.reduce((n, r) => n + 1 + (r.plusOne ? 1 : 0), 0);
  const rs = rsvps.filter((r) => (flt === 'all' || (flt === 'yes') === r.attending) && JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const ph = photos.filter((p) => pf === 'all' || p.status === pf);
  const act = async (p, status) => { await api(`/admin/photos/${p.id}`, { method: 'PATCH', admin: true, body: { status } }); loadAll(); };
  return (
    <div className="adm">
      <nav>{['rsvps', 'guests', 'photos', 'wishes'].map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}<a href="/live" target="_blank">Live wall</a><button onClick={() => { sessionStorage.removeItem('adm'); setOk(false); }}>Sign out</button></nav>
      {tab === 'rsvps' && <>
        <p><b>{yes.length}</b> accepted · <b>{rsvps.length - yes.length}</b> declined · <b>{expected}</b> expected attendees</p>
        <div className="row"><input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /><select value={flt} onChange={(e) => setF(e.target.value)}><option value="all">All</option><option value="yes">Accepted</option><option value="no">Declined</option></select></div>
        <div className="scroll"><table><thead><tr><th>Name</th><th>Reply</th><th>Guest</th><th>Events</th><th>Needs</th><th>Contact</th><th /></tr></thead><tbody>{rs.map((r) => <tr key={r.id}><td>{r.name}</td><td><button onClick={async () => { await api(`/admin/rsvps/${r.id}`, { method: 'PATCH', admin: true, body: { attending: !r.attending } }); loadAll(); }}>{r.attending ? 'Yes' : 'No'}</button></td><td>{r.plusOne ? r.plusOneName || 'Yes' : '-'}</td><td>{r.events.join(', ')}</td><td>{[r.dietary, r.access].filter(Boolean).join(' / ')}</td><td>{r.email} {r.phone}</td><td><button onClick={async () => { await api(`/admin/rsvps/${r.id}`, { method: 'DELETE', admin: true }); loadAll(); }}>Delete</button></td></tr>)}</tbody></table></div></>}
      {tab === 'guests' && <>
        <form className="row" onSubmit={async (e) => { e.preventDefault(); await api('/admin/guests', { method: 'POST', admin: true, body: { name: gn, limit: gl } }); setGn(''); loadAll(); }}><input required placeholder="Guest name" value={gn} onChange={(e) => setGn(e.target.value)} /><input placeholder="Photo limit (default 24)" value={gl} onChange={(e) => setGl(e.target.value)} /><button className="btn">Create QR</button></form>
        <div className="scroll"><table><thead><tr><th>Guest</th><th>Shots</th><th>QR (click to save)</th><th /></tr></thead><tbody>{guests.map((g) => <GuestRow key={g.id} g={g} reload={loadAll} />)}</tbody></table></div></>}
      {tab === 'photos' && <>
        <div className="row"><select value={pf} onChange={(e) => setPf(e.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="all">All</option></select>{pf === 'pending' && ph.length > 0 && <button className="btn" onClick={async () => { for (const p of ph) await api(`/admin/photos/${p.id}`, { method: 'PATCH', admin: true, body: { status: 'approved' } }); loadAll(); }}>Approve all ({ph.length})</button>}</div>
        <div className="pgrid">{ph.map((p) => <figure key={p.id}><img src={p.thumb} alt="" /><figcaption>{p.guest} · {p.source}{p.mode ? ` · ${p.mode}` : ''}<br />{p.status !== 'approved' && <button onClick={() => act(p, 'approved')}>Approve</button>} {p.status === 'approved' && <button onClick={() => act(p, 'pending')}>Hide</button>} <button onClick={async () => { if (confirm('Remove permanently?')) { await api(`/admin/photos/${p.id}`, { method: 'DELETE', admin: true }); loadAll(); } }}>Remove</button></figcaption></figure>)}</div></>}
      {tab === 'wishes' && <div className="scroll"><table><thead><tr><th>Name</th><th>Wish</th><th>Date</th><th /></tr></thead><tbody>{wishes.map((w) => <tr key={w.id}><td>{w.name}</td><td>{w.message}</td><td>{new Date(w.createdAt).toLocaleString()}</td><td><button onClick={async () => { if (confirm('Delete this wish?')) { await api(`/admin/wishes/${w.id}`, { method: 'DELETE', admin: true }); loadAll(); } }}>Delete</button></td></tr>)}</tbody></table>{wishes.length === 0 && <p>No wishes received yet.</p>}</div>}
    </div>
  );
}
