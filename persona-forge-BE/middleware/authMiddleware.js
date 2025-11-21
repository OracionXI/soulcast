import { verifyToken } from '../utils/auth.js';

export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7); // Remove 'Bearer '
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = decoded; // Attach user info to request
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

export const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyToken(token);
      if (decoded) {
        req.user = decoded;
        console.log('✅ optionalAuth: User authenticated:', decoded.userId);
      } else {
        console.log('⚠️ optionalAuth: Invalid token');
      }
    } else {
      console.log('ℹ️ optionalAuth: No token provided');
    }
    next();
  } catch (error) {
    console.log('❌ optionalAuth error:', error);
    next();
  }
};