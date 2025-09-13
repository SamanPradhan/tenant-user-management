const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    enum: ['Admin', 'Manager', 'Viewer']
  },
  permissions: [{
    type: String,
    enum: ['create', 'read', 'update', 'delete']
  }],
  description: {
    type: String,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Index
roleSchema.index({ name: 1 });

module.exports = mongoose.model('Role', roleSchema); 