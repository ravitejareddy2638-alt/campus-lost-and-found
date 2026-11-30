require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = mongoose.model('User', new mongoose.Schema({ name: String, email: { type: String, unique: true }, password: String, role: String }, { timestamps: true }));
const Item = mongoose.model('Item', new mongoose.Schema({ title: String, type: String, category: String, description: String, location: String, date: Date, status: String, owner: mongoose.Schema.Types.ObjectId }, { timestamps: true }));
const entries = [
  ['Blue Hydro Flask', 'Found', 'Other', 'A 750ml blue insulated bottle with a small mountain sticker.', 'Library, ground floor', -1],
  ['Student ID card', 'Found', 'ID & Cards', 'Sai University student ID card found near the entrance.', 'Academic Block A', -2],
  ['Wireless earbuds case', 'Lost', 'Electronics', 'White charging case; earbuds may be inside. Initials A.R. on the cover.', 'Cafeteria', -1],
  ['Black laptop sleeve', 'Found', 'Accessories', 'Black 14-inch sleeve left beside a study table.', 'Learning Commons', -3],
  ['Calculus textbook', 'Lost', 'Books', 'Thomas Calculus, 14th edition with handwritten notes.', 'Lecture Hall 2', -2],
  ['Set of keys', 'Found', 'Keys', 'Three keys on a green fabric keychain.', 'Sports Complex', -4],
  ['Grey hoodie', 'Lost', 'Clothing', 'Medium grey hoodie with a small white logo on the front.', 'Main Auditorium', -1],
  ['Canvas tote bag', 'Found', 'Bags', 'Cream canvas tote with a blue pattern and a notebook inside.', 'Cafeteria, patio', -5],
  ['Silver USB drive', 'Lost', 'Electronics', 'Small 32GB silver USB drive with a red cap.', 'Computer Lab 1', -2],
  ['Prescription glasses', 'Found', 'Accessories', 'Black rectangular frame in a hard navy case.', 'Library, second floor', -3]
];
(async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_lost_found');
  let owner = await User.findOne({ email: 'student@campus.edu' });
  if (!owner) owner = await User.create({ name: 'Campus Student', email: 'student@campus.edu', password: await bcrypt.hash('StudentDemo-123!', 12), role: 'user' });
  if (await Item.countDocuments() === 0) {
    const now = new Date();
    await Item.insertMany(entries.map(([title, type, category, description, location, days], i) => ({ title, type, category, description, location, date: new Date(now.getTime() + days * 86400000), status: 'Open', owner: owner._id, createdAt: new Date(now.getTime() - i * 3600000) })));
    console.log('Inserted 10 sample listings.');
  } else console.log('Listings already exist; no samples inserted.');
  console.log('Demo student: student@campus.edu / StudentDemo-123!');
  await mongoose.disconnect();
})().catch(err => { console.error(err); process.exit(1); });
