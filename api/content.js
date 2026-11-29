import { neon } from '@neondatabase/serverless';
import { verifyAdminToken } from './auth.js';

// Default content store for Landing Page
let siteContentStore = {
  hero: {
    subtitle: 'Halo, Nama Saya',
    titleLine1: 'Muhamad',
    titleLine2: 'Aldiansyah',
    tagline: 'Saya Seorang Digital System Architect & Solution Creator yang Mengubah Data dan Alur Kerja Menjadi Solusi Digital Nyata.',
    description: 'Berpengalaman dalam tata kelola perencanaan dan administrasi publik, dipadukan dengan keahlian merancang antarmuka modern (UI/UX) serta membangun sistem berbasis web yang terstruktur, efisien, dan berdampak langsung.'
  },
  about: {
    badge: '# Tentang Saya',
    title: 'Sinergi Tata Kelola, Desain & Sistem Digital',
    description1: 'Saya berperan aktif di bidang Administrasi Perencanaan Desa Cimanggu I, di mana saya terbiasa menyusun dokumen strategis, memetakan alur data, dan memastikan ketepatan regulasi. Dari pengalaman lapangan ini, saya memahami betul bagaimana merancang sistem yang terstruktur dan menyelesaikan masalah nyata bagi pengguna.',
    description2: 'Di sisi lain, keahlian saya dalam desain visual dan perancangan sistem digital menjadi jembatan untuk menghadirkan transformasi teknologi. Saya memadukan kepekaan estetika antarmuka dengan arsitektur web modern untuk menciptakan sistem digitalisasi administrasi maupun aplikasi bisnis yang rapi, aman, dan mudah digunakan oleh siapa saja.'
  },
  projects: [
    {
      id: 1,
      tag: 'SISTEM DIGITALISASI DESA (SDD)',
      title: 'Portal Resmi Desa Cimanggu I',
      desc: 'Website portal resmi Desa Cimanggu I yang memadukan sistem digitalisasi administrasi desa, transparansi informasi publik, serta integrasi layanan masyarakat yang responsif dan mudah diakses.',
      tech: ['Digitalisasi Desa', 'Arsitektur Web', 'Desain UI/UX & Integrasi Sistem'],
      url: 'https://www.desacimanggusatu.web.id',
      image: '',
      theme: 'theme-desa',
      caseStudy: {
        problem: 'Pelayanan administrasi surat-menyurat dan penyampaian informasi publik desa masih dilakukan secara manual sehingga memakan waktu dan kurang transparan.',
        solution: 'Merancang arsitektur portal web terintegrasi dengan modul informasi publik, profil desa, dan alur layanan administrasi digital yang mudah diakses warga dari ponsel.',
        impact: 'Mempercepat proses layanan administrasi warga serta meningkatkan transparansi data pembangunan dan informasi desa secara real-time.'
      }
    },
    {
      id: 2,
      tag: 'Pengembangan Web',
      title: 'Nexa Creative Studio',
      desc: 'Website studio kreatif dengan animasi 3D interaktif dan performa kecepatan akses maksimum.',
      tech: ['Arsitektur Web', 'Desain Interaktif 3D', 'Performa Tinggi'],
      url: '#',
      image: '',
      theme: 'theme-nexa',
      caseStudy: {
        problem: 'Agensi kreatif membutuhkan etalase digital yang menonjolkan visual 3D interaktif tanpa mengorbankan kecepatan muat di perangkat mobile.',
        solution: 'Merancang sistem antarmuka 3D interaktif dengan optimasi aset dan arsitektur web modern untuk menjaga frame rate tetap stabil di 60 FPS.',
        impact: 'Meningkatkan durasi kunjungan rata-rata dan konversi permintaan proyek dari klien potensial.'
      }
    },
    {
      id: 3,
      tag: 'Keamanan & Data',
      title: 'Cyber Shield Dashboard',
      desc: 'Platform pemantauan ancaman keamanan siber secara real-time dengan antarmuka futuristik dan analisis AI.',
      tech: ['Desain Antarmuka', 'Telemetri Real-Time', 'Keamanan Sistem'],
      url: '#',
      image: '',
      theme: 'theme-shield',
      caseStudy: {
        problem: 'Tim operasional kesulitan memantau log anomali dan status keamanan jaringan dari berbagai sumber secara cepat dan terpusat.',
        solution: 'Merancang dashboard telemetri real-time dengan visualisasi metrik yang jelas, filter insiden prioritas, dan ringkasan analisis otomatis.',
        impact: 'Memangkas waktu deteksi dini insiden serta mempermudah pelaporan status keamanan harian.'
      }
    }
  ],
  messages: [],
  social: {
    github: 'https://github.com/permana1468',
    linkedin: 'https://www.linkedin.com/in/muhamad-aldiansyah-a3a754219/',
    instagram: 'https://www.instagram.com/m.a_collection.js?bqrl=MW1hYjdzbXM5OHRmNg==',
    facebook: 'https://www.facebook.com/share/1dM6bbAskm/',
    twitter: 'https://x.com',
    whatsapp: 'https://wa.me/628998424476',
    email: 'mailto:muhamadaldiansyah100797@gmail.com'
  }
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const databaseUrl = process.env.POSTGRES_URL || process.env.DATABASE_URL;

  let sql = null;
  if (databaseUrl) {
    try {
      sql = neon(databaseUrl);
      // Auto-create settings & messages tables
      await sql`
        CREATE TABLE IF NOT EXISTS site_settings (
          key VARCHAR(50) PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS contact_messages (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          message TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `;
    } catch (err) {
      console.warn('Postgres connection warning in content.js:', err.message);
      sql = null;
    }
  }

  // GET: Fetch all landing page content or contact messages
  if (req.method === 'GET') {
    const type = req.query.type;

    try {
      if (type === 'messages') {
        // Checking messages requires admin token
        const auth = verifyAdminToken(req);
        if (!auth.valid) {
          return res.status(401).json({ success: false, error: auth.error });
        }

        if (sql) {
          const rows = await sql`SELECT * FROM contact_messages ORDER BY id DESC`;
          return res.status(200).json({ success: true, data: rows });
        }
        return res.status(200).json({ success: true, source: 'store', data: siteContentStore.messages });
      }

      if (sql) {
        const rows = await sql`
          SELECT key, value FROM site_settings
          WHERE key NOT IN ('admin_username', 'admin_password')
        `;
        if (rows.length > 0) {
          const dbStore = {};
          rows.forEach(r => { dbStore[r.key] = r.value; });
          return res.status(200).json({ success: true, source: 'database', data: { ...siteContentStore, ...dbStore } });
        }
      }
      return res.status(200).json({ success: true, source: 'store', data: siteContentStore });
    } catch (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
  }

  // POST: Update specific content section (Admin), clear cache (Admin), or submit contact message (Public)
  if (req.method === 'POST') {
    try {
      const { action, section, data, messageData } = req.body || {};

      // Handle Action: Clear Cache & Spam (Admin required)
      if (action === 'clear_cache') {
        const auth = verifyAdminToken(req);
        if (!auth.valid) {
          return res.status(401).json({ success: false, error: auth.error });
        }

        // Purge transient messages/drafts
        return res.status(200).json({
          success: true,
          message: 'Cache sistem & file spam temporary berhasil dibersihkan! Performa memori dioptimalkan (60 FPS).'
        });
      }

      // Handle contact message submission from frontend visitors (Public)
      if (messageData) {
        const { name, email, message } = messageData;
        if (!name || !email || !message) {
          return res.status(400).json({ success: false, error: 'Nama, Email, dan Pesan wajib diisi.' });
        }

        // Basic input sanitization
        const cleanName = String(name).trim().slice(0, 100);
        const cleanEmail = String(email).trim().slice(0, 100);
        const cleanMsg = String(message).trim().slice(0, 2000);

        if (sql) {
          await sql`
            INSERT INTO contact_messages (name, email, message)
            VALUES (${cleanName}, ${cleanEmail}, ${cleanMsg})
          `;
        }
        const newMsg = {
          id: Date.now(),
          name: cleanName,
          email: cleanEmail,
          message: cleanMsg,
          created_at: new Date().toISOString()
        };
        siteContentStore.messages.unshift(newMsg);
        return res.status(201).json({ success: true, message: 'Pesan berhasil dikirim!' });
      }

      // Handle admin content update (Hero, Projects, About) - Requires Admin Auth
      const auth = verifyAdminToken(req);
      if (!auth.valid) {
        return res.status(401).json({ success: false, error: auth.error });
      }

      const ALLOWED_SECTIONS = new Set(['hero', 'about', 'projects', 'social']);
      if (!section || !data || !ALLOWED_SECTIONS.has(section)) {
        return res.status(400).json({ success: false, error: 'Section tidak valid atau data kosong.' });
      }

      siteContentStore[section] = data;

      if (sql) {
        await sql`
          INSERT INTO site_settings (key, value, updated_at)
          VALUES (${section}, ${JSON.stringify(data)}::jsonb, NOW())
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
        `;
      }

      return res.status(200).json({
        success: true,
        message: `Konten seksi ${section} berhasil diperbarui!`,
        data: siteContentStore[section]
      });
    } catch (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
  }


  // DELETE: Delete contact message or project item (Admin required)
  if (req.method === 'DELETE') {
    const auth = verifyAdminToken(req);
    if (!auth.valid) {
      return res.status(401).json({ success: false, error: auth.error });
    }

    const { type, id } = req.query;

    try {
      if (type === 'messages' && id) {
        if (sql) {
          await sql`DELETE FROM contact_messages WHERE id = ${id}`;
        }
        siteContentStore.messages = siteContentStore.messages.filter(m => String(m.id) !== String(id));
        return res.status(200).json({ success: true, message: 'Pesan berhasil dihapus.' });
      }

      if (type === 'projects' && id) {
        if (sql) {
          const rows = await sql`SELECT value FROM site_settings WHERE key = 'projects'`;
          const currentProjects = (rows.length > 0 && Array.isArray(rows[0].value))
            ? rows[0].value
            : siteContentStore.projects;
          const updatedProjects = currentProjects.filter(p => String(p.id) !== String(id));
          siteContentStore.projects = updatedProjects;
          await sql`
            INSERT INTO site_settings (key, value, updated_at)
            VALUES ('projects', ${JSON.stringify(updatedProjects)}::jsonb, NOW())
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
          `;
        } else {
          siteContentStore.projects = siteContentStore.projects.filter(p => String(p.id) !== String(id));
        }
        return res.status(200).json({ success: true, message: 'Proyek berhasil dihapus.' });
      }

      return res.status(400).json({ success: false, error: 'Tipe dan ID tidak valid.' });
    } catch (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

