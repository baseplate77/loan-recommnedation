# Loan Recommendation System

A comprehensive loan recommendation platform with real-time updates, built with Next.js frontend and Express.js backend. Users can get personalized loan recommendations based on their financial profile, compare offers, and receive live updates when partner banks update their terms.

- **Loan Recommendations**: Get personalized loan offers based on salary, existing debts, and desired amount
- **Affordability Calculation**: Real-time calculation of affordability score and debt-to-income ratio
- **Offer Comparison**: Compare up to 3 loan offers side-by-side with detailed feature comparison
- **Real-time Updates**: Auto-refresh when partner banks update their offers via webhooks
- **Form Persistence**: Save and restore user inputs locally with validation
- **Partner Dashboard**: Dedicated interface for partners to update loan offers
- **Skeleton Loading**: Smooth loading states with animated skeletons
- **Alert Confirmations**: User-friendly confirmation dialogs for critical actions

### Security & Performance

- **Rate Limiting**: Per-IP and per-partner rate limiting
- **Webhook Security**: HMAC SHA-256 signature verification, timestamp validation, and idempotency
- **Input Validation**: Comprehensive server-side and client-side validation
- **Error Handling**: Proper error responses with detailed messages
- **Connection Status**: Real-time SSE connection monitoring

## 🏗️ Architecture

### Frontend (Next.js + TypeScript)

- **Framework**: Next.js 15.5.2 with App Router
- **Styling**: Tailwind CSS with shadcn/ui components
- **Icons**: Lucide React
- **Real-time**: Server-Sent Events (SSE) for live updates
- **State Management**: React hooks with localStorage persistence
- **UI Components**: shadcn/ui (Button, Input, Select, Dialog, AlertDialog, Skeleton)

### Backend (Express.js + TypeScript)

- **Framework**: Express.js 5.1.0
- **Language**: TypeScript with ES modules
- **Storage**: In-memory data store with real-time notifications
- **Security**: CORS, helmet, rate limiting, HMAC verification
- **Real-time**: Server-Sent Events with connection management
- **Middleware**: Morgan logging, JSON parsing, error handling

## 📁 Project Structure

```
loan-recommendation/
├── backend/                  # Express.js Backend
│   ├── src/
│   │   ├── index.ts          # Main server file with API routes
│   │   ├── types.ts          # TypeScript type definitions
│   │   ├── utils.ts          # Utility functions (EMI calc, validation)
│   │   ├── store.ts          # In-memory data store with SSE
│   │   └── webhook.ts        # Webhook service with HMAC verification
│   ├── package.json          # Backend dependencies
│   └── tsconfig.json         # TypeScript configuration
├── frontend/                 # Next.js Frontend
│   ├── app/
│   │   ├── page.tsx          # Main loan recommendation page
│   │   ├── partner/
│   │   │   └── page.tsx      # Partner dashboard for offer updates
│   │   ├── layout.tsx        # Root layout with global providers
│   │   ├── globals.css       # Global styles and Tailwind imports
│   │   ├── types.ts          # Frontend type definitions
│   │   ├── utils.ts          # Frontend utility functions
│   │   └── api.ts            # API client with error handling
│   ├── components/
│   │   ├── ui/               # shadcn/ui components
│   │   │   ├── button.tsx    # Button component
│   │   │   ├── input.tsx     # Input component
│   │   │   ├── select.tsx    # Select dropdown component
│   │   │   └── skeleton.tsx  # Skeleton loading component
│   │   └── offer-card-skeleton.tsx # Custom skeleton for offer cards
│   ├── lib/
│   │   └── utils.ts          # Utility functions for styling
│   ├── public/               # Static assets
│   ├── package.json          # Frontend dependencies
│   └── next.config.ts        # Next.js configuration
├── demo-webhook.sh           # Demo script for webhook testing
├── test-webhook-simple.sh    # Simple webhook test script
└── README.md                 # This documentation
```

## 🛠️ Installation & Setup

### Prerequisites

- **Node.js**: Version 18.0 or higher
- **npm**: Version 8.0 or higher (comes with Node.js)
- **Git**: For cloning the repository

### Quick Start

1. **Clone the repository**

   ```bash
   git clone repo-url
   cd loan-recommendation
   ```

2. **Install Backend Dependencies**

   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**

   ```bash
   cd ../frontend
   npm install
   ```

4. **Create Environment Files**

   **Backend Environment Variables:**

   ```bash
   cd ../backend
   cat > .env << EOF
   # Server Configuration
   PORT=3001
   SHARED_SECRET=partner_shared_secret
   API_KEY=test123
   EOF
   ```

   **Frontend Environment Variables:**

   ```bash
   cd ../frontend
   cat > .env.local << EOF
   # API Configuration
   NEXT_PUBLIC_API_URL=http://localhost:3001
   NEXT_PUBLIC_API_KEY=test123
   NEXT_PUBLIC_SHARED_SECRET=partner_shared_secret
   EOF
   ```

5. **Start Backend Server**

```bash
cd ../backend
npm run dev
```

✅ Backend will run on `http://localhost:3001`

6. **Start Frontend Server** (in new terminal)

   ```bash
   cd frontend
   npm run dev
   ```

   ✅ Frontend will run on `http://localhost:3000`

7. **Open your browser**
   Navigate to `http://localhost:3000` to use the application

## 🖥️ Frontend Features

### Main Loan Recommendation Page (`/`)

The main page provides a comprehensive loan recommendation experience:

#### Sample Values for Testing

To see loan offers, use these sample values:

```
Monthly Salary (AED): 15000
Existing Monthly Loans (AED): 2000
Desired Loan Amount (AED): 100000
Tenor (Months): 24
```

#### Key Features:

- **Form Validation**: Real-time validation with error messages
- **Affordability Calculation**: Shows affordability score and debt-to-income ratio
- **Skeleton Loading**: Animated loading states during API calls
- **Offer Cards**: Display loan offers with key details (APR, EMI, tenor)
- **Comparison Tray**: Compare up to 3 offers side-by-side in a detailed table
- **Alert Confirmations**: Confirmation dialogs for form reset and loan applications
- **Form Persistence**: Automatically saves and restores form data
- **Real-time Updates**: Auto-refresh when offers are updated via webhooks

#### Affordability Levels:

- **Excellent (80-100)**: Green indicator, multiple loan options
- **Good (60-79)**: Yellow indicator, some loan options available
- **Needs Attention (0-59)**: Red indicator, limited or no loan options

### Partner Dashboard (`/partner`)

A dedicated interface for partners to manage loan offers:

#### Key Features:

- **Live Connection Status**: Shows SSE connection status with indicators
- **Offer Management**: View all current loan offers with details
- **Webhook Updates**: Send updates via secure webhook with HMAC signature
- **Real-time Refresh**: Auto-refresh when offers are updated
- **Update History**: Track recent changes with timestamps
- **Sticky Header**: Navigation remains visible while scrolling
- **Loading States**: Animated refresh button with 2-second delay

#### Partner Capabilities:

- Update APR (Annual Percentage Rate)
- Modify maximum tenor months
- Real-time validation and error handling
- Secure signature generation for webhook requests

## 📚 API Documentation

### Base URL

```
http://localhost:3001
```

### Endpoints

#### 1. Health Check

```http
GET /
```

**Response:**

```json
{
  "status": "OK",
  "message": "Loan Recommendation API",
  "timestamp": "2025-01-04T10:30:00.000Z"
}
```

#### 2. Get All Offers

```http
GET /api/offers
```

**Response:**

```json
[
  {
    "id": "nx-cc-loan",
    "bankId": "wio",
    "bank": "Wio",
    "productType": "Personal Loan",
    "minSalary": 8000,
    "maxTenorMonths": 48,
    "interestAPR": 0.139
  }
]
```

#### 3. Calculate Affordability

```http
POST /api/affordability
Content-Type: application/json
```

**Request:**

```json
{
  "monthlySalaryAED": 15000,
  "existingLoanPaymentsAED": 2000,
  "desiredLoanAmtAED": 100000,
  "tenorMonths": 24
}
```

**Response:**

```json
{
  "affordabilityScore": 75.6,
  "dbr": 20.33,
  "emiAED": 4567.89,
  "eligibleOffers": [
    {
      "id": "tb-fixed",
      "bankId": "tabby",
      "bank": "Tabby Bank",
      "productType": "Personal Loan",
      "minSalary": 12000,
      "maxTenorMonths": 60,
      "interestAPR": 0.109,
      "estimatedEMI": 4234.56,
      "suitabilityScore": 85,
      "whyRecommended": "Recommended due to competitive interest rate, well above minimum salary requirement."
    }
  ]
}
```

**Rate Limit:** 30 requests per minute per IP

#### 4. Partner Webhook

```http
POST /api/partner/webhook
Content-Type: application/json
X-API-Key: test123
X-Idempotency-Key: unique-request-id
X-Timestamp: 2025-01-04T10:30:00Z
X-Signature: <HMAC-SHA256-signature>
```

**Request:**

```json
[
  {
    "id": "nx-cc-loan",
    "bankId": "wio",
    "interestAPR": 0.119,
    "maxTenorMonths": 60
  }
]
```

**Response:**

```json
{
  "message": "Webhook processed",
  "results": [
    {
      "id": "nx-cc-loan",
      "status": "updated"
    }
  ],
  "timestamp": "2025-01-04T10:30:00.000Z"
}
```

**Rate Limit:** 10 requests per minute per API key

#### 5. Real-time Updates (SSE)

```http
GET /api/updates/stream
```

**Response Stream:**

```
data: {"type":"CONNECTED","timestamp":"2025-01-04T10:30:00.000Z"}

data: {"type":"OFFERS_UPDATED","timestamp":"2025-01-04T10:31:00.000Z","updatedOffers":["nx-cc-loan"]}
```

### Error Responses

All endpoints return standardized error responses:

```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable error message",
  "details": ["Additional error details (optional)"]
}
```

**Common Error Codes:**

- `VALIDATION_ERROR` (400): Invalid input data
- `RATE_LIMIT_EXCEEDED` (429): Too many requests
- `INVALID_API_KEY` (401): Invalid or missing API key
- `INVALID_SIGNATURE` (401): Invalid HMAC signature
- `INTERNAL_ERROR` (500): Server error

## 🔒 Webhook Security

### Required Headers

- `X-API-Key`: Partner identification
- `X-Idempotency-Key`: Request deduplication (1-minute window)
- `X-Timestamp`: ISO8601 timestamp (max 5-minute skew)
- `X-Signature`: HMAC-SHA256 signature of request body

### Signature Generation

```bash
# Example signature generation
BODY='[{"id":"nx-cc-loan","bankId":"wio","interestAPR":0.119,"maxTenorMonths":60}]'
SECRET="partner_shared_secret"
SIGNATURE=$(printf "$BODY" | openssl dgst -sha256 -hmac "$SECRET" -binary | openssl base64)
```

### Partner Configuration

Partners are configured with:

- API key for identification
- Allowed bank IDs for authorization
- Shared secret for signature verification
- Rate limit (requests per minute)

## 🧮 Financial Calculations

### EMI Formula

```
EMI = P × r × (1+r)^n / ((1+r)^n - 1)

Where:
- P = Principal loan amount
- r = Monthly interest rate (APR/12)
- n = Number of months (tenor)
```

### Debt-to-Income Ratio (DBR)

```
DBR = (Existing Monthly Payments + New EMI) / Monthly Salary
```

### Affordability Score

```
Score = max(0, min(100, 100 - DBR × 100 × 1.2))

Levels:
- Excellent: 80-100
- Good: 60-79
- Needs Attention: 0-59
```

### Suitability Scoring

Offers are ranked based on:

- Interest rate (lower is better) - 30 points
- Salary buffer above minimum - 25 points
- EMI affordability - 25 points
- Tenor flexibility - 20 points

## 🧪 Demo Script

### 1. Start the Application

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

### 2. Open Browser

Navigate to `http://localhost:3000`

### 3. Test Loan Calculation

1. Enter sample data:
   - Monthly Salary: 15000
   - Existing Loans: 2000
   - Desired Amount: 100000
   - Tenor: 24 months
2. Click "Get Recommendations"
3. Observe affordability score and loan offers

### 4. Test Webhook & Real-time Updates

```bash
# Generate webhook request
BODY='[{"id":"nx-cc-loan","bankId":"wio","interestAPR":0.119,"maxTenorMonths":60}]'
SIG=$(printf "$BODY" | openssl dgst -sha256 -hmac "partner_shared_secret" -binary | openssl base64)

curl -X POST http://localhost:3001/api/partner/webhook \
  -H "Content-Type: application/json" \
  -H "X-API-Key: test123" \
  -H "X-Idempotency-Key: demo-$(date +%s)" \
  -H "X-Timestamp: $(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  -H "X-Signature: $SIG" \
  -d "$BODY"
```

5. Watch the frontend auto-refresh with updated offers
6. Check the "Live Updates" indicator in the header

### 5. Test Comparison Feature

1. After getting recommendations, check 2-3 offers
2. Click "Compare" button
3. View side-by-side comparison

## 📊 Trade-offs & Design Decisions

### In-Memory Storage

**Pros:**

- Fast read/write operations
- Simple setup for demo
- No external dependencies

**Cons:**

- Data lost on restart
- Not suitable for production scale
- No persistence across instances

**Production Alternative:** Redis or PostgreSQL

### Server-Sent Events vs WebSockets

**SSE Choice Rationale:**

- Simpler implementation
- Built-in reconnection
- HTTP-friendly (works through proxies)
- Unidirectional updates sufficient

**WebSocket Alternative:** For bidirectional communication

### Rate Limiting Strategy

**Current:** In-memory counters with time windows
**Production:** Redis-based distributed rate limiting

### Security Considerations

**Implemented:**

- HMAC signature verification
- Timestamp validation (5-min window)
- Idempotency keys
- Input validation
- CORS configuration

**Additional for Production:**

- HTTPS enforcement
- API key rotation
- Request logging and monitoring
- DDoS protection

### Frontend State Management

**Current:** React hooks with local storage
**Scalability:** Consider Redux/Zustand for complex state

## 🚀 Production Deployment

### Environment Variables

```bash
# Backend
PORT=3001
FRONTEND_URL=https://your-frontend-domain.com

# Frontend
NEXT_PUBLIC_API_URL=https://your-api-domain.com
```
