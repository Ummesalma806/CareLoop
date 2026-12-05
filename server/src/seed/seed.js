import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Organization from '../models/Organization.js';
import Branch from '../models/Branch.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Ticket from '../models/Ticket.js';
import TicketComment from '../models/TicketComment.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';
import Satisfaction from '../models/Satisfaction.js';
import Notification from '../models/Notification.js';
import CannedReply from '../models/CannedReply.js';
import { calcDueAt } from '../utils/sla.js';
import { createDefaultCategories } from '../utils/defaults.js';

const PASSWORD = 'Password123';
const HOUR = 3600000;

// A fixed random seed: every run produces the same demo data, so dashboards look the same on every recording
let state;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rand = (a) => a[Math.floor(random() * a.length)];
let NOW;
const hoursAfter = (d, h) => new Date(d.getTime() + h * HOUR);
const hoursAgo = (h) => new Date(NOW - h * HOUR);

// [subject, description, category]: the category matches the text, like the auto-category suggestion would pick
const SUBJECTS = [
  ['Wi-Fi not working in the computer lab', 'The internet has been down in the computer lab since morning.', 'Technical Issue'],
  ['Cannot log in to the student portal', 'My password is rejected even after resetting it twice.', 'Technical Issue'],
  ['Projector shows no signal in classroom 4', 'The projector shows no signal and the class is being delayed.', 'Technical Issue'],
  ['Online lecture link is not opening', 'The link shared for today’s online class gives an error.', 'Technical Issue'],
  ['Printer in the library is not working', 'Students cannot print assignments, the printer shows an error.', 'Technical Issue'],
  ['Fee receipt not received', 'I paid my fee last week but I have not received the receipt.', 'Billing & Fees'],
  ['Refund for a duplicate payment', 'My fee was charged twice by the bank. Please refund the extra amount.', 'Billing & Fees'],
  ['Installment plan request', 'Please allow me to pay this semester’s fee in two installments.', 'Billing & Fees'],
  ['Scholarship amount not applied to my invoice', 'My scholarship was approved but the invoice still shows the full fee.', 'Billing & Fees'],
  ['Air conditioner not cooling in the main hall', 'The AC in the main hall is running but the room is very hot.', 'Facilities'],
  ['Washroom cleanliness issue on the second floor', 'The washrooms on the second floor have not been cleaned for days.', 'Facilities'],
  ['Water cooler is leaking near the canteen', 'The water cooler is leaking and the floor is wet and slippery.', 'Facilities'],
  ['Broken chairs in classroom 7', 'Several chairs in classroom 7 are broken and unsafe to sit on.', 'Facilities'],
  ['Lights flickering in the library', 'Two lights in the reading area keep flickering and cause headaches.', 'Facilities'],
  ['Rude behaviour from the front desk', 'I was spoken to rudely at the front desk when asking about my class.', 'Staff & Conduct'],
  ['Teacher is regularly late to class', 'The instructor arrives 20 minutes late almost every day.', 'Staff & Conduct'],
  ['Request for the course schedule', 'Please share the updated schedule for the next batch.', 'General Inquiry'],
  ['Certificate has a wrong name spelling', 'My name is misspelled on the certificate and needs correction.', 'General Inquiry'],
  ['Attendance marked absent by mistake', 'I attended all classes this week but the portal shows me absent.', 'General Inquiry'],
  ['Admission documents checklist', 'Which documents do I need to bring for the final admission step?', 'General Inquiry'],
];
const COMMENTS = ['Excellent and quick service.', 'Helpful agent, thank you.', 'Took a while but got solved.', 'Very satisfied with the support.', 'Good, but communication could be better.', 'Polite and clear updates.'];
const FIRST_REPLIES = ['Thank you for reaching out. We are looking into this right now.', 'Thanks for letting us know. I have picked this up and will update you shortly.', 'We are sorry about this. Our team is already checking it.'];
const FOLLOW_UPS = ['Thanks, I will wait for your update.', 'Okay, please let me know as soon as it is fixed.', 'Thank you for the quick response.'];
const RESOLVED_REPLIES = ['This has been resolved from our side. Please confirm if everything works for you.', 'The issue is fixed now. Let us know if you still face any problem.'];

const ARTICLES = [
  ['How to reset your portal password', 'Open the portal login page and click "Forgot password". Enter your registered email and follow the link we send you. If you do not receive the email within 10 minutes, check your spam folder or raise a ticket.', 'Technical Issue', ['password', 'login', 'portal']],
  ['Wi-Fi not connecting in classrooms', 'Forget the network on your device and reconnect with the credentials given at admission. If the problem is in a whole lab or classroom, raise a Technical Issue ticket with the room number so an agent can check the router.', 'Technical Issue', ['wifi', 'internet', 'network']],
  ['Fee payment methods and receipts', 'Fees can be paid by bank transfer, online banking or at the branch accounts office. Receipts are emailed within 24 hours of confirmation. Keep your transaction ID until you receive the receipt.', 'Billing & Fees', ['fee', 'payment', 'receipt']],
  ['How to request a fee refund', 'Refund requests must be raised as a Billing ticket within 7 days of payment. Attach the payment proof and state the reason. Approved refunds are processed within 10 working days.', 'Billing & Fees', ['refund', 'fee']],
  ['Reporting a facility problem', 'For broken equipment, cleanliness or maintenance issues, raise a Facilities ticket and mention the room or floor. Urgent safety issues should also be reported to the front desk immediately.', 'Facilities', ['facility', 'maintenance', 'cleaning']],
  ['How to correct details on your certificate', 'Raise a General Inquiry ticket with a copy of your ID card showing the correct spelling. Corrected certificates are issued within 2 weeks.', 'General Inquiry', ['certificate', 'name', 'correction']],
  ['Understanding ticket priorities and response times', 'Urgent tickets are targeted within 4 hours, High within 8 hours, Medium within 24 hours and Low within 48 hours. Choose the priority that matches the real impact of your issue.', 'General Inquiry', ['sla', 'priority', 'ticket']],
  ['How to give feedback about staff', 'We take staff conduct seriously. Raise a Staff & Conduct ticket describing what happened, when and where. Your complaint is reviewed by the branch admin and handled confidentially.', 'Staff & Conduct', ['staff', 'complaint', 'feedback']],
];

// Saved replies for the "Canned replies" button
const CANNED = [
  ['Acknowledge', 'Hi {{customer}}, thanks for contacting us. I’ve picked up {{ticket}} and I’m looking into it now. I’ll update you shortly. Thanks, {{agent}}'],
  ['Need more details', 'Hi {{customer}}, to help with {{ticket}} could you share a few more details? Please tell us where and when it happens, and attach a photo if you can. Thanks, {{agent}}'],
  ['Working on it', 'Hi {{customer}}, our team is working on this and we expect to have it fixed soon. We’ll let you know as soon as it’s done. Thanks, {{agent}}'],
  ['Sorry for the delay', 'Hi {{customer}}, sorry for the delay on {{ticket}}. It is taking longer than planned and we’re working to finish it as soon as possible. Thanks, {{agent}}'],
  ['Resolved', 'Hi {{customer}}, we’ve resolved {{ticket}}. Please check and let us know if everything works for you. You can close the ticket once you’re satisfied. Thanks, {{agent}}'],
];

// How often each branch answers inside the deadline. A different rate per branch makes the branch comparison interesting.
const ON_TIME = { KHI: 0.97, LHR: 0.88, ISB: 0.74, MAIN: 0.9 };
// The first agent of a branch is the stronger one
const RATINGS = [[5, 5, 5, 5, 4, 4, 3], [4, 4, 3, 3, 5, 2, 4]];

// Older tickets are mostly closed, fresh ones mostly open or in progress
function pickStatus(ageH) {
  const r = random();
  if (ageH < 3) return 'open';
  if (ageH < 10) return r < 0.55 ? 'open' : 'in_progress';
  if (ageH < 48) return r < 0.1 ? 'open' : r < 0.3 ? 'in_progress' : r < 0.65 ? 'resolved' : 'closed';
  return r < 0.015 ? 'open' : r < 0.04 ? 'in_progress' : r < 0.08 ? 'resolved' : 'closed';
}

async function seedBranch(org, owner, categories, def, ticketCount) {
  const b = await Branch.create({ organization: org._id, name: def.name, code: def.code, city: def.city });
  const c = b.code.toLowerCase();
  const domain = def.domain;
  await User.create({ organization: org._id, name: `${b.city} Admin`, email: `admin.${c}@${domain}`, password: PASSWORD, role: 'admin', adminLevel: 'branch', branch: b._id });
  const agents = [];
  const customers = [];
  for (let i = 1; i <= 2; i++) agents.push(await User.create({ organization: org._id, name: `${b.city} Agent ${i}`, email: `agent${i}.${c}@${domain}`, password: PASSWORD, role: 'agent', branch: b._id }));
  for (let i = 1; i <= 3; i++) customers.push(await User.create({ organization: org._id, name: `${b.city} Customer ${i}`, email: `customer${i}.${c}@${domain}`, password: PASSWORD, role: 'customer', branch: b._id }));

  // Ages in hours, spread over 28 days with more tickets in the recent days. Oldest first, so ticket numbers grow with time.
  const ages = Array.from({ length: ticketCount }, () => 2 + Math.pow(random(), 1.25) * 28 * 24).sort((x, y) => y - x);
  const made = [];

  for (const ageH of ages) {
    const [subject, description, catName] = rand(SUBJECTS);
    const category = categories.find((x) => x.name === catName) || rand(categories);
    const priority = rand(['low', 'medium', 'medium', 'high', 'high', 'urgent']);
    const customer = rand(customers);
    const createdAt = hoursAgo(ageH);
    const dueAt = calcDueAt(priority, createdAt);
    const dueH = (dueAt.getTime() - createdAt.getTime()) / HOUR;

    const t = new Ticket({
      organization: org._id, key: await Branch.nextTicketKey(b._id), subject, description, category: category._id, priority, status: 'open',
      customer: customer._id, branch: b._id, createdAt, sla: { dueAt },
    });
    t.history.push({ action: 'created', by: customer._id, to: 'open', at: createdAt });
    const comments = [{ author: customer._id, body: description, at: createdAt }];
    let agent = null;
    let rating = null;
    let closedAt = null;

    const wanted = pickStatus(ageH);

    if (wanted !== 'open') {
      const agentIdx = random() < 0.6 ? 0 : 1;
      agent = agents[agentIdx];
      const claimedAt = hoursAfter(createdAt, Math.min(0.4 + random() * 1.6, ageH * 0.4));
      const firstResponseAt = hoursAfter(claimedAt, 0.2 + random() * 0.4);
      t.assignedTo = agent._id; t.assignedAt = claimedAt; t.status = 'in_progress';
      t.sla.firstResponseAt = firstResponseAt;
      t.history.push({ action: 'claimed', by: agent._id, to: agent.name, at: claimedAt });
      t.history.push({ action: 'status_changed', by: agent._id, from: 'open', to: 'in_progress', at: claimedAt });
      t.history.push({ action: 'comment_added', by: agent._id, note: 'reply', at: firstResponseAt });
      comments.push({ author: agent._id, body: rand(FIRST_REPLIES), at: firstResponseAt });
      if (random() < 0.4) comments.push({ author: customer._id, body: rand(FOLLOW_UPS), at: hoursAfter(firstResponseAt, 0.3 + random()) });

      if (wanted === 'resolved' || wanted === 'closed') {
        const onTime = random() < (ON_TIME[b.code] ?? 0.8);
        const resolveH = Math.max(onTime ? dueH * (0.25 + random() * 0.65) : dueH * (1.1 + random() * 0.9), (firstResponseAt - createdAt) / HOUR + 0.5);
        const resolvedAt = hoursAfter(createdAt, resolveH);
        // A ticket cannot be resolved in the future: it stays in progress instead
        if (resolvedAt.getTime() < NOW - 30 * 60000) {
          t.status = 'resolved'; t.sla.resolvedAt = resolvedAt;
          t.history.push({ action: 'status_changed', by: agent._id, from: 'in_progress', to: 'resolved', at: resolvedAt });
          comments.push({ author: agent._id, body: rand(RESOLVED_REPLIES), at: resolvedAt });
          closedAt = hoursAfter(resolvedAt, 1 + random() * 5);
          if (wanted === 'closed' && closedAt.getTime() < NOW) {
            rating = rand(RATINGS[agentIdx]);
            t.status = 'closed'; t.closedAt = closedAt; t.isRated = true;
            t.history.push({ action: 'status_changed', by: customer._id, from: 'resolved', to: 'closed', at: closedAt });
            t.history.push({ action: 'rated', by: customer._id, to: `${rating}/5`, at: closedAt });
          }
        }
      }
    }

    await t.save();
    await TicketComment.insertMany(comments.map((cm) => ({ ticket: t._id, author: cm.author, body: cm.body, createdAt: cm.at })));
    if (rating) await Satisfaction.create({ ticket: t._id, customer: customer._id, agent: agent._id, branch: b._id, rating, comment: rand(COMMENTS), createdAt: closedAt });
    made.push({ t, customer, agent });
  }

  // A few notifications so the bell is not empty in the demo
  const notes = [];
  for (const cu of customers) {
    const worked = made.filter((m) => m.customer._id.equals(cu._id) && m.agent).slice(-2).reverse();
    worked.forEach((m, i) => notes.push({ user: cu._id, ticket: m.t._id, title: `Update on ${m.t.key}`, message: `${m.agent.name} replied to “${m.t.subject}”`, read: i > 0, createdAt: hoursAgo(1 + i * 9) }));
  }
  const open = made.filter((m) => m.t.status === 'open').slice(-3);
  for (const ag of agents) open.forEach((m, i) => notes.push({ user: ag._id, ticket: m.t._id, title: 'New ticket in your branch', message: `${m.t.key}: ${m.t.subject}`, read: false, createdAt: hoursAgo(1 + i * 2) }));
  if (notes.length) await Notification.insertMany(notes);
}

async function seedOrg({ name, domain, ownerName, ownerEmail, branches, ticketsPerBranch }) {
  const org = await Organization.create({ name });
  const categories = await createDefaultCategories(org._id);
  const owner = await User.create({ organization: org._id, name: ownerName, email: ownerEmail, password: PASSWORD, role: 'admin', adminLevel: 'super' });
  for (const def of branches) await seedBranch(org, owner, categories, { ...def, domain }, ticketsPerBranch);

  const cat = (n) => categories.find((x) => x.name === n)._id;
  await KnowledgeArticle.insertMany(ARTICLES.map(([title, body, category, tags]) => ({ organization: org._id, title, body, category: cat(category), tags, author: owner._id })));
  await CannedReply.insertMany(CANNED.map(([title, body]) => ({ organization: org._id, title, body, createdBy: owner._id })));
}

async function seed() {
  state = 20261205;
  NOW = Date.now();
  await connectDB();
  // WARNING: this wipes every collection in the database set in MONGO_URI
  const models = [Notification, Ticket, TicketComment, KnowledgeArticle, Satisfaction, CannedReply, Category, User, Branch, Organization];
  await Promise.all(models.map((m) => m.deleteMany()));
  // Rebuild indexes so the old global-unique ones (code, name, key) are replaced by per-institute ones
  for (const m of models) await m.syncIndexes();

  await seedOrg({
    name: 'Demo Institute', domain: 'careloop.com', ownerName: 'Head Office Admin', ownerEmail: 'super@careloop.com', ticketsPerBranch: 40,
    branches: [{ name: 'Karachi Central', code: 'KHI', city: 'Karachi' }, { name: 'Lahore Campus', code: 'LHR', city: 'Lahore' }, { name: 'Islamabad Campus', code: 'ISB', city: 'Islamabad' }],
  });
  await seedOrg({
    name: 'Sunrise Academy', domain: 'sunrise.com', ownerName: 'Sunrise Owner', ownerEmail: 'super@sunrise.com', ticketsPerBranch: 24,
    branches: [{ name: 'Sunrise Main Campus', code: 'MAIN', city: 'Main' }],
  });

  console.log('Seed complete.');
  console.log(`Institutes: ${await Organization.countDocuments()} | Branches: ${await Branch.countDocuments()} | Users: ${await User.countDocuments()} | Tickets: ${await Ticket.countDocuments()} | Articles: ${await KnowledgeArticle.countDocuments()} | Canned replies: ${await CannedReply.countDocuments()}`);
  console.log(`All demo accounts use password: ${PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err); process.exit(1); });