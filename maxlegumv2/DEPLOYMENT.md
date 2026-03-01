# 🏛️ Maxlegum Website — Deployment Guide

## Project Structure

```
maxlegum-website/
├── index.html              ← Standalone production-ready website (zero dependencies)
├── server/
│   ├── server.js           ← Express API (contact form + email)
│   ├── package.json
│   └── .env.example        ← Copy to .env with real credentials
└── DEPLOYMENT.md           ← This file
```

---

## Option A: Static Hosting + Serverless API (Recommended)

### 1. Deploy Frontend → Vercel / Netlify

**Vercel (fastest):**
```bash
npm i -g vercel
vercel --prod
# Upload index.html → it will be served at your domain
```

**Netlify:**
- Go to https://netlify.com → "New site from drag and drop"
- Drop the `index.html` file
- Done — you get a live URL in seconds
- Connect a custom domain under Site Settings → Domain Management

---

### 2. Deploy Backend API → Railway / Render (Free tier available)

#### Railway:
```bash
npm i -g @railway/cli
cd server/
railway init
railway up
# Set environment variables in Railway dashboard
```

#### Render:
1. Push `server/` folder to a GitHub repo
2. Go to https://render.com → New Web Service
3. Connect your GitHub repo
4. Set Build Command: `npm install`
5. Set Start Command: `npm start`
6. Add Environment Variables from `.env.example`

---

## Option B: Full VPS Deployment (Ubuntu 22.04)

### Prerequisites
```bash
# SSH into your server
ssh root@your-server-ip

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 (process manager)
npm install -g pm2

# Install Nginx
sudo apt install nginx -y
```

### Deploy the Backend
```bash
# Clone or upload your project
git clone https://github.com/your-org/maxlegum.git /var/www/maxlegum

# Setup backend
cd /var/www/maxlegum/server
cp .env.example .env
nano .env   # Add your real SMTP credentials and FIRM_EMAIL

npm install
pm2 start server.js --name "maxlegum-api"
pm2 save
pm2 startup
```

### Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/maxlegum
```

Paste this Nginx config:
```nginx
server {
    listen 80;
    server_name maxlegum.com www.maxlegum.com;

    # Frontend
    root /var/www/maxlegum;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/maxlegum /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Add SSL with Certbot
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d maxlegum.com -d www.maxlegum.com
# Auto-renewal is set up automatically
```

---

## Option C: Vercel with API Routes (All-in-one)

Convert `server.js` to a Vercel serverless function:

```
maxlegum/
├── index.html
├── api/
│   └── contact.js    ← Serverless function
└── vercel.json
```

`vercel.json`:
```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" }
  ]
}
```

`api/contact.js` — same logic as server.js but as a single exported handler.

---

## DNS Configuration

Point your domain's DNS records to your hosting provider:

| Record | Name | Value |
|--------|------|-------|
| A | @ | your-server-ip |
| A | www | your-server-ip |
| CNAME | www | your-vercel-url.vercel.app |

---

## SEO Checklist

- [x] Meta title optimized: "Maxlegum Advocates & Consultants | Premier Law Firm in Delhi"
- [x] Meta description includes "Advocates in Delhi", "Shalinder Saini Lawyer"
- [x] Open Graph tags set
- [ ] Add `sitemap.xml` — submit to Google Search Console
- [ ] Register on Google Business Profile (maps.google.com/business)
- [ ] Add Schema.org `LegalService` structured data:

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "LegalService",
  "name": "Maxlegum Advocates & Consultants",
  "url": "https://maxlegum.com",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "New Delhi",
    "addressRegion": "DL",
    "addressCountry": "IN"
  },
  "telephone": "+91-98XXXXXXXX",
  "priceRange": "$$",
  "areaServed": ["Delhi", "Gurugram", "NCR"],
  "knowsAbout": ["Civil Law", "Criminal Law", "Corporate Law", "Writ Petitions", "Customs Law"]
}
</script>
```

---

## Contact Form — Update API URL in index.html

In `index.html`, find the `handleSubmit` function and replace with a real API call:

```javascript
async function handleSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const data = {
    firstName: form[0].value,
    lastName: form[1].value,
    email: form[2].value,
    phone: form[3].value,
    practiceArea: form[4].value,
    message: form[5].value,
  };
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      document.getElementById('formWrap').style.display = 'none';
      document.getElementById('formSuccess').classList.add('show');
    } else {
      alert('Something went wrong. Please try again.');
    }
  } catch {
    alert('Network error. Please call us directly.');
  }
}
```

---

## Support

For technical issues with this codebase, review:
- Node.js docs: https://nodejs.org
- Vercel docs: https://vercel.com/docs
- Nginx docs: https://nginx.org/en/docs
- Let's Encrypt: https://letsencrypt.org

*Built for Maxlegum Advocates & Consultants, New Delhi.*
