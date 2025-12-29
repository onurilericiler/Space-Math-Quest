const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Add react-native-reanimated support
config.resolver.sourceExts.push('cjs');

// Disable unstable features that might be causing MIME type issues on web in Docker
config.resolver.unstable_enablePackageExports = false;

// Custom resolver to handle platform-specific issues and module resolution
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Force openai to use CommonJS build if needed
  if (moduleName === 'openai' || moduleName === 'openai/dist/index.cjs') {
    const filePath = path.resolve(__dirname, 'node_modules/openai/index.js');
    const fs = require('fs');
    if (fs.existsSync(filePath)) {
      return {
        filePath: filePath,
        type: 'sourceFile',
      };
    }
  }
  
  // CRITICAL: Force default transform profile for web.
  // The "hermes-stable" profile requested by the browser causes 500 errors in Docker.
  if (platform === 'web') {
    context.unstable_transformProfile = 'default';
  }

  // Otherwise use the default resolver
  if (typeof originalResolveRequest === 'function') {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

// CRITICAL FIX for Docker environment:
// Metro fails to serve the web bundle because it tries to use the 'hermes-stable' profile
// which is not supported or misconfigured in this environment, leading to a 500 error.
config.server = {
  ...config.server,
  rewriteRequestUrl: (url) => {
    // Metro/Expo in Docker has issues with the hermes-stable profile.
    // We intercept the request and strip the transformProfile entirely to force the default.
    // Use a simpler, more direct replacement that doesn't rely on complex regex first.
    let newUrl = url.split('unstable_transformProfile=hermes-stable').join('unstable_transformProfile=default');
    
    // Also handle other variations
    newUrl = newUrl.replace(/[?&]unstable_transformProfile=[^&]*/g, (match) => {
        return match.includes('default') ? match : match.charAt(0) + 'unstable_transformProfile=default';
    });
    
    return newUrl;
  },
};

// Force the transformer to use 'default' profile for web
config.transformer = {
  ...config.transformer,
  getTransformOptions: async (entryFile, options) => {
    // If we're on web, force the transform profile to default.
    const isWeb = options.platform === 'web' || (entryFile && entryFile.includes('platform=web'));
    if (isWeb) {
      options.unstable_transformProfile = 'default';
    }
    return {
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    };
  },
};

module.exports = withNativeWind(config, { input: "./global.css" });