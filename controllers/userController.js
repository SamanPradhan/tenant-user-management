const { validationResult } = require('express-validator');
const User = require('../models/User');
const Tenant = require('../models/Tenant');


const registerUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { tenantId } = req.params;
    const { name, email, password, role = 'Viewer' } = req.body;

    // Verify tenant exists and is active
    const tenant = await Tenant.findById(tenantId);
    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found'
      });
    }

    if (!tenant.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Tenant is not active'
      });
    }

    // Check if email already exists within this tenant
    const existingUser = await User.findOne({ 
      tenantId, 
      email: email.toLowerCase() 
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists in this tenant'
      });
    }

    // Create new user
    const newUser = new User({
      tenantId,
      name: name.trim(),
      email: email.toLowerCase(),
      password,
      role
    });

    const savedUser = await newUser.save();

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        tenantId: savedUser.tenantId,
        createdAt: savedUser.createdAt
      }
    });

  } catch (error) {
    console.error('User registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during user registration'
    });
  }
};

module.exports = {
  registerUser
}; 