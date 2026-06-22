import "dotenv/config";
import { Event } from '../models/event.model.js';
import { Seat } from '../models/seat.model.js';
import { connectDb } from '../config/db.js';


// ─── Helpers ────────────────────────────────────────────────────────────────

// Generates seats like A1, A2 ... B1, B2 ... based on totalSeats
const generateSeats = (eventId, totalSeats) => {
  const seats = [];
  const seatsPerRow = 10;
  const rows = 'ABCDEFGHIJ'.split('');

  let count = 0;
  for (let r = 0; r < rows.length && count < totalSeats; r++) {
    for (let s = 1; s <= seatsPerRow && count < totalSeats; s++) {
      seats.push({
        eventId,
        seatNumber: `${rows[r]}${s}`,
        row: rows[r],
        status: 'available'
      });
      count++;
    }
  }

  return seats;
};

// ─── Events Data ─────────────────────────────────────────────────────────────

const eventsData = [
  {
    name: 'Coldplay: Music of the Spheres World Tour',
    description:
      'Experience Coldplay live in an electrifying concert featuring their greatest hits and stunning visuals from the Music of the Spheres album.',
    dateTime: new Date('2025-08-15T19:30:00'),
    venue: 'DY Patil Stadium, Navi Mumbai',
    totalSeats: 50
  },
  {
    name: 'Sunburn Arena ft. Martin Garrix',
    description:
      'India\'s biggest EDM festival brings Martin Garrix to Mumbai for a night of high-energy electronic music and jaw-dropping light shows.',
    dateTime: new Date('2025-09-05T20:00:00'),
    venue: 'MMRDA Grounds, BKC, Mumbai',
    totalSeats: 60
  },
  {
    name: 'The Comedy Factory — Stand Up Night',
    description:
      'A night of non-stop laughter featuring top Indian stand-up comedians including Zakir Khan, Abhishek Upmanyu, and Rahul Subramanian.',
    dateTime: new Date('2025-07-20T18:00:00'),
    venue: 'NCPA, Nariman Point, Mumbai',
    totalSeats: 30
  },
  {
    name: 'Arijit Singh Live in Concert',
    description:
      'The most soulful voice of Bollywood performs live. Relive your favourite romantic tracks in an unforgettable evening with Arijit Singh.',
    dateTime: new Date('2025-10-12T19:00:00'),
    venue: 'Jio World Garden, BKC, Mumbai',
    totalSeats: 80
  },
  {
    name: 'TEDxMumbai 2025',
    description:
      'A full-day conference with 15 inspiring speakers covering topics from AI and climate change to mental health and entrepreneurship.',
    dateTime: new Date('2025-08-30T09:00:00'),
    venue: 'St. Regis Hotel, Lower Parel, Mumbai',
    totalSeats: 40
  }
];


// ─── Seed Function ────────────────────────────────────────────────────────────

const seedDB = async () => {
  try {
    await connectDb();
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Event.deleteMany({});
    await Seat.deleteMany({});
    console.log('🗑️  Cleared existing data');


    // Seed events + seats
    for (const eventData of eventsData) {
      const event = await Event.create(eventData);

      const seats = generateSeats(event._id, event.totalSeats);
      await Seat.insertMany(seats);

      console.log(`🎫 Created event: "${event.name}" with ${seats.length} seats`);
    }

    console.log('\n✅ Database seeded successfully!');
    console.log('─────────────────────────────────────');
    console.log('Events created     :', eventsData.length);
    console.log('─────────────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
};

seedDB();