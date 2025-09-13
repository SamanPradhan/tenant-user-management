const express = require('express');
const router = express.Router();

const { registerTenant, getTenant, updateTenant } = require('../controllers/tenantController');
const authenticate = require('../middleware/auth');
const { authorize, ensureTenantIsolation } = require('../middleware/authorize');
const { validateTenantRegistration, validateTenantUpdate, validateTenantParam } = require('../middleware/validation');


router.post('/register', validateTenantRegistration, registerTenant);

module.exports = router; 