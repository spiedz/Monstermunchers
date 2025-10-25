# 🚀 MonsterMunchers Deployment Guide

This guide covers multiple deployment options for your streaming app.

## 📋 Prerequisites

- Node.js 18+ installed
- Server with SSH access
- Web server (Apache/Nginx) configured

## 🔧 Setup Instructions

### 1. Environment Variables

Copy `env.example` to `.env` and configure:

```bash
cp env.example .env
```

Edit `.env` with your values:
```env
REACT_APP_TMDB_API_KEY=your_tmdb_api_key_here
REACT_APP_OPENROUTER_API_KEY=your_openrouter_api_key_here
SERVER_HOST=your-server-ip
SERVER_USER=your-username
SERVER_PATH=/var/www/html
SERVER_PORT=22
```

## 🚀 Deployment Options

### Option 1: GitHub Actions (Recommended)

1. **Set up GitHub Secrets:**
   - Go to your GitHub repo → Settings → Secrets and variables → Actions
   - Add these secrets:
     - `SERVER_HOST`: Your server IP
     - `SERVER_USERNAME`: Your server username
     - `SERVER_SSH_KEY`: Your private SSH key
     - `SERVER_PORT`: SSH port (usually 22)
     - `REACT_APP_TMDB_API_KEY`: Your TMDB API key
     - `REACT_APP_OPENROUTER_API_KEY`: Your OpenRouter API key

2. **Update the workflow file:**
   - Edit `.github/workflows/deploy.yml`
   - Change `/path/to/your/web/directory` to your actual web directory

3. **Deploy:**
   - Push to `main` branch
   - Or manually trigger from Actions tab

### Option 2: Manual Script Deployment

#### Linux/Mac:
```bash
# Make script executable
chmod +x deploy.sh

# Deploy
./deploy.sh your-server-ip your-username /var/www/html
```

#### Windows PowerShell:
```powershell
# Deploy
.\deploy.ps1 -ServerIP "your-server-ip" -Username "your-username" -WebDirectory "/var/www/html"
```

### Option 3: NPM Scripts

```bash
# Using environment variables
export SERVER_USER=your-username
export SERVER_HOST=your-server-ip
export SERVER_PATH=/var/www/html

# Deploy with rsync
npm run deploy:rsync

# Or with SCP
npm run deploy:scp
```

### Option 4: Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build and run manually
docker build -t monstermunchers .
docker run -p 80:80 monstermunchers
```

## 🔧 Server Configuration

### Apache (.htaccess)
Create `.htaccess` in your web directory:
```apache
Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ index.html [QR,L]
```

### Nginx
Add to your nginx config:
```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

## 📁 File Structure After Deployment

```
/var/www/html/
├── build/
│   ├── static/
│   │   ├── css/
│   │   └── js/
│   ├── index.html
│   └── ...
├── .htaccess (for Apache)
└── nginx.conf (for Nginx)
```

## 🔍 Troubleshooting

### Common Issues:

1. **404 on refresh:**
   - Check your web server configuration
   - Ensure rewrite rules are set up

2. **API errors:**
   - Verify environment variables are set
   - Check API keys are correct

3. **Permission errors:**
   - Ensure web server has read access to files
   - Check file ownership

4. **Build fails:**
   - Check Node.js version
   - Clear npm cache: `npm cache clean --force`

## 🎯 Quick Deploy Commands

```bash
# Build only
npm run build

# Deploy with backup
./deploy.sh server-ip username /var/www/html

# Deploy with Docker
docker-compose up -d

# Deploy with GitHub Actions
git push origin main
```

## 📞 Support

If you encounter issues:
1. Check the build logs
2. Verify server configuration
3. Test API endpoints
4. Check browser console for errors

Happy streaming! 🎬