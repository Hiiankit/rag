# Voosh Frontend

A React TypeScript frontend with Tailwind CSS for the Voosh application.

## Features

- ⚛️ React 18 with TypeScript
- 🎨 Tailwind CSS for styling
- ⚡ Vite for fast development
- 🔄 Health check integration with backend
- 📱 Responsive design

## Setup

1. Install dependencies:
```bash
npm install --prefix frontend
```

2. Start development server:
```bash
npm run dev --prefix frontend
```

3. Build for production:
```bash
npm run build --prefix frontend
```

## Development

The frontend runs on `http://localhost:3000` and automatically proxies API requests to the backend at `http://localhost:4000`.

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Header.tsx
│   │   └── HealthCheck.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```
