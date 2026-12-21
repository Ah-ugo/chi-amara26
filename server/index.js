import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const E = process.env;
const PUBLIC_URL = E.PUBLIC_URL || 'http://localhost:5173';
const LIMIT = +E.DEFAULT_PHOTO_LIMIT || 24;
if (E.CLOUDINARY_CLOUD_NAME) cloudinary.config({ cloud_name: E.CLOUDINARY_CLOUD_NAME, api_key: E.CLOUDINARY_API_KEY, api_secret: E.CLOUDINARY_API_SECRET, secure: true });

const client = new MongoClient(E.MONGO_URL || 'mongodb://localhost:27017', { serverSelectionTimeoutMS: 8000 });
const dbName = E.MONGO_DB || 'chi-amara26';
let db, dbPromise;
const id = () => crypto.randomBytes(6).toString('hex');

async function getDb() {
  if (db) return db;
  if (!dbPromise) {
    dbPromise = (async () => {
      await client.connect();
      const database = client.db(dbName);
      const count = await database.collection('guests').countDocuments();
      if (count === 0) {
        const dg = { id: id(), name: 'Guest', code: crypto.randomBytes(9).toString('base64url'), limit: +LIMIT, count: 0, createdAt: Date.now() };
        await database.collection('guests').insertOne(dg);
      }
      db = database;
      return database;
    })().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

const TOKEN = crypto.createHmac('sha256', E.TOKEN_SECRET || 'dev-secret').update(E.ADMIN_PASSWORD || 'change-me').digest('hex');
const isAdmin = (req) => req.get('x-admin-token') === TOKEN;
const admin = (req, res, next) => (isAdmin(req) ? next() : res.status(401).json({ error: 'Admin only' }));
const gate = (req, res, next) => (!E.GALLERY_PASSCODE || isAdmin(req) || req.get('x-gallery-pass') === E.GALLERY_PASSCODE ? next() : res.status(401).json({ error: 'Passcode required' }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const toCloud = (buf, folder) => new Promise((ok, no) => cloudinary.uploader.upload_stream({ folder: `chiamara26/${folder}`, resource_type: 'image' }, (e, r) => (e ? no(e) : ok(r))).end(buf));
const tf = (u, t) => u.replace('/upload/', `/upload/${t}/`);
const shape = (p) => ({ id: p.id, source: p.source, mode: p.mode, guest: p.guest, caption: p.caption, status: p.status, createdAt: p.createdAt,
  url: tf(p.url, 'f_auto,q_auto,w_1800'), thumb: tf(p.url, 'f_auto,q_auto,w_600,c_limit'), download: tf(p.url, 'fl_attachment'),
  original: p.originalUrl ? tf(p.originalUrl, 'fl_attachment') : null });

const app = express();
app.use(cors(), express.json());
app.use('/api', async (_, res, next) => {
  try {
    await getDb();
    next();
  } catch (e) {
    console.error('Database connection failed:', e);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

app.get('/api/health', (_, res) => res.json({ ok: true }));

app.post('/api/admin/login', (req, res) => (req.body.password === (E.ADMIN_PASSWORD || 'change-me') ? res.json({ token: TOKEN }) : res.status(401).json({ error: 'Wrong password' })));

// ---- guests + QR
app.get('/api/admin/guests', admin, async (_, res) => res.json(await db.collection('guests').find().toArray()));
app.post('/api/admin/guests', admin, async (req, res) => {
  const { name, limit } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const g = { id: id(), name, code: crypto.randomBytes(9).toString('base64url'), limit: +limit || LIMIT, count: 0, createdAt: Date.now() };
  await db.collection('guests').insertOne(g); res.json(g);
});
app.patch('/api/admin/guests/:id', admin, async (req, res) => {
  const g = await db.collection('guests').findOne({ id: req.params.id }); if (!g) return res.sendStatus(404);
  const updates = {};
  for (const k of ['name', 'limit', 'count']) if (k in req.body) updates[k] = req.body[k];
  if (Object.keys(updates).length) await db.collection('guests').updateOne({ id: req.params.id }, { $set: updates });
  res.json(await db.collection('guests').findOne({ id: req.params.id }));
});
app.delete('/api/admin/guests/:id', admin, async (req, res) => {
  await db.collection('guests').deleteOne({ id: req.params.id }); res.json({ ok: true });
});
app.get('/api/admin/guests/:id/qr', admin, async (req, res) => {
  const g = await db.collection('guests').findOne({ id: req.params.id }); if (!g) return res.sendStatus(404);
  const url = `${PUBLIC_URL}/camera/${g.code}`;
  res.json({ url, dataUrl: await QRCode.toDataURL(url, { margin: 1, width: 320 }) });
});

// public QR for the default (everyone) disposable camera
app.get('/api/qr', async (_, res) => {
  const g = await db.collection('guests').findOne({ name: 'Guest' }); if (!g) return res.sendStatus(404);
  const url = `${PUBLIC_URL}/camera/${g.code}`;
  res.json({ url, dataUrl: await QRCode.toDataURL(url, { margin: 1, width: 320 }) });
});

// ---- disposable camera (original + processed stored separately)
app.get('/api/camera/:code', async (req, res) => {
  const g = await db.collection('guests').findOne({ code: req.params.code }); if (!g) return res.status(404).json({ error: 'This camera link is not valid.' });
  res.json({ name: g.name, remaining: Math.max(0, g.limit - g.count), limit: g.limit });
});
app.post('/api/camera/:code/photo', upload.fields([{ name: 'original', maxCount: 1 }, { name: 'processed', maxCount: 1 }]), async (req, res) => {
  try {
    const g = await db.collection('guests').findOne({ code: req.params.code }); if (!g) return res.status(404).json({ error: 'Invalid camera link' });
    if (g.count >= g.limit) return res.status(403).json({ error: 'Your film roll is full.' });
    const { original, processed } = req.files || {}; if (!original || !processed) return res.status(400).json({ error: 'Missing images' });
    const [o, p] = await Promise.all([toCloud(original[0].buffer, 'camera/originals'), toCloud(processed[0].buffer, 'camera/processed')]);
    await db.collection('guests').updateOne({ id: g.id }, { $inc: { count: 1 } });
    const rec = { id: id(), source: 'camera', mode: req.body.mode, guest: g.name, guestId: g.id, url: p.secure_url, publicId: p.public_id, originalUrl: o.secure_url, originalId: o.public_id, status: E.AUTO_APPROVE_CAMERA === 'true' ? 'approved' : 'pending', createdAt: Date.now() };
    await db.collection('photos').insertOne(rec); res.json({ remaining: g.limit - g.count - 1 });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Upload failed. Try again.' }); }
});

// ---- shared gallery
app.post('/api/gallery', upload.array('files', 20), async (req, res) => {
  try {
    const out = [];
    for (const f of req.files || []) {
      const r = await toCloud(f.buffer, 'gallery');
      const rec = { id: id(), source: 'gallery', guest: (req.body.name || 'Guest').slice(0, 60), url: r.secure_url, publicId: r.public_id, status: E.AUTO_APPROVE_GALLERY === 'true' ? 'approved' : 'pending', createdAt: Date.now() };
      await db.collection('photos').insertOne(rec); out.push(rec.id);
    }
    res.json({ uploaded: out.length });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Upload failed. Try again.' }); }
});
app.get('/api/photos', gate, async (_, res) => {
  const ps = await db.collection('photos').find({ status: 'approved' }).sort({ createdAt: -1 }).toArray();
  res.json(ps.map(shape));
});
app.get('/api/photos/download-all', gate, async (req, res) => {
  const ps = await db.collection('photos').find({ status: 'approved' }).toArray();
  const ids = ps.flatMap((p) => (req.query.originals && p.originalId ? [p.publicId, p.originalId] : [p.publicId]));
  if (!ids.length) return res.status(404).json({ error: 'No photos yet' });
  res.json({ url: cloudinary.utils.download_zip_url({ public_ids: ids, resource_type: 'image', target_public_id: 'chi-amara26-memories' }) });
});
app.get('/api/admin/photos', admin, async (_, res) => {
  const ps = await db.collection('photos').find().sort({ createdAt: -1 }).toArray();
  res.json(ps.map((p) => ({ ...shape(p), guestId: p.guestId })));
});
app.patch('/api/admin/photos/:id', admin, async (req, res) => {
  const p = await db.collection('photos').findOne({ id: req.params.id }); if (!p) return res.sendStatus(404);
  const updates = {};
  if (req.body.status) updates.status = req.body.status;
  if ('caption' in req.body) updates.caption = req.body.caption;
  if (Object.keys(updates).length) await db.collection('photos').updateOne({ id: req.params.id }, { $set: updates });
  res.json(shape(await db.collection('photos').findOne({ id: req.params.id })));
});
app.delete('/api/admin/photos/:id', admin, async (req, res) => {
  const p = await db.collection('photos').findOne({ id: req.params.id }); if (!p) return res.sendStatus(404);
  await Promise.allSettled([p.publicId && cloudinary.uploader.destroy(p.publicId), p.originalId && cloudinary.uploader.destroy(p.originalId)]);
  await db.collection('photos').deleteOne({ id: req.params.id }); res.json({ ok: true });
});

// ---- RSVP
app.post('/api/rsvp', async (req, res) => {
  const b = req.body; if (!b.name || typeof b.attending !== 'boolean') return res.status(400).json({ error: 'Name and response are required.' });
  const r = { id: id(), name: b.name, email: b.email || '', phone: b.phone || '', attending: b.attending, plusOne: !!b.plusOne && b.attending, plusOneName: b.plusOneName || '', events: b.events || [], dietary: b.dietary || '', access: b.access || '', createdAt: Date.now() };
  await db.collection('rsvps').insertOne(r); res.json({ ok: true });
});
app.get('/api/admin/rsvps', admin, async (_, res) => res.json(await db.collection('rsvps').find().toArray()));
app.patch('/api/admin/rsvps/:id', admin, async (req, res) => {
  const r = await db.collection('rsvps').findOne({ id: req.params.id }); if (!r) return res.sendStatus(404);
  await db.collection('rsvps').updateOne({ id: req.params.id }, { $set: { ...req.body, id: r.id } });
  res.json(await db.collection('rsvps').findOne({ id: req.params.id }));
});
app.delete('/api/admin/rsvps/:id', admin, async (req, res) => {
  await db.collection('rsvps').deleteOne({ id: req.params.id }); res.json({ ok: true });
});

// ---- guest wishes
app.post('/api/wishes', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!name || !message) return res.status(400).json({ error: 'Name and wishes are required.' });
  if (name.length > 80 || message.length > 1000) return res.status(400).json({ error: 'Name must be at most 80 characters and wishes at most 1,000 characters.' });
  const wish = { id: id(), name, message, createdAt: Date.now() };
  await db.collection('wishes').insertOne(wish);
  res.json({ ok: true });
});
app.get('/api/admin/wishes', admin, async (_, res) => res.json(await db.collection('wishes').find().sort({ createdAt: -1 }).toArray()));
app.delete('/api/admin/wishes/:id', admin, async (req, res) => {
  await db.collection('wishes').deleteOne({ id: req.params.id });
  res.json({ ok: true });
});

// ---- serve built client (when co-hosted) or backend status
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (_, res) => res.json({ ok: true, service: 'chi-amara26-server' }));
}

if (!E.VERCEL) {
  getDb().catch(console.error);
  app.listen(E.PORT || 4000, () => console.log('CHI-AMARA26 server on', E.PORT || 4000));
}

export default app;
