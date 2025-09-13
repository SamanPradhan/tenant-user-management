const express = require('express');
const router = express.Router();

const { 
  login, 
  changePassword, 
} = require('../controllers/authController');

const authenticate = require('../middleware/auth');
const { 
  validateLogin, 
  validatePasswordChange 
} = require('../middleware/validation');

router.post('/login', validateLogin, login);

router.put('/change-password', validatePasswordChange, authenticate, changePassword);


module.exports = router; 