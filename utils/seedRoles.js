const Role = require('../models/Role');

const seedRoles = async () => {
  try {
    const roles = [
      {
        name: 'Admin',
        permissions: ['create', 'read', 'update', 'delete'],
        description: 'Full access to all resources within the tenant'
      },
      {
        name: 'Manager',
        permissions: ['create', 'read', 'update'],
        description: 'Can create, read, and update resources, but cannot delete'
      },
      {
        name: 'Viewer',
        permissions: ['read'],
        description: 'Read-only access to resources'
      }
    ];

    for (const roleData of roles) {
      const existingRole = await Role.findOne({ name: roleData.name });
      
      if (!existingRole) {
        const role = new Role(roleData);
        await role.save();
        console.log(`Created role: ${roleData.name}`);
      } else {
        // Update existing role permissions if they've changed
        const updated = await Role.findOneAndUpdate(
          { name: roleData.name },
          { permissions: roleData.permissions, description: roleData.description },
          { new: true }
        );
        console.log(`Updated role: ${roleData.name}`);
      }
    }

    console.log('Role seeding completed successfully');
  } catch (error) {
    console.error('Error seeding roles:', error.message);
    throw error;
  }
};

module.exports = seedRoles; 