# TomocoTV - Free Movie & TV Series Streaming Platform

**TomocoTV** is a fast, responsive movie and TV series streaming web application inspired by the modern **MovieBox** (`themoviebox.xyz`) aesthetic. Built with **Next.js 15**, **React 19**, and **Tailwind CSS**, it features an electric cyan-emerald dark theme, consumes **The Movie Database (TMDB) API** for a comprehensive global entertainment catalog, and embeds **VidAPI.ru** and multiple fallback video servers for 100% free streaming with zero paywalls.

---

## 🌟 Key Highlights & UI Design

- 🎨 **MovieBox Visual Styling**:
  - Deep charcoal slate-black palette (`#0a0d14`, `#10141e`, `#131825`) with electric cyan (`#1CB7FF`) and mint emerald (`#2FF58B`) gradient accents.
  - Multi-slide spotlight Hero Banner with thumbnail indicators and trailer previews.
  - MovieBox media cards with `HD` / `4K` badges, gold star ratings, glowing hover animations, and fast-play overlays.
  - Section headers with glowing pill indicators (⚡ *Trending Now*, 🏆 *Top 10 Today*, 🔥 *Blockbuster Movies*, 📺 *TV Shows*, 🍿 *Action*, 🚀 *Sci-Fi*, 🎌 *Anime*).
- 🔓 **100% Free & Unlocked**: Every single movie, TV series, season, episode, and streaming server is fully accessible without subscriptions or accounts.
- ⚡ **Multi-Server Streaming Player**:
  - 🚀 **Server 1**: VidAPI (`vaplayer.ru` / `vidapi.ru`)
  - ⚡ **Server 2**: VidLink (`vidlink.pro`)
  - 🌐 **Server 3**: VidSrc (`vidsrc.xyz`)
  - 💎 **Server 4**: EmbedSu (`embed.su`)
  - 🎬 **Server 5**: AutoEmbed (`player.autoembed.cc`)
- 📺 **TV Hub & Episode Selector**: Interactive Season & Episode drawer with episode thumbnails, titles, runtimes, and Next/Previous navigation.
- 🔍 **Instant Predictive Search**: Real-time debounced live search with dropdown autocomplete.
- 🎯 **Advanced Filter Engine**: Filter by Media Type (Movie/TV), Genres, Release Year, and Sorting criteria.
- 🍿 **Library & History**: Local storage persistence for Watchlist bookmarks and recently watched titles.

---

## 🚀 Getting Started

### 1. Installation
```bash
# Navigate to the project directory
cd /Users/m2air/Documents/personalCode/movie

# Install dependencies (if not already installed)
npm install
```

### 2. Running Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Production Build
```bash
npm run build
npm start
```

---

## ⚖️ Disclaimer
TomocoTV is built for educational purposes. All media catalog metadata is provided by The Movie Database (TMDB). TomocoTV does not host or store any video files on its servers; all video streams are embedded from third-party services (such as VidAPI).
