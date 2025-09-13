const express = require('express');
const router = express.Router();

const { 
  createProject, 
  getProjects, 
  getProject, 
  updateProject, 
  deleteProject, 
  getProjectStats 
} = require('../controllers/projectController');

const authenticate = require('../middleware/auth');
const { authorize, ensureTenantIsolation } = require('../middleware/authorize');
const { 
  validateProjectCreation, 
  validateProjectUpdate, 
  validateTenantParam,
  validateProjectParam,
  validateProjectQuery
} = require('../middleware/validation');

/**
 * @route   POST /api/tenant/:tenantId/projects
 * @desc    Create a new project
 * @access  Private (Admin, Manager)
 */
router.post('/:tenantId/projects',
  validateProjectCreation,
  authenticate,
  authorize('create', 'project'),
  ensureTenantIsolation,
  createProject
);

/**
 * @route   GET /api/tenant/:tenantId/projects
 * @desc    Get all projects for a tenant
 * @access  Private (Admin - all, Manager - own, Viewer - read only)
 */
router.get('/:tenantId/projects',
  validateTenantParam,
  validateProjectQuery,
  authenticate,
  authorize('read', 'project'),
  ensureTenantIsolation,
  getProjects
);

/**
 * @route   GET /api/tenant/:tenantId/projects/stats
 * @desc    Get project statistics for a tenant
 * @access  Private (Admin - all, Manager - own, Viewer - read only)
 */
router.get('/:tenantId/projects/stats',
  validateTenantParam,
  authenticate,
  authorize('read', 'project'),
  ensureTenantIsolation,
  getProjectStats
);

/**
 * @route   GET /api/tenant/:tenantId/projects/:projectId
 * @desc    Get a specific project
 * @access  Private (Admin - all, Manager - own, Viewer - read only)
 */
router.get('/:tenantId/projects/:projectId',
  validateProjectParam,
  authenticate,
  authorize('read', 'project'),
  ensureTenantIsolation,
  getProject
);

/**
 * @route   PUT /api/tenant/:tenantId/projects/:projectId
 * @desc    Update a project
 * @access  Private (Admin - all, Manager - own only)
 */
router.put('/:tenantId/projects/:projectId',
  validateProjectUpdate,
  authenticate,
  authorize('update', 'project'),
  ensureTenantIsolation,
  updateProject
);

/**
 * @route   DELETE /api/tenant/:tenantId/projects/:projectId
 * @desc    Delete a project
 * @access  Private (Admin - all, Manager - own only)
 */
router.delete('/:tenantId/projects/:projectId',
  validateProjectParam,
  authenticate,
  authorize('delete', 'project'),
  ensureTenantIsolation,
  deleteProject
);

module.exports = router; 