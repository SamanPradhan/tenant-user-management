const { validationResult } = require('express-validator');
const Project = require('../models/Project');
const User = require('../models/User');
const cacheManager = require('../utils/cache');

/**
 * Create a new project
 * POST /api/tenant/:tenantId/projects
 */
const createProject = async (req, res) => {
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
    const { name, description, managerId, status, startDate, endDate } = req.body;

    // Verify manager exists and belongs to the same tenant
    if (managerId) {
      const manager = await User.findOne({ 
        _id: managerId, 
        tenantId,
        role: { $in: ['Admin', 'Manager'] },
        isActive: true
      });

      if (!manager) {
        return res.status(400).json({
          success: false,
          message: 'Invalid manager ID or manager does not belong to this tenant'
        });
      }
    }

    // Create project
    const project = new Project({
      tenantId,
      name: name.trim(),
      description: description?.trim(),
      managerId: managerId || req.user._id, // Default to current user if not specified
      status: status || 'active',
      startDate: startDate || new Date(),
      endDate
    });

    const savedProject = await project.save();

    // Populate manager details
    await savedProject.populate('managerId', 'name email role');

    // Cache invalidation: Clear related caches when new project is created
    await invalidateProjectCaches(tenantId, req.user._id.toString(), req.user.role);

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: savedProject
    });

  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during project creation'
    });
  }
};

/**
 * Get all projects for a tenant
 * GET /api/tenant/:tenantId/projects
 * 
 * Caching Strategy: Multi-level cache with role-based keys
 * - Cache Duration: 5 minutes for frequent access
 * - Cache Invalidation: Write-through on project modifications
 * - Cache Keys: Include user role, filters, and pagination for granular caching
 */
const getProjects = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { page = 1, limit = 10, status, managerId, search } = req.query;
    const userId = req.user._id.toString();
    const userRole = req.user.role;

    // Generate cache key based on request parameters and user context
    // Algorithm: Hierarchical cache key with role-based segregation
    const cacheKeyComponents = [
      `projects`,
      `tenant:${tenantId}`,
      `user:${userId}`,
      `role:${userRole}`,
      `page:${page}`,
      `limit:${limit}`
    ];

    // Add optional filters to cache key for granular caching
    if (status) cacheKeyComponents.push(`status:${status}`);
    if (managerId) cacheKeyComponents.push(`manager:${managerId}`);
    if (search) cacheKeyComponents.push(`search:${search.toLowerCase()}`);

    const cacheKey = cacheKeyComponents.join(':');

    // Try to get from cache first (Cache-Aside Pattern)
    const cachedResult = await cacheManager.get(cacheKey);
    if (cachedResult) {
      console.log(`Cache HIT for projects: ${cacheKey}`);
      return res.json(cachedResult);
    }

    console.log(`Cache MISS for projects: ${cacheKey}`);

    // Build query filter
    const filter = { tenantId };

    // Role-based filtering
    if (userRole === 'Manager') {
      // Managers can only see their own projects
      filter.managerId = userId;
    } else if (managerId) {
      // Admin can filter by specific manager
      filter.managerId = managerId;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute database queries in parallel for better performance
    const [projects, total] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('managerId', 'name email role')
        .populate('tenantId', 'name')
        .lean(), // Use lean() for better performance as we're caching
      Project.countDocuments(filter)
    ]);

    const responseData = {
      success: true,
      data: {
        projects,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalProjects: total,
          hasNext: skip + projects.length < total,
          hasPrev: parseInt(page) > 1
        }
      }
    };

    // Cache the result with 5-minute TTL (300 seconds)
    // Shorter TTL for frequently changing data
    await cacheManager.set(cacheKey, responseData, 300);

    // Also cache a tenant-level summary for faster stats
    const tenantSummaryKey = `projects:summary:tenant:${tenantId}:role:${userRole}`;
    const summaryData = {
      totalProjects: total,
      lastUpdated: new Date().toISOString()
    };
    await cacheManager.set(tenantSummaryKey, summaryData, 600); // 10-minute TTL for summary

    res.json(responseData);

  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get a specific project
 * GET /api/tenant/:tenantId/projects/:projectId
 * 
 * Caching Strategy: Individual project cache with role-based access
 * - Cache Duration: 10 minutes for individual projects (less frequent changes)
 * - Cache Key: project:id:tenant:role for access control
 */
const getProject = async (req, res) => {
  try {
    const { tenantId, projectId } = req.params;
    const userId = req.user._id.toString();
    const userRole = req.user.role;

    // Generate cache key for individual project with role-based access
    const cacheKey = `project:${projectId}:tenant:${tenantId}:role:${userRole}:user:${userId}`;

    // Try cache first
    const cachedProject = await cacheManager.get(cacheKey);
    if (cachedProject) {
      console.log(`Cache HIT for project: ${cacheKey}`);
      return res.json(cachedProject);
    }

    console.log(`Cache MISS for project: ${cacheKey}`);

    const filter = { _id: projectId, tenantId };

    // Role-based filtering
    if (userRole === 'Manager') {
      filter.managerId = userId;
    }

    const project = await Project.findOne(filter)
      .populate('managerId', 'name email role')
      .populate('tenantId', 'name')
      .lean(); // Use lean() for better performance

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied'
      });
    }

    const responseData = {
      success: true,
      data: project
    };

    // Cache individual project for 10 minutes (600 seconds)
    // Longer TTL since individual projects change less frequently
    await cacheManager.set(cacheKey, responseData, 600);

    res.json(responseData);

  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Update a project
 * PUT /api/tenant/:tenantId/projects/:projectId
 */
const updateProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { tenantId, projectId } = req.params;
    const { name, description, managerId, status, startDate, endDate } = req.body;

    const filter = { _id: projectId, tenantId };

    // Role-based filtering
    if (req.user.role === 'Manager') {
      filter.managerId = req.user._id;
    }

    // Check if project exists and user has access
    const project = await Project.findOne(filter);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied'
      });
    }

    // Verify manager exists and belongs to the same tenant (if changing manager)
    if (managerId && managerId !== project.managerId.toString()) {
      const manager = await User.findOne({ 
        _id: managerId, 
        tenantId,
        role: { $in: ['Admin', 'Manager'] },
        isActive: true
      });

      if (!manager) {
        return res.status(400).json({
          success: false,
          message: 'Invalid manager ID or manager does not belong to this tenant'
        });
      }
    }

    // Prepare update data
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim();
    if (managerId) updateData.managerId = managerId;
    if (status) updateData.status = status;
    if (startDate) updateData.startDate = startDate;
    if (endDate !== undefined) updateData.endDate = endDate;

    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      updateData,
      { new: true, runValidators: true }
    ).populate('managerId', 'name email role').populate('tenantId', 'name');

    // Cache invalidation: Clear related caches when project is updated
    await invalidateProjectCaches(tenantId, req.user._id.toString(), req.user.role, projectId);

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: updatedProject
    });

  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Delete a project
 * DELETE /api/tenant/:tenantId/projects/:projectId
 */
const deleteProject = async (req, res) => {
  try {
    const { tenantId, projectId } = req.params;

    const filter = { _id: projectId, tenantId };

    // Role-based filtering
    if (req.user.role === 'Manager') {
      filter.managerId = req.user._id;
    }

    const project = await Project.findOne(filter);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied'
      });
    }

    await Project.findByIdAndDelete(projectId);

    // Cache invalidation: Clear related caches when project is deleted
    await invalidateProjectCaches(tenantId, req.user._id.toString(), req.user.role, projectId);

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get project statistics for a tenant
 * GET /api/tenant/:tenantId/projects/stats
 * 
 * Caching Strategy: Aggregated statistics with longer TTL
 * - Cache Duration: 15 minutes for stats (aggregated data changes less frequently)
 * - Cache Key: stats:tenant:role for role-based statistics
 * - Algorithm: Write-behind cache with periodic refresh
 */
const getProjectStats = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const userId = req.user._id.toString();
    const userRole = req.user.role;

    // Generate cache key for statistics
    const cacheKey = `stats:projects:tenant:${tenantId}:role:${userRole}:user:${userId}`;

    // Try cache first
    const cachedStats = await cacheManager.get(cacheKey);
    if (cachedStats) {
      console.log(`Cache HIT for project stats: ${cacheKey}`);
      return res.json(cachedStats);
    }

    console.log(`Cache MISS for project stats: ${cacheKey}`);

    const filter = { tenantId };

    // Role-based filtering
    if (userRole === 'Manager') {
      filter.managerId = userId;
    }

    // Execute aggregation and count in parallel for better performance
    const [stats, totalProjects] = await Promise.all([
      Project.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),
      Project.countDocuments(filter)
    ]);

    // Format statistics
    const formattedStats = {
      total: totalProjects,
      active: 0,
      inactive: 0,
      completed: 0,
      'on-hold': 0,
      lastUpdated: new Date().toISOString()
    };

    stats.forEach(stat => {
      formattedStats[stat._id] = stat.count;
    });

    const responseData = {
      success: true,
      data: formattedStats
    };

    // Cache statistics for 15 minutes (900 seconds)
    // Longer TTL for aggregated data as it changes less frequently
    await cacheManager.set(cacheKey, responseData, 900);

    res.json(responseData);

  } catch (error) {
    console.error('Get project stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Cache invalidation helper function
 * Implements Write-Through Cache Invalidation Strategy
 * 
 * Algorithm: Selective cache invalidation based on affected data patterns
 * - Invalidates tenant-wide project lists for all roles
 * - Invalidates specific project caches
 * - Invalidates statistics caches
 * - Uses pattern-based deletion for efficiency
 */
const invalidateProjectCaches = async (tenantId, userId, userRole, projectId = null) => {
  try {
    const invalidationPromises = [];

    // 1. Invalidate all project list caches for this tenant (all users, all filters)
    // Pattern: projects:tenant:${tenantId}:*
    invalidationPromises.push(
      cacheManager.delPattern(`projects:tenant:${tenantId}:*`)
    );

    // 2. Invalidate project statistics caches for this tenant
    // Pattern: stats:projects:tenant:${tenantId}:*
    invalidationPromises.push(
      cacheManager.delPattern(`stats:projects:tenant:${tenantId}:*`)
    );

    // 3. Invalidate tenant summary caches
    // Pattern: projects:summary:tenant:${tenantId}:*
    invalidationPromises.push(
      cacheManager.delPattern(`projects:summary:tenant:${tenantId}:*`)
    );

    // 4. If specific project ID provided, invalidate individual project caches
    if (projectId) {
      // Pattern: project:${projectId}:*
      invalidationPromises.push(
        cacheManager.delPattern(`project:${projectId}:*`)
      );
    }

    // 5. Execute all invalidations in parallel
    const results = await Promise.all(invalidationPromises);
    const totalInvalidated = results.reduce((sum, count) => sum + count, 0);
    
    console.log(`Cache invalidation completed: ${totalInvalidated} keys cleared for tenant ${tenantId}`);
    
    return totalInvalidated;
  } catch (error) {
    console.error('Cache invalidation error:', error);
    // Don't throw error - cache invalidation failure shouldn't break the API
    return 0;
  }
};

module.exports = {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  getProjectStats,
  invalidateProjectCaches
}; 