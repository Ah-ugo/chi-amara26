// Uploads the couple's photos to Cloudinary as chiamara26/p01 ... so the site can serve them via CDN.
import 'dotenv/config';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'public', 'photos');
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.jpg'))) {
  const r = await cloudinary.uploader.upload(path.join(dir, f), { public_id: `chiamara26/${f.replace('.jpg', '')}`, overwrite: true });
  console.log('uploaded', r.public_id);
}
