# Loan Recommendation Backend

A TypeScript Express.js backend API for loan recommendation system.

## Features

- **TypeScript** - Full TypeScript support with strict type checking
- **Express.js** - Fast, unopinionated web framework
- **Security** - Helmet.js for security headers
- **CORS** - Cross-origin resource sharing enabled
- **Logging** - Morgan HTTP request logger
- **Environment Variables** - Dotenv for configuration
- **Development Tools** - Hot reload with ts-node-dev

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
cp .env.example .env
```

3. Update the `.env` file with your configuration

### Development

Start the development server with hot reload:

```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Production

Build the project:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## API Endpoints

- `GET /` - API information
- `GET /health` - Health check endpoint

## Project Structure

```
src/
├── index.ts          # Main application entry point
├── routes/           # API routes (to be added)
├── controllers/      # Route controllers (to be added)
├── middleware/       # Custom middleware (to be added)
├── models/           # Data models (to be added)
└── utils/            # Utility functions (to be added)
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run clean` - Clean build directory

## Environment Variables

Create a `.env` file in the root directory:

```env
PORT=3000
NODE_ENV=development
```
