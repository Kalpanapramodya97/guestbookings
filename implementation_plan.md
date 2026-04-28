# MirissaGuestBookings — Implementation Plan

> **Goal:** Build a production-ready, on-premise Guest House Booking Engine for a small tourism business in Mirissa, Sri Lanka. Fully containerized with Docker, orchestrated via Docker Compose, fronted by NGINX, and automated with a Jenkins CI/CD pipeline.

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        HOST MACHINE                             │
│                    (Local Server / PC)                           │
│                                                                 │
│  ┌───────────┐    ┌──────────────────────────────────────────┐  │
│  │  Jenkins   │    │         Docker Compose Network           │  │
│  │ (CI/CD)    │    │                                          │  │
│  │  :8080     │    │  ┌─────────┐   ┌─────────┐  ┌────────┐ │  │
│  │            │──▶ │  │  NGINX  │──▶│ Backend │──▶│PostgreSQL│ │  │
│  └───────────┘    │  │  :80/443 │   │ (Express)│  │  :5432 │ │  │
│                    │  │         │   │  :5000   │  │        │ │  │
│                    │  │         │   └─────────┘  └────────┘ │  │
│                    │  │         │                             │  │
│                    │  │         │──▶┌──────────┐             │  │
│                    │  │         │   │ Frontend │             │  │
│                    │  └─────────┘   │ (React)  │             │  │
│                    │                │  :3000    │             │  │
│                    │                └──────────┘             │  │
│                    └──────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────┐                                           │
│  │ uploads/ (volume) │  ← Room images persisted on host         │
│  └──────────────────┘                                           │
└─────────────────────────────────────────────────────────────────┘
```

**Request Flow:**
1. Browser → NGINX `:80` → routes `/api/*` to Backend `:5000`
2. Browser → NGINX `:80` → routes `/*` to Frontend `:3000`
3. Backend → PostgreSQL `:5432`
4. Uploaded images stored in a Docker volume mapped to host

---

## 2. Folder Structure

```
MirissaGuestBookings/
├── frontend/                  # React (Vite) application
│   ├── public/
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # Page-level components
│   │   ├── services/          # API call helpers (axios)
│   │   ├── context/           # Auth context
│   │   ├── hooks/             # Custom hooks
│   │   ├── assets/            # Static assets
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   └── vite.config.js
│
├── backend/                   # Node.js (Express) API
│   ├── src/
│   │   ├── config/            # DB connection, env config
│   │   ├── controllers/       # Route handlers
│   │   ├── middleware/        # Auth, error handling, upload
│   │   ├── models/            # Sequelize models
│   │   ├── routes/            # Express route definitions
│   │   ├── seeds/             # Seed data
│   │   ├── utils/             # Helpers (JWT, validators)
│   │   └── app.js             # Express app entry
│   ├── uploads/               # Image uploads (volume-mounted)
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   └── .env.example
│
├── nginx/
│   └── default.conf           # NGINX reverse proxy config
│
├── db/
│   └── init.sql               # Initial DB schema (fallback)
│
├── docker-compose.yml
├── Jenkinsfile
├── .env.example
├── .gitignore
└── README.md
```

---

## 3. Backend API Design

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user profile |

### Guest Houses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/guesthouses` | List all guest houses |
| GET | `/api/guesthouses/:id` | Get guest house details |
| POST | `/api/guesthouses` | Create guest house *(admin)* |
| PUT | `/api/guesthouses/:id` | Update guest house *(admin)* |
| DELETE | `/api/guesthouses/:id` | Delete guest house *(admin)* |

### Rooms
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/rooms` | List rooms (with filters) |
| GET | `/api/rooms/:id` | Get room details |
| POST | `/api/rooms` | Create room *(admin)* |
| PUT | `/api/rooms/:id` | Update room *(admin)* |
| DELETE | `/api/rooms/:id` | Delete room *(admin)* |
| POST | `/api/rooms/:id/images` | Upload room images *(admin)* |
| GET | `/api/rooms/:id/availability` | Check room availability |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings` | List bookings *(admin: all, user: own)* |
| GET | `/api/bookings/:id` | Get booking details |
| POST | `/api/bookings` | Create a new booking |
| PUT | `/api/bookings/:id` | Update booking status *(admin)* |
| DELETE | `/api/bookings/:id` | Cancel booking |

### Availability Calendar
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/availability?roomId=X&month=Y` | Monthly availability grid |

---

## 4. Database Schema

```sql
-- Users table
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20) DEFAULT 'guest',  -- 'guest' | 'admin'
    phone         VARCHAR(20),
    created_at    TIMESTAMP DEFAULT NOW(),
    updated_at    TIMESTAMP DEFAULT NOW()
);

-- Guest Houses
CREATE TABLE guest_houses (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    description TEXT,
    address     VARCHAR(300),
    phone       VARCHAR(20),
    email       VARCHAR(255),
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- Rooms
CREATE TABLE rooms (
    id              SERIAL PRIMARY KEY,
    guest_house_id  INT REFERENCES guest_houses(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    room_type       VARCHAR(50),       -- 'single' | 'double' | 'suite'
    max_guests      INT DEFAULT 2,
    price_per_night DECIMAL(10,2) NOT NULL,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- Room Images
CREATE TABLE room_images (
    id         SERIAL PRIMARY KEY,
    room_id    INT REFERENCES rooms(id) ON DELETE CASCADE,
    image_path VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Bookings
CREATE TABLE bookings (
    id             SERIAL PRIMARY KEY,
    user_id        INT REFERENCES users(id),
    room_id        INT REFERENCES rooms(id),
    check_in_date  DATE NOT NULL,
    check_out_date DATE NOT NULL,
    num_guests     INT DEFAULT 1,
    total_price    DECIMAL(10,2),
    status         VARCHAR(20) DEFAULT 'pending', -- pending|confirmed|cancelled|completed
    notes          TEXT,
    created_at     TIMESTAMP DEFAULT NOW(),
    updated_at     TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_dates CHECK (check_out_date > check_in_date)
);

-- Index for availability queries
CREATE INDEX idx_bookings_room_dates ON bookings(room_id, check_in_date, check_out_date);
CREATE INDEX idx_bookings_status ON bookings(status);
```

### ER Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : makes
    GUEST_HOUSES ||--o{ ROOMS : has
    ROOMS ||--o{ ROOM_IMAGES : has
    ROOMS ||--o{ BOOKINGS : "booked for"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
    }
    GUEST_HOUSES {
        int id PK
        string name
        text description
        string address
    }
    ROOMS {
        int id PK
        int guest_house_id FK
        string name
        string room_type
        decimal price_per_night
        boolean is_active
    }
    ROOM_IMAGES {
        int id PK
        int room_id FK
        string image_path
        boolean is_primary
    }
    BOOKINGS {
        int id PK
        int user_id FK
        int room_id FK
        date check_in_date
        date check_out_date
        decimal total_price
        string status
    }
```

---

## 5. Dockerfiles

### Backend Dockerfile — `backend/Dockerfile`

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Stage 2: Runtime
FROM node:20-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/node_modules ./node_modules
COPY . .

RUN mkdir -p /app/uploads && chown -R appuser:appgroup /app
USER appuser

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "src/app.js"]
```

### Frontend Dockerfile — `frontend/Dockerfile`

```dockerfile
# Stage 1: Build React app
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with lightweight server
FROM node:20-alpine
WORKDIR /app
RUN npm install -g serve
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/dist ./dist

USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000 || exit 1

CMD ["serve", "-s", "dist", "-l", "3000"]
```

---

## 6. docker-compose.yml

```yaml
version: "3.8"

services:
  # ---------- PostgreSQL ----------
  db:
    image: postgres:16-alpine
    container_name: mgb-db
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-mirissa_bookings}
      POSTGRES_USER: ${POSTGRES_USER:-mgb_user}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-changeme_strong_pw}
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-mgb_user}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - mgb-network

  # ---------- Backend API ----------
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: mgb-backend
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      NODE_ENV: production
      PORT: 5000
      DATABASE_URL: postgres://${POSTGRES_USER:-mgb_user}:${POSTGRES_PASSWORD:-changeme_strong_pw}@db:5432/${POSTGRES_DB:-mirissa_bookings}
      JWT_SECRET: ${JWT_SECRET:-change_this_jwt_secret}
    volumes:
      - uploads:/app/uploads
    networks:
      - mgb-network

  # ---------- Frontend ----------
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: mgb-frontend
    restart: unless-stopped
    depends_on:
      - backend
    networks:
      - mgb-network

  # ---------- NGINX Reverse Proxy ----------
  nginx:
    image: nginx:1.25-alpine
    container_name: mgb-nginx
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
      - uploads:/app/uploads:ro
    depends_on:
      - frontend
      - backend
    networks:
      - mgb-network

volumes:
  pgdata:
    driver: local
  uploads:
    driver: local

networks:
  mgb-network:
    driver: bridge
```

---

## 7. NGINX Configuration — `nginx/default.conf`

```nginx
upstream backend {
    server backend:5000;
}

upstream frontend {
    server frontend:3000;
}

server {
    listen 80;
    server_name localhost;

    client_max_body_size 10M;    # Allow image uploads up to 10MB

    # API requests → Backend
    location /api/ {
        proxy_pass         http://backend;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # Uploaded images → served from volume
    location /uploads/ {
        alias /app/uploads/;
        expires 7d;
        add_header Cache-Control "public, immutable";
    }

    # Everything else → Frontend
    location / {
        proxy_pass         http://frontend;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
    }
}
```

---

## 8. Jenkinsfile (CI/CD Pipeline)

```groovy
pipeline {
    agent any

    environment {
        COMPOSE_PROJECT_NAME = 'mirissa-guest-bookings'
        DOCKER_COMPOSE_FILE  = 'docker-compose.yml'
    }

    stages {
        // ── Stage 1: Checkout ──
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        // ── Stage 2: Install & Lint ──
        stage('Install Dependencies') {
            parallel {
                stage('Backend') {
                    steps {
                        dir('backend') {
                            sh 'npm ci'
                            sh 'npm run lint || true'
                        }
                    }
                }
                stage('Frontend') {
                    steps {
                        dir('frontend') {
                            sh 'npm ci'
                            sh 'npm run lint || true'
                        }
                    }
                }
            }
        }

        // ── Stage 3: Test ──
        stage('Test') {
            parallel {
                stage('Backend Tests') {
                    steps {
                        dir('backend') {
                            sh 'npm test'
                        }
                    }
                }
                stage('Frontend Tests') {
                    steps {
                        dir('frontend') {
                            sh 'npm test -- --watchAll=false || true'
                        }
                    }
                }
            }
        }

        // ── Stage 4: Docker Build ──
        stage('Docker Build') {
            steps {
                sh "docker compose -f ${DOCKER_COMPOSE_FILE} build --no-cache"
            }
        }

        // ── Stage 5: Deploy Locally ──
        stage('Deploy') {
            steps {
                sh "docker compose -f ${DOCKER_COMPOSE_FILE} down --remove-orphans"
                sh "docker compose -f ${DOCKER_COMPOSE_FILE} up -d"
            }
        }

        // ── Stage 6: Health Check ──
        stage('Health Check') {
            steps {
                script {
                    sleep(time: 15, unit: 'SECONDS')
                    sh 'curl -f http://localhost/api/health || exit 1'
                }
            }
        }
    }

    post {
        failure {
            sh "docker compose -f ${DOCKER_COMPOSE_FILE} logs --tail=50"
        }
        always {
            cleanWs(notFailBuild: true)
        }
    }
}
```

---

## 9. Step-by-Step Local Setup Instructions

### Prerequisites
| Tool | Version | Purpose |
|------|---------|---------|
| Docker Desktop | ≥ 24.x | Containerization |
| Docker Compose | ≥ 2.20 | Multi-container orchestration |
| Node.js | 20 LTS | Local development |
| Git | ≥ 2.x | Version control |
| Jenkins | ≥ 2.4x (optional) | CI/CD automation |

### Quick Start (without Jenkins)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/MirissaGuestBookings.git
cd MirissaGuestBookings

# 2. Create environment file
cp .env.example .env
# Edit .env with your values (DB password, JWT secret, etc.)

# 3. Build and start all containers
docker compose up -d --build

# 4. Verify everything is running
docker compose ps
curl http://localhost/api/health

# 5. Access the application
#    Frontend:  http://localhost
#    API:       http://localhost/api
```

### Jenkins Setup (for CI/CD)

```bash
# 1. Install Jenkins (Docker method)
docker run -d --name jenkins \
  -p 8080:8080 -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  -v /var/run/docker.sock:/var/run/docker.sock \
  jenkins/jenkins:lts

# 2. Get initial admin password
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword

# 3. Open http://localhost:8080, complete setup
# 4. Install plugins: Docker, Docker Pipeline, NodeJS
# 5. Create Pipeline job → point to your repo's Jenkinsfile
# 6. Run the pipeline
```

### Development Mode (hot-reload)

```bash
# Terminal 1 — Start DB only
docker compose up db -d

# Terminal 2 — Backend
cd backend
cp .env.example .env   # Set DATABASE_URL to localhost:5432
npm install
npm run dev

# Terminal 3 — Frontend
cd frontend
npm install
npm run dev
```

---

## 10. Suggestions for Production Hardening

| Area | Recommendation |
|------|----------------|
| **HTTPS / TLS** | Add Let's Encrypt with certbot sidecar or self-signed certs for local HTTPS |
| **Rate Limiting** | Add `express-rate-limit` middleware (e.g., 100 req/15min per IP) |
| **Input Validation** | Use `joi` or `zod` for request schema validation on every endpoint |
| **Logging** | Structured JSON logging via `winston` + log rotation |
| **Backups** | Scheduled `pg_dump` via cron (daily) to a mounted backup volume |
| **Monitoring** | Add Prometheus + Grafana stack for container and app metrics |
| **Image Optimization** | Resize/compress uploads with `sharp` before storing |
| **Email Notifications** | Integrate Nodemailer for booking confirmations (local SMTP relay) |
| **Environment Secrets** | Use Docker secrets instead of plain `.env` in production |
| **Security Headers** | Add `helmet` middleware for secure HTTP headers |
| **CORS Policy** | Restrict origins to your domain only |
| **DB Migrations** | Use Sequelize CLI migrations instead of raw `init.sql` |
| **Session Management** | Add refresh token rotation for JWT auth |
| **Error Handling** | Global error handler with sanitized user-facing messages |

---

## Open Questions

> [!IMPORTANT]
> **Stack confirmation:** This plan uses **React (Vite) + Node.js (Express) + PostgreSQL**. Should I proceed with this stack, or do you prefer Next.js / Spring Boot?

> [!IMPORTANT]
> **Single vs. multi guest house:** Should the system support only ONE guest house (simpler) or multiple guest houses? The current schema supports multiple.

> [!NOTE]
> **Payment integration:** The current plan does NOT include payment processing. Bookings are inquiry-based (pending → confirmed by admin). Would you like to add a payment gateway later?

---

## Proposed Changes

### Backend (`backend/`)
- [NEW] `package.json` — Express, Sequelize, JWT, Multer dependencies
- [NEW] `src/app.js` — Express server entry point
- [NEW] `src/config/database.js` — Sequelize + PostgreSQL connection
- [NEW] `src/models/` — User, GuestHouse, Room, RoomImage, Booking models
- [NEW] `src/routes/` — Auth, GuestHouse, Room, Booking route files
- [NEW] `src/controllers/` — Business logic for each entity
- [NEW] `src/middleware/auth.js` — JWT verification middleware
- [NEW] `src/middleware/upload.js` — Multer image upload config
- [NEW] `src/middleware/errorHandler.js` — Global error handler
- [NEW] `src/seeds/seed.js` — Sample data seeder
- [NEW] `Dockerfile` — Multi-stage Node.js image
- [NEW] `.env.example` — Environment variable template

---

### Frontend (`frontend/`)
- [NEW] `package.json` — React, Vite, Axios, React Router dependencies
- [NEW] `src/App.jsx` — Main app with routing
- [NEW] `src/pages/` — Home, Rooms, RoomDetail, Booking, Login, AdminDashboard
- [NEW] `src/components/` — Navbar, RoomCard, BookingForm, Calendar, etc.
- [NEW] `src/services/api.js` — Axios instance with interceptors
- [NEW] `src/context/AuthContext.jsx` — JWT auth state management
- [NEW] `Dockerfile` — Multi-stage build + serve
- [NEW] `vite.config.js` — Dev proxy to backend

---

### Infrastructure
- [NEW] `nginx/default.conf` — Reverse proxy configuration
- [NEW] `db/init.sql` — Database schema initialization
- [NEW] `docker-compose.yml` — Full stack orchestration
- [NEW] `Jenkinsfile` — CI/CD pipeline definition
- [NEW] `.env.example` — Root-level environment template
- [NEW] `.gitignore` — Standard ignores
- [NEW] `README.md` — Project documentation

---

## Verification Plan

### Automated Tests
- `npm test` in backend — Unit tests for auth, booking logic, availability checks
- `npm test` in frontend — Component rendering tests
- `docker compose up -d && curl http://localhost/api/health` — Integration smoke test

### Manual Verification
- Browse `http://localhost` — verify frontend loads
- Register user → Login → Make a booking → Verify in admin panel
- Upload room image → Verify served via `/uploads/`
- Run full Jenkins pipeline → Verify all stages pass
