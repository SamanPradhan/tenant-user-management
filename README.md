# Tenant Management System

A comprehensive multi-tenant management system built with Express.js, MongoDB Atlas, and Redis, featuring role-based access control (RBAC) and complete tenant isolation.

## 🚀 Features

### Core Features
- **Multi-tenant Architecture**: Complete tenant isolation with secure data separation
- **Role-Based Access Control (RBAC)**: Admin, Manager, and Viewer roles with granular permissions
- **JWT Authentication**: Secure token-based authentication with automatic expiration
- **User Management**: Complete CRUD operations for users within tenants
- **Project Management**: Tenant-specific project management with role-based access
- **Data Validation**: Comprehensive input validation using express-validator
- **Rate Limiting**: API protection with configurable rate limits
- **Security**: Helmet.js for security headers, CORS configuration

### Bonus Features
- **Redis Caching**: Performance optimization with intelligent caching strategies
- **Docker Support**: Complete containerization with Docker and Docker Compose
- **API Documentation**: Built-in API documentation and health checks
- **Error Handling**: Comprehensive error handling with detailed logging
- **Database Indexing**: Optimized database performance with strategic indexes

## 📋 API Endpoints

### Tenant Management
- `POST /api/tenant/register` - Register new tenant with admin user

### Authentication
- `POST /api/auth/login` - User login
- `PUT /api/auth/change-password` - Change password

### User Management
- `POST /api/tenant/:tenantId/user` - Create new user
- `GET /api/tenant/:tenantId/users` - Get all users (with pagination)
- `GET /api/tenant/:tenantId/user/:userId` - Get specific user
- `PUT /api/tenant/:tenantId/user/:userId` - Update user
- `DELETE /api/tenant/:tenantId/user/:userId` - Delete user

### Project Management
- `POST /api/tenant/:tenantId/projects` - Create new project
- `GET /api/tenant/:tenantId/projects` - Get all projects (with pagination)
- `GET /api/tenant/:tenantId/projects/stats` - Get project statistics
- `GET /api/tenant/:tenantId/projects/:projectId` - Get specific project
- `PUT /api/tenant/:tenantId/projects/:projectId` - Update project
- `DELETE /api/tenant/:tenantId/projects/:projectId` - Delete project

## 🏗️ System Architecture

### Database Design

#### Tenants Collection
```javascript
{
  _id: ObjectId,
  name: String (unique),
  adminUserId: ObjectId (ref: User),
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

#### Users Collection
```javascript
{
  _id: ObjectId,
  tenantId: ObjectId (ref: Tenant),
  name: String,
  email: String (unique within tenant),
  password: String (hashed),
  role: String (Admin/Manager/Viewer),
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

#### Projects Collection
```javascript
{
  _id: ObjectId,
  tenantId: ObjectId (ref: Tenant),
  managerId: ObjectId (ref: User),
  name: String,
  description: String,
  status: String (active/inactive/completed/on-hold),
  startDate: Date,
  endDate: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### Roles Collection
```javascript
{
  _id: ObjectId,
  name: String (Admin/Manager/Viewer),
  permissions: [String] (create/read/update/delete),
  description: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Role Permissions
- **Admin**: `['create', 'read', 'update', 'delete']` - Full access to all resources
- **Manager**: `['create', 'read', 'update']` - Can manage projects assigned to them
- **Viewer**: `['read']` - Read-only access to resources

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ 
- MongoDB Atlas account (or local MongoDB)
- Redis (optional, for caching)
- Docker & Docker Compose (optional)

### Local Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tenant-project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Update `.env` with your configuration:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/tenant_management
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRES_IN=24h
   PORT=3000
   NODE_ENV=development
   REDIS_URL=redis://localhost:6379
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Access the application**
   - API: http://localhost:3000
   - API Documentation: http://localhost:3000/api
   - Health Check: http://localhost:3000/health

### Docker Setup

1. **Using Docker Compose (Recommended)**
   ```bash
   # Start all services (app, MongoDB, Redis)
   docker-compose up -d
   
   # Include MongoDB Express for database management
   docker-compose --profile dev up -d
   
   # View logs
   docker-compose logs -f app
   
   # Stop all services
   docker-compose down
   ```

2. **Services included:**
   - **App**: http://localhost:3000
   - **MongoDB**: localhost:27017
   - **Redis**: localhost:6379
   - **MongoDB Express**: http://localhost:8081 (dev profile only)

### Production Deployment

1. **Build Docker image**
   ```bash
   docker build -t tenant-management .
   ```

2. **Run with production environment**
   ```bash
   docker run -d \
     --name tenant-management \
     -p 3000:3000 \
     -e NODE_ENV=production \
     -e MONGODB_URI=your_mongodb_uri \
     -e JWT_SECRET=your_secret \
     tenant-management
   ```

## 🧪 Testing the API

### 1. Register a Tenant
```bash
curl -X POST http://localhost:3000/api/tenant/register \
  -H "Content-Type: application/json" \
  -d '{
    "tenantName": "Acme Corp",
    "adminEmail": "admin@acme.com",
    "password": "Admin123"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@acme.com",
    "password": "Admin123"
  }'
```

### 3. Create a User (use token from login)
```bash
curl -X POST http://localhost:3000/api/tenant/{tenantId}/user \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_jwt_token}" \
  -d '{
    "name": "John Doe",
    "email": "john@acme.com",
    "password": "User123",
    "role": "Manager"
  }'
```

### 4. Create a Project
```bash
curl -X POST http://localhost:3000/api/tenant/{tenantId}/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {your_jwt_token}" \
  -d '{
    "name": "Project Alpha",
    "description": "Our first project",
    "managerId": "{user_id}",
    "status": "active"
  }'
```

## 🔒 Security Features

### Authentication & Authorization
- JWT tokens with configurable expiration
- Password hashing using bcryptjs with salt rounds
- Role-based access control with middleware validation
- Tenant isolation ensuring no cross-tenant data access

### API Security
- Rate limiting with different limits for different endpoints
- Helmet.js for security headers
- CORS configuration for cross-origin requests
- Input validation and sanitization
- SQL injection prevention through Mongoose ODM

### Data Protection
- Password fields excluded from API responses
- Sensitive data encryption in transit (HTTPS recommended)
- Database indexes for performance and security
- Comprehensive error handling without data leakage

## 📊 Performance Features

### Caching Strategy
- Redis-based caching for frequently accessed data
- Tenant-specific cache keys for proper isolation
- Automatic cache invalidation on data updates
- Configurable TTL for different data types

### Database Optimization
- Strategic indexes on frequently queried fields
- Compound indexes for multi-field queries
- Aggregation pipelines for statistical data
- Connection pooling and optimization

## 🐳 Docker Configuration

### Development
```bash
# Run with development profile (includes MongoDB Express)
docker-compose --profile dev up
```

### Production
```bash
# Run production services only
docker-compose up -d
```

### Environment Variables in Docker
All environment variables can be configured in `docker-compose.yml` or passed during runtime.

## 📝 API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    // Validation errors array (if applicable)
  ]
}
```

### Pagination Response
```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 50,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

## 🚀 Development

### Project Structure
```
tenant-project/
├── config/           # Database and app configuration
├── controllers/      # Route controllers
├── middleware/       # Custom middleware
├── models/          # Mongoose models
├── routes/          # Express routes
├── utils/           # Utility functions
├── server.js        # Main application file
├── package.json     # Dependencies
├── Dockerfile       # Docker configuration
└── docker-compose.yml # Docker Compose setup
```

### Available Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests (to be implemented)

### Adding New Features
1. Create model in `models/` if needed
2. Add controller logic in `controllers/`
3. Create routes in `routes/`
4. Add validation in `middleware/validation.js`
5. Update authorization rules if needed

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Check MongoDB URI in environment variables
   - Ensure MongoDB Atlas IP whitelist includes your IP
   - Verify credentials and database name

2. **Redis Connection Error**
   - Verify Redis URL in environment variables
   - Check if Redis server is running
   - Application will work without Redis (caching disabled)

3. **JWT Token Issues**
   - Ensure JWT_SECRET is set in environment variables
   - Check token expiration time
   - Verify token format in Authorization header

4. **Docker Issues**
   - Check if ports 3000, 27017, 6379 are available
   - Verify Docker and Docker Compose installation
   - Check container logs: `docker-compose logs app`

### Performance Monitoring
- Monitor response times through health check endpoint
- Check Redis cache hit rates
- Monitor MongoDB slow queries
- Track API rate limit usage

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For support and questions:
- Check the API documentation at `/api` endpoint
- Review this README
- Check Docker logs for debugging
- Monitor application health at `/health` endpoint 