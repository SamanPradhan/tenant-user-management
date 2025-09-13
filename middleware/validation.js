const { body, param, query } = require('express-validator');

// Tenant validations
const validateTenantRegistration = [
  body('tenantName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Tenant name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z0-9\s\-_]+$/)
    .withMessage('Tenant name can only contain letters, numbers, spaces, hyphens, and underscores'),
  
  body('adminEmail')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number')
];

const validateTenantUpdate = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Tenant name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z0-9\s\-_]+$/)
    .withMessage('Tenant name can only contain letters, numbers, spaces, hyphens, and underscores')
];

// User validations
const validateUserRegistration = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  
  body('role')
    .optional()
    .isIn(['Admin', 'Manager', 'Viewer'])
    .withMessage('Role must be Admin, Manager, or Viewer')
];

// Auth validations
const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

const validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address')
];

const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number')
];

// Project validations
const validateProjectCreation = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  
  body('name')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Project name must be between 2 and 200 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('managerId')
    .optional()
    .isMongoId()
    .withMessage('Invalid manager ID'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'completed', 'on-hold'])
    .withMessage('Status must be active, inactive, completed, or on-hold'),
  
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (value && req.body.startDate && new Date(value) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    })
];

const validateProjectUpdate = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  param('projectId').isMongoId().withMessage('Invalid project ID'),
  
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Project name must be between 2 and 200 characters'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('managerId')
    .optional()
    .isMongoId()
    .withMessage('Invalid manager ID'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'completed', 'on-hold'])
    .withMessage('Status must be active, inactive, completed, or on-hold'),
  
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date')
];

// Parameter validations
const validateTenantParam = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID')
];

const validateUserParam = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  param('userId').isMongoId().withMessage('Invalid user ID')
];

const validateProjectParam = [
  param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
  param('projectId').isMongoId().withMessage('Invalid project ID')
];

// Query validations
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const validateUserQuery = [
  ...validatePagination,
  query('role')
    .optional()
    .isIn(['Admin', 'Manager', 'Viewer'])
    .withMessage('Role must be Admin, Manager, or Viewer'),
  
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search term must be between 1 and 100 characters')
];

const validateProjectQuery = [
  ...validatePagination,
  query('status')
    .optional()
    .isIn(['active', 'inactive', 'completed', 'on-hold'])
    .withMessage('Status must be active, inactive, completed, or on-hold'),
  
  query('managerId')
    .optional()
    .isMongoId()
    .withMessage('Invalid manager ID'),
  
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search term must be between 1 and 100 characters')
];

module.exports = {
  // Tenant validations
  validateTenantRegistration,
  validateTenantUpdate,
  
  // User validations
  validateUserRegistration,
  
  // Auth validations
  validateLogin,
  validateProfileUpdate,
  validatePasswordChange,
  
  // Project validations
  validateProjectCreation,
  validateProjectUpdate,
  
  // Parameter validations
  validateTenantParam,
  validateUserParam,
  validateProjectParam,
  
  // Query validations
  validateUserQuery,
  validateProjectQuery
}; 