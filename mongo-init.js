// MongoDB initialization script for Docker setup
// This script runs when the MongoDB container starts for the first time

// Switch to the tenant_management database
db = db.getSiblingDB('tenant_management');

// Create application user with read/write permissions
db.createUser({
  user: 'app_user',
  pwd: 'app_password_change_this',
  roles: [
    {
      role: 'readWrite',
      db: 'tenant_management'
    }
  ]
});

// Create indexes for better performance
print('Creating indexes...');

// Tenants collection indexes
db.tenants.createIndex({ "name": 1 }, { unique: true });
db.tenants.createIndex({ "createdAt": -1 });
db.tenants.createIndex({ "isActive": 1 });

// Users collection indexes
db.users.createIndex({ "tenantId": 1, "email": 1 }, { unique: true });
db.users.createIndex({ "tenantId": 1, "role": 1 });
db.users.createIndex({ "email": 1 });
db.users.createIndex({ "isActive": 1 });

// Projects collection indexes
db.projects.createIndex({ "tenantId": 1, "status": 1 });
db.projects.createIndex({ "tenantId": 1, "managerId": 1 });
db.projects.createIndex({ "tenantId": 1, "createdAt": -1 });
db.projects.createIndex({ "managerId": 1 });

// Roles collection indexes
db.roles.createIndex({ "name": 1 }, { unique: true });

print('MongoDB initialization completed successfully!');
print('Database: tenant_management');
print('Application user: app_user');
print('Indexes created for optimal performance');

// Insert initial roles data
print('Inserting initial roles...');

db.roles.insertMany([
  {
    name: 'Admin',
    permissions: ['create', 'read', 'update', 'delete'],
    description: 'Full access to all resources within the tenant',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'Manager',
    permissions: ['create', 'read', 'update'],
    description: 'Can create, read, and update resources, but cannot delete',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'Viewer',
    permissions: ['read'],
    description: 'Read-only access to resources',
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Initial roles inserted successfully!'); 