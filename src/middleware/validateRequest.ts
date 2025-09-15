import { Request, Response, NextFunction } from 'express';

// Interface for the identify request
interface IdentifyRequest {
  email?: string | null;
  phoneNumber?: string | null;
}

/**
 * Middleware to validate the identify request
 */
export const validateIdentifyRequest = (req: Request, res: Response, next: NextFunction) => {
  const { email, phoneNumber } = req.body as IdentifyRequest;
  
  // Check if at least one of email or phoneNumber is provided
  if (email === undefined && phoneNumber === undefined) {
    return res.status(400).json({
      error: 'At least one of email or phoneNumber must be provided'
    });
  }
  
  // Validate email format if provided
  if (email !== null && email !== undefined && email !== '') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: 'Invalid email format'
      });
    }
  }
  
  // Validate phoneNumber format if provided
  if (phoneNumber !== null && phoneNumber !== undefined && phoneNumber !== '') {
    // Allow any non-empty string for phone number to be more flexible
    // This is a simplified validation for the test task
    if (typeof phoneNumber !== 'string' && typeof phoneNumber !== 'number') {
      return res.status(400).json({
        error: 'Phone number must be a string or number'
      });
    }
  }
  
  // If validation passes, continue to the next middleware/controller
  next();
};
