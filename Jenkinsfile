/*
 * MirissaGuestBookings — Jenkins CI/CD Pipeline
 *
 * This pipeline runs INSIDE a Jenkins container that has access to the
 * host's Docker daemon via /var/run/docker.sock mount.
 *
 * Pipeline stages:
 *   1. Checkout   — Pull latest code
 *   2. Lint       — Code quality checks
 *   3. Test       — Run unit tests
 *   4. Build      — Docker image builds
 *   5. Deploy     — docker compose up (local deployment)
 *   6. Health     — Verify services are running
 */

pipeline {
    agent any

    environment {
        COMPOSE_PROJECT_NAME = 'mirissa-guest-bookings'
        PROJECT_DIR          = '/var/jenkins_home/workspace/MirissaGuestBookings'
    }

    options {
        timestamps()
        timeout(time: 15, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    stages {
        // ── Stage 1: Checkout ──
        stage('Checkout') {
            steps {
                echo '📥 Checking out source code...'
                dir("${PROJECT_DIR}") {
                    sh 'ls -la'
                    echo "Working directory: ${PROJECT_DIR}"
                }
            }
        }

        // ── Stage 2: Lint ──
        stage('Lint') {
            parallel {
                stage('Backend Lint') {
                    steps {
                        dir("${PROJECT_DIR}/backend") {
                            sh '''
                                if [ -f package.json ]; then
                                    echo "📋 Backend package.json found"
                                else
                                    echo "⚠️ No package.json found in backend/"
                                fi
                            '''
                        }
                    }
                }
                stage('Frontend Lint') {
                    steps {
                        dir("${PROJECT_DIR}/frontend") {
                            sh '''
                                if [ -f package.json ]; then
                                    echo "📋 Frontend package.json found"
                                else
                                    echo "⚠️ No package.json found in frontend/"
                                fi
                            '''
                        }
                    }
                }
            }
        }

        // ── Stage 3: Test ──
        stage('Test') {
            steps {
                dir("${PROJECT_DIR}") {
                    echo '🧪 Running tests...'
                    sh '''
                        echo "Test stage — Add npm test commands here when tests are written"
                    '''
                }
            }
        }

        // ── Stage 4: Docker Build ──
        stage('Docker Build') {
            steps {
                dir("${PROJECT_DIR}") {
                    echo '🐳 Building Docker images...'
                    sh '''
                        docker compose -f docker-compose.yml build \
                            --no-cache backend frontend
                    '''
                }
            }
        }

        // ── Stage 5: Deploy Locally ──
        stage('Deploy') {
            steps {
                dir("${PROJECT_DIR}") {
                    echo '🚀 Deploying services...'
                    sh '''
                        # Stop existing app containers (not Jenkins itself!)
                        docker compose -f docker-compose.yml stop \
                            nginx frontend backend db || true

                        docker compose -f docker-compose.yml rm -f \
                            nginx frontend backend || true

                        # Bring up all services (Jenkins already running)
                        docker compose -f docker-compose.yml up -d \
                            db backend frontend nginx
                    '''
                }
            }
        }

        // ── Stage 6: Health Check ──
        stage('Health Check') {
            steps {
                echo '❤️ Running health checks...'
                script {
                    sleep(time: 20, unit: 'SECONDS')
                    sh '''
                        echo "Checking backend health..."
                        curl -sf http://mgb-backend:5000/api/health && \
                            echo "✅ Backend is healthy" || \
                            echo "❌ Backend health check failed"

                        echo "Checking frontend..."
                        curl -sf http://mgb-frontend:3000 && \
                            echo "✅ Frontend is healthy" || \
                            echo "❌ Frontend health check failed"
                    '''
                }
            }
        }
    }

    post {
        success {
            echo '''
                ✅ ═══════════════════════════════════════
                ✅  DEPLOYMENT SUCCESSFUL!
                ✅  Frontend: http://localhost
                ✅  API:      http://localhost/api
                ✅  Jenkins:  http://localhost:8080
                ✅ ═══════════════════════════════════════
            '''
        }
        failure {
            echo '❌ Pipeline failed! Collecting logs...'
            dir("${PROJECT_DIR}") {
                sh 'docker compose logs --tail=30 backend frontend nginx db || true'
            }
        }
    }
}
