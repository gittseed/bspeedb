import { Op } from 'sequelize';
import Contact from '../models/contact';
import { ContactInstance } from '../models/contact';

// Define response interface
interface IdentifyResult {
  primaryContactId: number;
  emails: string[];
  phoneNumbers: string[];
  secondaryContactIds: number[];
}

export const identifyService = {
  /**
   * Identify and consolidate contact information
   * @param email Email address
   * @param phoneNumber Phone number
   * @returns Consolidated contact information
   */
  identifyContact: async (email: string | null | undefined, phoneNumber: string | null | undefined): Promise<IdentifyResult> => {
    // Convert undefined to null for consistency
    email = email || null;
    phoneNumber = phoneNumber || null;

    // Find all contacts that match either email or phone number
    const relatedContacts = await Contact.findAll({
      where: {
        [Op.or]: [
          { email: { [Op.eq]: email } },
          { phoneNumber: { [Op.eq]: phoneNumber } }
        ]
      },
      order: [['createdAt', 'ASC']] // Order by creation date to find the oldest (primary) contact
    });

    // If no contacts found, create a new primary contact
    if (relatedContacts.length === 0) {
      const newContact = await Contact.create({
        email,
        phoneNumber,
        linkPrecedence: 'primary',
        linkedId: null
      });

      return {
        primaryContactId: newContact.id,
        emails: email ? [email] : [],
        phoneNumbers: phoneNumber ? [phoneNumber] : [],
        secondaryContactIds: []
      };
    }

    // Find all primary and secondary contacts in the network
    const contactNetwork = await identifyService.findContactNetwork(relatedContacts);
    
    // Find the primary contact
    const primaryContact = contactNetwork.find(contact => contact.linkPrecedence === 'primary');
    
    if (!primaryContact) {
      throw new Error('No primary contact found in the network');
    }

    // Check if we need to create a new secondary contact
    await identifyService.createSecondaryContactIfNeeded(primaryContact, email, phoneNumber, contactNetwork);

    // Refresh the contact network after potential changes
    const updatedNetwork = await identifyService.findContactNetwork([primaryContact]);

    // Consolidate contact information
    const emails = new Set<string>();
    const phoneNumbers = new Set<string>();
    const secondaryContactIds: number[] = [];

    // Add primary contact information first
    if (primaryContact.email) emails.add(primaryContact.email);
    if (primaryContact.phoneNumber) phoneNumbers.add(primaryContact.phoneNumber);

    // Add secondary contact information
    updatedNetwork.forEach(contact => {
      if (contact.id !== primaryContact.id) {
        secondaryContactIds.push(contact.id);
        if (contact.email) emails.add(contact.email);
        if (contact.phoneNumber) phoneNumbers.add(contact.phoneNumber);
      }
    });

    // Return the consolidated contact information
    return {
      primaryContactId: primaryContact.id,
      emails: Array.from(emails),
      phoneNumbers: Array.from(phoneNumbers),
      secondaryContactIds
    };
  },

  /**
   * Find all contacts in the network (primary and all linked secondary contacts)
   * @param contacts Initial contacts to start the search from
   * @returns All contacts in the network
   */
  findContactNetwork: async (contacts: ContactInstance[]): Promise<ContactInstance[]> => {
    if (contacts.length === 0) return [];

    // Find primary contacts
    const primaryContacts: ContactInstance[] = [];
    const secondaryContacts: ContactInstance[] = [];

    // Separate primary and secondary contacts
    contacts.forEach(contact => {
      if (contact.linkPrecedence === 'primary') {
        primaryContacts.push(contact);
      } else {
        secondaryContacts.push(contact);
      }
    });

    // If we have secondary contacts, find their primary contacts
    for (const secondary of secondaryContacts) {
      if (secondary.linkedId) {
        const primary = await Contact.findByPk(secondary.linkedId);
        if (primary && !primaryContacts.some(p => p.id === primary.id)) {
          primaryContacts.push(primary);
        }
      }
    }

    // If we have multiple primary contacts, find the oldest one
    let oldestPrimary: ContactInstance | null = null;
    if (primaryContacts.length > 1) {
      oldestPrimary = primaryContacts.reduce((oldest, current) => 
        oldest.createdAt < current.createdAt ? oldest : current
      );
      
      // Convert other primaries to secondary
      for (const primary of primaryContacts) {
        if (primary.id !== oldestPrimary.id) {
          await Contact.update(
            {
              linkPrecedence: 'secondary',
              linkedId: oldestPrimary.id,
              updatedAt: new Date()
            },
            { where: { id: primary.id } }
          );
        }
      }
    } else if (primaryContacts.length === 1) {
      oldestPrimary = primaryContacts[0];
    }

    if (!oldestPrimary) {
      return contacts;
    }

    // Find all contacts in the network
    const allContacts = await Contact.findAll({
      where: {
        [Op.or]: [
          { id: oldestPrimary.id },
          { linkedId: oldestPrimary.id }
        ]
      },
      order: [['createdAt', 'ASC']]
    });

    return allContacts;
  },

  /**
   * Create a new secondary contact if the combination of email and phone number doesn't exist
   * @param primaryContact Primary contact
   * @param email Email address
   * @param phoneNumber Phone number
   * @param existingContacts Existing contacts in the network
   */
  createSecondaryContactIfNeeded: async (
    primaryContact: ContactInstance,
    email: string | null,
    phoneNumber: string | null,
    existingContacts: ContactInstance[]
  ): Promise<void> => {
    // Skip if both email and phone are null
    if (email === null && phoneNumber === null) return;

    // Check if this exact combination already exists
    const combinationExists = existingContacts.some(contact => 
      contact.email === email && contact.phoneNumber === phoneNumber
    );

    if (!combinationExists) {
      // Check if this would add new information
      const emailIsNew = email !== null && !existingContacts.some(contact => contact.email === email);
      const phoneIsNew = phoneNumber !== null && !existingContacts.some(contact => contact.phoneNumber === phoneNumber);

      // Only create a new contact if it adds new information
      if (emailIsNew || phoneIsNew) {
        await Contact.create({
          email,
          phoneNumber,
          linkedId: primaryContact.id,
          linkPrecedence: 'secondary'
        });
      }
    }
  }
};
