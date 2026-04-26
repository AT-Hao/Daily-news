# AGENTS.md - Coding Guidelines for Daily News App

A daily news delivery application with React 19 + Vite frontend and Node.js + Express + MongoDB backend. UI is in Chinese, code in English.

## Build / Lint / Test Commands

### Frontend (React + Vite)
```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:5174)
npm run build        # Production build to dist/
npm run lint         # Run ESLint (no semicolons enforced)
```

### Backend (Express + MongoDB)
```bash
cd backend
npm install          # Install dependencies
npm start            # Start production server
npm run dev          # Start with nodemon (development)
npm test             # Run all Jest tests
npm test -- auth     # Run single test by pattern (e.g., "auth")
```

### Docker (Full Stack)
```bash
docker-compose up -d              # Start all services
docker-compose down               # Stop all services
docker-compose up -d --build      # Rebuild and start
```

## Code Style Guidelines

### JavaScript/React (Frontend)
**Imports (Group: React → Third-party → Components → Services → CSS):**
```javascript
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import './index.css'
```
**Component Structure:**
- Use arrow functions for components
- Destructure props in parameter list
- No semicolons (enforced by convention)
```javascript
const ComponentName = ({ prop1, prop2 }) => {
  const { user } = useAuth()
  // ...
}
export default ComponentName
```
**Naming Conventions:**
- Components: PascalCase (e.g., `AuthContext.jsx`)
- Hooks: camelCase with `use` prefix (e.g., `useAuth`)
- Files: Match component name exactly
- CSS classes: Tailwind utility classes preferred
**ESLint Rules:**
- No semicolons
- React Hooks rules enabled
- React Refresh for Vite
- Unused vars error (except ALL_CAPS)

### Node.js/Express (Backend)
**Imports (Group: Core → Third-party → Local modules):**
```javascript
const express = require('express')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
```
**Route Handlers:**
- Use async/await with try/catch
- Return early for validation errors
- Chinese error messages with specific error codes
```javascript
router.post('/endpoint', async (req, res) => {
  try {
    if (!req.body.required) {
      return res.status(400).json({ 
        error: '缺少必填字段',
        code: 'MISSING_FIELDS'
      })
    }
    res.json({ message: '成功', data: result })
  } catch (error) {
    console.error('操作失败:', error)
    res.status(500).json({ 
      error: '服务器内部错误',
      code: 'OPERATION_FAILED'
    })
  }
})
```
**MongoDB/Mongoose:**
- Use Schema definitions with validation
- Instance methods for business logic (e.g., `comparePassword`)
- Pre-save hooks for data processing (e.g., password hashing)
- Always exclude sensitive fields in `toJSON()`
```javascript
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password)
}
userSchema.methods.toJSON = function() {
  const user = this.toObject()
  delete user.password
  return user
}
```

### Styling (Tailwind CSS v4)
**Design System:**
- Primary colors: Neutral grays (`#171717`, `#fafafa`)
- Accent: Blue (`#3b82f6`)
- Status colors: Green (success), Amber (warning), Red (error)
- Typography: Inter font with increased letter-spacing
**Tailwind Patterns:**
- Use arbitrary values sparingly: `bg-[#171717]`
- Responsive prefixes: `sm:`, `md:`, `lg:`
- Tailwind v4 uses `@import "tailwindcss"` in CSS

### Environment Variables
**Frontend:** `frontend/.env`
```
VITE_API_URL=http://localhost:5000/api
```
**Backend:** `backend/.env`
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/daily-news
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
NEWSAPI_KEY=your-newsapi-key
CLIENT_URL=http://localhost:5174
```

## Project Structure
```
news-app/
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI components (Layout, ProtectedRoute)
│   │   ├── contexts/      # React context providers
│   │   ├── pages/         # Route-level components
│   │   ├── services/      # API clients (axios)
│   │   └── assets/        # Static files
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── config/           # Passport configuration
│   ├── middleware/       # Express middleware (auth)
│   ├── models/           # Mongoose schemas (User, NewsArticle, EmailLog)
│   ├── routes/           # API route handlers (auth, user, news, email)
│   ├── services/         # Business logic
│   └── server.js         # Entry point
└── docker-compose.yml
```

## API Patterns
**Base URL:** `/api`
**Response Format:**
```json
{
  "message": "操作结果",
  "data": { },
  "error": "错误信息",
  "code": "ERROR_CODE"
}
```
**Authentication:** Bearer token in Authorization header

## Security Guidelines
- Password hashing with bcrypt (salt rounds: 10)
- JWT token expiration (7 days default)
- Rate limiting: 100 requests per 15 minutes
- Helmet middleware for security headers
- CORS configured for localhost in development
- Exclude sensitive fields (password) from JSON responses

## Pre-commit Checklist
- [ ] Run `npm run lint` in frontend
- [ ] Verify backend starts without errors (`npm run dev`)
- [ ] Check for console.log statements (remove or keep intentional ones)
- [ ] Ensure no hardcoded secrets in code
- [ ] Test API endpoints if modified
