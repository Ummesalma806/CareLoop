import Category from '../models/Category.js';

export const DEFAULT_CATEGORIES = [
  { name: 'Technical Issue', description: 'Equipment, internet, portal or software problems' },
  { name: 'Billing & Fees', description: 'Payments, receipts and fee queries' },
  { name: 'Facilities', description: 'Classrooms, cleanliness, maintenance' },
  { name: 'Staff & Conduct', description: 'Feedback or complaints about staff' },
  { name: 'General Inquiry', description: 'Anything else' },
];

// Every new institute starts with these categories
export const createDefaultCategories = (organization) =>
  Category.insertMany(DEFAULT_CATEGORIES.map((c) => ({ ...c, organization })));
