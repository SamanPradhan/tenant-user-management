const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const Tenant = require('../models/Tenant');
const User = require('../models/User');

/**
 * Generate JWT token
 */
const generateToken = (userId, tenantId, role) => {
  return jwt.sign(
    { userId, tenantId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

/**
 * Register a new tenant with admin user
 * POST /api/tenant/register
 */
const registerTenant = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { tenantName, adminEmail, password } = req.body;

    // Check if tenant name already exists
    const existingTenant = await Tenant.findOne({ 
      name: { $regex: new RegExp(`^${tenantName}$`, 'i') } 
    });
    
    if (existingTenant) {
      return res.status(409).json({
        success: false,
        message: 'Tenant name already exists'
      });
    }

    // Check if admin email exists in any tenant
    const existingUser = await User.findOne({ email: adminEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Create tenant first (without adminUserId)
    const tenant = new Tenant({
      name: tenantName
      // adminUserId will be set after user creation
    });

    const savedTenant = await tenant.save();

    try {
      // Create admin user
      const adminUser = new User({
        tenantId: savedTenant._id,
        name: adminEmail.split('@')[0], // Use email prefix as default name
        email: adminEmail,
        password: password,
        role: 'Admin'
      });

      const savedUser = await adminUser.save();

      // Update tenant with admin user ID
      savedTenant.adminUserId = savedUser._id;
      await savedTenant.save();

      // Generate token
      const token = generateToken(savedUser._id, savedTenant._id, savedUser.role);

      res.status(201).json({
        success: true,
        message: 'Tenant and admin user created successfully',
        data: {
          tenant: {
            id: savedTenant._id,
            name: savedTenant.name,
            createdAt: savedTenant.createdAt
          },
          user: {
            id: savedUser._id,
            name: savedUser.name,
            email: savedUser.email,
            role: savedUser.role
          },
          token
        }
      });

    } catch (userError) {
      // If user creation failed, clean up the tenant
      await Tenant.findByIdAndDelete(savedTenant._id);
      throw userError;
    }

  } catch (error) {
    console.error('Tenant registration error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error during tenant registration'
    });
  }
};

/**
 * Get tenant information
 * GET /api/tenant/:tenantId
 */
const getTenant = async (req, res) => {
  try {
    const { tenantId } = req.params;

    const tenant = await Tenant.findById(tenantId)
      .populate('adminUserId', 'name email')
      .select('-__v');

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found'
      });
    }

    res.json({
      success: true,
      data: tenant
    });

  } catch (error) {
    console.error('Get tenant error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Update tenant information (Admin only)
 * PUT /api/tenant/:tenantId
 */
const updateTenant = async (req, res) => {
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
    const { name } = req.body;

    // Check if new name conflicts with existing tenant
    if (name) {
      const existingTenant = await Tenant.findOne({ 
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        _id: { $ne: tenantId }
      });
      
      if (existingTenant) {
        return res.status(409).json({
          success: false,
          message: 'Tenant name already exists'
        });
      }
    }

    const updatedTenant = await Tenant.findByIdAndUpdate(
      tenantId,
      { name },
      { new: true, runValidators: true }
    ).populate('adminUserId', 'name email');

    if (!updatedTenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found'
      });
    }

    res.json({
      success: true,
      message: 'Tenant updated successfully',
      data: updatedTenant
    });

  } catch (error) {
    console.error('Update tenant error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  registerTenant,
  getTenant,
  updateTenant
}; 