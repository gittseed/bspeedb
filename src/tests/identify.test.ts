import { identifyService } from '../services/identifyService';
import Contact from '../models/contact';
import sequelize from '../models/db';

// Test function to run the tests
async function runTests() {
  try {
    console.log('Starting tests...');
    
    // Connect to database and sync models
    await sequelize.sync({ force: true }); // This will drop and recreate tables
    console.log('Database synced');
    
    // Test 1: Create a new contact
    console.log('\nTest 1: Create a new contact');
    const result1 = await identifyService.identifyContact('lorraine@hillvalley.edu', '123456');
    console.log('Result:', JSON.stringify(result1, null, 2));
    
    // Test 2: Find existing contact with same phone number but different email
    console.log('\nTest 2: Find existing contact with same phone number but different email');
    const result2 = await identifyService.identifyContact('mcfly@hillvalley.edu', '123456');
    console.log('Result:', JSON.stringify(result2, null, 2));
    
    // Test 3: Find existing contact with same email
    console.log('\nTest 3: Find existing contact with same email');
    const result3 = await identifyService.identifyContact('lorraine@hillvalley.edu', null);
    console.log('Result:', JSON.stringify(result3, null, 2));
    
    // Test 4: Create two separate primary contacts and then link them
    console.log('\nTest 4: Create two separate primary contacts and then link them');
    await identifyService.identifyContact('george@hillvalley.edu', '919191');
    await identifyService.identifyContact('biffsucks@hillvalley.edu', '717171');
    const result4 = await identifyService.identifyContact('george@hillvalley.edu', '717171');
    console.log('Result:', JSON.stringify(result4, null, 2));
    
    // Test 5: Check the database state
    console.log('\nTest 5: Check the database state');
    const contacts = await Contact.findAll({
      order: [['createdAt', 'ASC']]
    });
    
    console.log('Contacts in database:');
    contacts.forEach(contact => {
      console.log(`ID: ${contact.id}, Email: ${contact.email}, Phone: ${contact.phoneNumber}, LinkedId: ${contact.linkedId}, Precedence: ${contact.linkPrecedence}`);
    });
    
    console.log('\nTests completed successfully!');
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    // Close the database connection
    await sequelize.close();
  }
}

// Run the tests
runTests();
