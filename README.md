# 📚 Personal Library

A beautiful, interactive personal library management system where you can organize books, movies, games, and websites on virtual shelves.

## Features

- 📖 **Organize Items**: Drag and drop items between shelves
- ⭐ **Rate & Review**: Star ratings and personal thoughts/reviews
- 📊 **Auto-Fetch Data**: Automatically retrieves cover images and details from online databases
- 📈 **Track Progress**: Reading tracker for books, time tracker for games
- 🎨 **Customizable**: Customize library appearance, shelves, and aisle
- 🔍 **Search**: Find items quickly with the search feature
- 🔗 **Share & Collaborate**: Export/import libraries and collaborate in real-time

## Deployment

### Option 1: Deploy to Vercel (Recommended)

1. **Create a GitHub Repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/personal-library.git
   git push -u origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Sign up/Login with your GitHub account
   - Click "New Project"
   - Import your GitHub repository
   - Vercel will auto-detect it's a static site
   - Click "Deploy"
   - Your site will be live in seconds!

3. **Custom Domain (Optional)**
   - In Vercel dashboard, go to your project
   - Click "Settings" → "Domains"
   - Add your custom domain

### Option 2: Deploy to GitHub Pages

1. **Create GitHub Repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/personal-library.git
   git push -u origin main
   ```

2. **Enable GitHub Pages**
   - Go to your repository on GitHub
   - Click "Settings" → "Pages"
   - Under "Source", select "Deploy from a branch"
   - Choose "main" branch and "/ (root)" folder
   - Click "Save"
   - Your site will be available at: `https://YOUR_USERNAME.github.io/personal-library/`

3. **Update Base Path (if needed)**
   - If deploying to a subdirectory, update paths in `index.html`

### Option 3: Manual Deployment

Simply upload the `library` folder contents to any web hosting service:
- Netlify
- Cloudflare Pages
- AWS S3 + CloudFront
- Any static hosting service

## Local Development

1. Open `index.html` in a web browser
2. Or use a local server:
   ```bash
   # Python
   python -m http.server 8000
   
   # Node.js
   npx serve
   
   # PHP
   php -S localhost:8000
   ```

## File Structure

```
library/
├── index.html      # Main HTML file
├── styles.css      # All styling
├── script.js       # All functionality
└── README.md       # This file
```

## Browser Support

- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera

## Data Storage

All data is stored locally in your browser's localStorage. To backup:
- Use the "Share Library" → "Export" feature
- Or manually copy localStorage data from browser DevTools

## License

Free to use and modify!

