const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const User = require('../models/User');

// Google OAuth策略
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: '/api/auth/google/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try {
    // 查找或创建用户
    let user = await User.findOne({
      provider: 'google',
      providerId: profile.id
    });

    if (!user) {
      user = new User({
        email: profile.emails[0].value,
        name: profile.displayName,
        avatar: profile.photos[0]?.value,
        provider: 'google',
        providerId: profile.id,
        preferences: {
          categories: ['general', 'technology', 'business'],
          keywords: [],
          language: 'zh',
          country: 'cn'
        }
      });
      await user.save();
    }

    return done(null, user);
  } catch (error) {
    return done(error, null);
  }
}));

// GitHub OAuth策略
passport.use(new GitHubStrategy({
  clientID: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  callbackURL: '/api/auth/github/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try {
    // 查找或创建用户
    let user = await User.findOne({
      provider: 'github',
      providerId: profile.id
    });

    if (!user) {
      const email = profile.emails && profile.emails[0] 
        ? profile.emails[0].value 
        : `${profile.username}@github.com`;
      
      user = new User({
        email: email,
        name: profile.displayName || profile.username,
        avatar: profile.photos[0]?.value,
        provider: 'github',
        providerId: profile.id,
        preferences: {
          categories: ['general', 'technology', 'business'],
          keywords: [],
          language: 'zh',
          country: 'cn'
        }
      });
      await user.save();
    }

    return done(null, user);
  } catch (error) {
    return done(error, null);
  }
}));

// 序列化用户
passport.serializeUser((user, done) => {
  done(null, user._id);
});

// 反序列化用户
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;