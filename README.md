# 🌴 MirissaGuestBookings

A production-ready Guest House Booking Engine for a small tourism business in Mirissa, Sri Lanka. Fully containerized with Docker, orchestrated via Docker Compose, fronted by NGINX, and automated with Jenkins CI/CD.

---

## 🏗️ Architecture

```
Browser → NGINX (:80) → /api/*    → Backend (Express :5000) → PostgreSQL (:5432)
                       → /uploads → Static files (Docker volume)
                       → /*       → Frontend (React :3000)

Jenkins (:8080) → Docker Socket → Builds & deploys sibling containers
```

## 🚀 Quick Start

### Prerequisites
- Docker Desktop ≥ 24.x
- Docker Compose ≥ 2.20

### Start Everything

```bash
# 1. Clone & enter project
cd MirissaGuestBookings

# 2. Create .env from template
cp .env.example .env

# 3. Build and start all services
docker compose up -d --build

# 4. Verify
docker compose ps
curl http://localhost/api/health
```

### Access
| Service   | URL                       |
|-----------|---------------------------|
| Frontend  | http://localhost           |
| API       | http://localhost/api       |
| Health    | http://localhost/api/health|
| Jenkins   | http://localhost:8080      |
| PostgreSQL| localhost:5432             |

### Default Accounts
| Role  | Email              | Password  |
|-------|--------------------|-----------|
| Admin | admin@mirissa.lk   | admin123  |
| Guest | guest@test.com     | guest123  |

> ⚠️ Run the seed script to create proper bcrypt hashes:
> ```bash
> docker compose exec backend node src/seeds/seed.js
> ```

---

## 🛠️ Development Mode

```bash
# Start only DB
docker compose up db -d

# Backend (Terminal 1)
cd backend && npm install && npm run dev

# Frontend (Terminal 2)
cd frontend && npm install && npm run dev
```

---

## 📂 Project Structure

```
├── backend/          # Express API
├── frontend/         # React (Vite) app
├── nginx/            # Reverse proxy config
├── db/               # SQL schema & seeds
├── docker-compose.yml
├── Jenkinsfile       # CI/CD pipeline
└── .env.example
```

---

## 🔐 Jenkins CI/CD

Jenkins is included in docker-compose with the host Docker socket mounted, enabling it to build and deploy containers.

**Pipeline stages:** Checkout → Lint → Test → Docker Build → Deploy → Health Check

---

## 📝 License

MIT — Built for Mirissa, Sri Lanka 🇱🇰
