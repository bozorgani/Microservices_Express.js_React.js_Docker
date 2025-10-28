# Build all services
build:
	docker-compose build

# Start all services
up:
	docker-compose up -d

# Stop all services
down:
	docker-compose down

# View logs
logs:
	docker-compose logs -f

# Restart a service
restart:
	docker-compose restart $(service)

# Remove everything (careful!)
clean:
	docker-compose down -v --rmi all

# Show running containers
ps:
	docker-compose ps

# Enter a container
exec:
	docker-compose exec $(service) sh