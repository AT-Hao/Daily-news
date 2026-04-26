const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  avatar: {
    type: String,
    default: null
  },
  preferences: {
    categories: [{
      type: String,
      enum: ['business', 'daily-news', 'entertainment', 'general', 'health', 'science', 'sports', 'technology']
    }],
    keywords: [String],
    language: {
      type: String,
      default: 'zh'
    },
    country: {
      type: String,
      default: 'cn'
    }
  },
  emailSettings: {
    smtpHost: String,
    smtpPort: Number,
    smtpUser: String,
    smtpPass: String,
    fromEmail: String,
    fromName: String,
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  scheduleSettings: {
    enabled: {
      type: Boolean,
      default: false
    },
    hour: {
      type: Number,
      default: 8,
      min: 0,
      max: 23
    },
    minute: {
      type: Number,
      default: 0,
      min: 0,
      max: 59
    },
    timezone: {
      type: String,
      default: 'Asia/Shanghai'
    }
  },
  pushEmails: [{
    email: {
      type: String,
      required: true
    },
    name: {
      type: String,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastSentAt: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// 密码加密中间件
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// 比较密码方法
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// 转换为JSON时移除密码
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model('User', userSchema);