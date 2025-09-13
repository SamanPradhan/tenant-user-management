const Role = require('../models/Role');

// Role permissions mapping
const ROLE_PERMISSIONS = {
  'Admin': ['create', 'read', 'update', 'delete'],
  'Manager': ['create', 'read', 'update'],
  'Viewer': ['read']
};

/**
 * Authorization middleware factory
 * @param {string|Array<string>} requiredPermissions - Required permission(s)
 * @param {string} resourceType - Type of resource being accessed (optional)
 * @returns {Function} Middleware function
 */
const authorize = (requiredPermissions, resourceType = null) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required.'
        });
      }

      const userRole = req.user.role;
      const userPermissions = ROLE_PERMISSIONS[userRole] || [];

      // Convert single permission to array
      const permissions = Array.isArray(requiredPermissions) 
        ? requiredPermissions 
        : [requiredPermissions];

      // Check if user has all required permissions
      const hasPermission = permissions.every(permission => 
        userPermissions.includes(permission)
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required permissions: ${permissions.join(', ')}. Your role: ${userRole}`
        });
      }

      // Additional checks for specific resource types
      if (resourceType === 'tenant' && req.params.tenantId) {
        // Ensure user can only access their own tenant's resources
        if (req.user.tenantId._id.toString() !== req.params.tenantId) {
          return res.status(403).json({
            success: false,
            message: 'Access denied. Cannot access resources from different tenant.'
          });
        }
      }

      // For Manager role with project resources, add additional check
      if (userRole === 'Manager' && resourceType === 'project' && 
          (requiredPermissions.includes('update') || requiredPermissions.includes('delete'))) {
        // Store this for later use in route handlers to check if manager owns the project
        req.requireOwnership = true;
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during authorization.'
      });
    }
  };
};

/**
 * Tenant isolation middleware - ensures users can only access their tenant's data
 */
const ensureTenantIsolation = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    // Add tenant filter to query/body if not present
    if (req.params.tenantId) {
      // Verify tenant ID matches user's tenant
      if (req.user.tenantId._id.toString() !== req.params.tenantId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Cannot access different tenant data.'
        });
      }
    }

    // Automatically add tenant filter for database queries
    req.tenantFilter = { tenantId: req.user.tenantId._id };
    
    next();
  } catch (error) {
    console.error('Tenant isolation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during tenant validation.'
    });
  }
};

module.exports = {
  authorize,
  ensureTenantIsolation,
  ROLE_PERMISSIONS
}; 