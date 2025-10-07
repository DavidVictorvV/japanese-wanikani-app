const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add web-specific configuration
config.resolver.platforms = ['ios', 'android', 'web'];

// Improve source mapping for web
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware, metroServer) => {
    return (req, res, next) => {
      // Filter out problematic source map requests
      if (req.url && req.url.includes('<anonymous>')) {
        res.status(404).end();
        return;
      }
      return middleware(req, res, next);
    };
  },
};

// Improve transformer for web compatibility
config.transformer = {
  ...config.transformer,
  unstable_allowRequireContext: true,
};

module.exports = config;