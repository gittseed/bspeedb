import { Request, Response } from 'express';
import { identifyService } from '../services/identifyService';

// Define request body interface
interface IdentifyRequest {
  email?: string | null;
  phoneNumber?: string | null;
}

// Define response interface
interface IdentifyResponse {
  contact: {
    primaryContactId: number;
    emails: string[];
    phoneNumbers: string[];
    secondaryContactIds: number[];
  };
}

// Controller for the identify endpoint
const identifyController = {
  identify: async (req: Request, res: Response) => {
    try {
      const { email, phoneNumber } = req.body as IdentifyRequest;
      
      // Validate request
      if (email === undefined && phoneNumber === undefined) {
        return res.status(400).json({
          error: 'At least one of email or phoneNumber must be provided'
        });
      }
      
      // Process the identification request
      const result = await identifyService.identifyContact(email, phoneNumber);
      
      // Return the consolidated contact information
      return res.status(200).json({
        contact: result
      });
    } catch (error) {
      console.error('Error in identify controller:', error);
      return res.status(500).json({
        error: 'Internal server error'
      });
    }
  }
};

export default identifyController;
