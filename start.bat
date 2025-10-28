@echo off
echo 🚀 Starting Mini Shop Services...

echo 📦 Building Docker images...
docker-compose build

echo 🏃 Starting services...
docker-compose up -d

timeout /t 5

echo 🏥 Checking services health...
docker-compose ps

echo.
echo ✅ All services are running!
echo.
echo 📍 Access points:
echo   - API Gateway: http://localhost:3000
echo   - Auth Service: http://localhost:3001
echo   - Product Service: http://localhost:3002
echo   - Cart Service: http://localhost:3003
echo   - Mongo Express: http://localhost:8081 (admin/admin123)
echo   - Redis Commander: http://localhost:8082
echo.
pause