#!/bin/bash

echo "🚀 Starting Mini Shop Services..."

# Build images
echo "📦 Building Docker images..."
docker-compose build

# Start services
echo "🏃 Starting services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 5

# Check health
echo "🏥 Checking services health..."
docker-compose ps

echo "✅ All services are running!"
echo ""
echo "📍 Access points:"
echo "  - API Gateway: http://localhost:3000"
echo "  - Auth Service: http://localhost:3001"
echo "  - Product Service: http://localhost:3002"
echo "  - Cart Service: http://localhost:3003"
echo "  - Mongo Express: http://localhost:8081 (admin/admin123)"
echo "  - Redis Commander: http://localhost:8082"
echo ""
echo "📋 Useful commands:"
echo "  - View logs: docker-compose logs -f"
echo "  - Stop all: docker-compose down"
echo "  - Restart service: docker-compose restart <service-name>"