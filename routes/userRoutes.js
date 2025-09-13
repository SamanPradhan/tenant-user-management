const express = require('express');
const router = express.Router();

const { 
  registerUser, 
} = require('../controllers/userController');

const authenticate = require('../middleware/auth');
const { authorize, ensureTenantIsolation } = require('../middleware/authorize');
const { 
  validateUserRegistration, 
} = require('../middleware/validation');

/**
 * @route   POST /api/tenant/:tenantId/user
 * @desc    Register a new user for a tenant
 * @access  Private (Admin only)
 */
router.post('/:tenantId/user',
  validateUserRegistration,
  authenticate,
  authorize('create', 'tenant'),
  ensureTenantIsolation,
  registerUser
);



module.exports = router; 