import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/domain.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Notification from '../models/Notification.js';
import Announcement from '../models/Announcement.js';
import LostFoundItem from '../models/LostFoundItem.js';
import Timetable from '../models/Timetable.js';
import LibraryBook from '../models/LibraryBook.js';
import Hostel from '../models/Hostel.js';
import HostelRoom from '../models/HostelRoom.js';
import MessMenu from '../models/MessMenu.js';
import MessFeedback from '../models/MessFeedback.js';
import BusRoute from '../models/BusRoute.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import EmergencyContact from '../models/EmergencyContact.js';
import CampusLocation from '../models/CampusLocation.js';
import SystemSettings from '../models/SystemSettings.js';

export async function seedDatabase({ closeAfter = false } = {}) {
  await connectDB();

  // Clear existing sample collections cleanly
  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    Complaint.deleteMany({}),
    ComplaintHistory.deleteMany({}),
    Notification.deleteMany({}),
    Announcement.deleteMany({}),
    LostFoundItem.deleteMany({}),
    Timetable.deleteMany({}),
    LibraryBook.deleteMany({}),
    Hostel.deleteMany({}),
    HostelRoom.deleteMany({}),
    MessMenu.deleteMany({}),
    MessFeedback.deleteMany({}),
    BusRoute.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
    EmergencyContact.deleteMany({}),
    CampusLocation.deleteMany({}),
    SystemSettings.deleteMany({}),
  ]);

  await SystemSettings.create({ key: 'default' });

  // 1. Departments
  const departments = await Department.insertMany([
    {
      name: 'IT & Lab Services',
      code: 'ITLS',
      description: 'Campus Wi-Fi, computer labs, projectors, and network infrastructure.',
      contactEmail: 'it-help@campuscare.sample',
      defaultSlaHours: 24,
    },
    {
      name: 'Facilities & Maintenance',
      code: 'FACM',
      description: 'Classrooms, drinking water coolers, furniture, and general repairs.',
      contactEmail: 'facilities@campuscare.sample',
      defaultSlaHours: 36,
    },
    {
      name: 'Hostel Administration',
      code: 'HOST',
      description: 'Hostel rooms, electrical, water, and residential welfare.',
      contactEmail: 'hostel@campuscare.sample',
      defaultSlaHours: 24,
    },
    {
      name: 'Central Library',
      code: 'LIBR',
      description: 'Book circulation, reading rooms, and academic journals.',
      contactEmail: 'library@campuscare.sample',
      defaultSlaHours: 48,
    },
    {
      name: 'Campus Transport Cell',
      code: 'TRNS',
      description: 'College bus fleet, routes, timings, and commuter safety.',
      contactEmail: 'transport@campuscare.sample',
      defaultSlaHours: 24,
    },
    {
      name: 'Anti-Ragging & Grievance Cell',
      code: 'ARGC',
      description: 'Confidential handling of harassment, ragging, and serious grievances.',
      contactEmail: 'grievance@campuscare.sample',
      defaultSlaHours: 6,
    },
    {
      name: 'Sanitation & Housekeeping',
      code: 'SANI',
      description: 'Washrooms, campus cleanliness, and waste management.',
      contactEmail: 'sanitation@campuscare.sample',
      defaultSlaHours: 12,
    },
    {
      name: 'Academic Affairs',
      code: 'ACAD',
      description: 'Examinations, timetables, attendance, and faculty coordination.',
      contactEmail: 'academics@campuscare.sample',
      defaultSlaHours: 48,
    },
  ]);

  const deptByName = Object.fromEntries(departments.map((d) => [d.name, d]));

  // 2. Hostels & Rooms
  const hostels = await Hostel.insertMany([
    {
      name: 'Aryabhatta Boys Hostel (Sample)',
      code: 'ABH',
      type: 'Boys',
      wardenName: 'Dr. R. K. Verma (Sample)',
      wardenPhone: '+91-90000-11101',
      wardenEmail: 'warden.abh@campuscare.sample',
      totalRooms: 120,
      facilities: ['Wi-Fi', 'RO Drinking Water', 'Common Reading Room', 'Solar Hot Water', 'CCTV'],
      rules: ['Gate closes at 10:30 PM', 'Visitors allowed only in reception area'],
      address: 'North Campus Residential Zone',
    },
    {
      name: 'Kalpana Chawla Girls Hostel (Sample)',
      code: 'KCGH',
      type: 'Girls',
      wardenName: 'Prof. Sunita Sharma (Sample)',
      wardenPhone: '+91-90000-11102',
      wardenEmail: 'warden.kcgh@campuscare.sample',
      totalRooms: 110,
      facilities: ['Wi-Fi', '24x7 Security', 'RO Drinking Water', 'Medical First Aid', 'Gym'],
      rules: ['Biometric entry mandatory', 'Quiet hours after 11:00 PM'],
      address: 'East Campus Residential Zone',
    },
  ]);

  const roomA104 = await HostelRoom.create({
    hostel: hostels[0]._id,
    roomNumber: 'A-104',
    floor: '1st Floor',
    capacity: 2,
    status: 'occupied',
  });

  // 3. Demo Users (Admin, Staff, Students) — clearly marked sample accounts
  const passHash = await bcrypt.hash('Demo@1234', env.bcryptSaltRounds);

  const adminUser = await User.create({
    fullName: 'Dr. Meera Nair (Demo Admin)',
    email: 'admin@campuscare.edu',
    passwordHash: passHash,
    role: ROLES.ADMIN,
    employeeId: 'EMP-ADM-001',
    designation: 'Dean of Student Welfare & Portal Admin',
    phoneNumber: '+91-90000-00001',
    permissions: {
      canManageEscalations: true,
      canViewSensitiveComplaints: true,
      canModerateLostFound: true,
    },
  });

  const staffIT = await User.create({
    fullName: 'Rajesh Kumar (Demo IT Staff)',
    email: 'staff@campuscare.edu',
    passwordHash: passHash,
    role: ROLES.STAFF,
    employeeId: 'EMP-IT-102',
    department: deptByName['IT & Lab Services']._id,
    departmentName: 'IT & Lab Services',
    designation: 'Senior Network & Lab Engineer',
    phoneNumber: '+91-90000-00002',
  });

  const staffFacilities = await User.create({
    fullName: 'Anil Deshmukh (Demo Maintenance Staff)',
    email: 'maintenance@campuscare.edu',
    passwordHash: passHash,
    role: ROLES.STAFF,
    employeeId: 'EMP-FAC-204',
    department: deptByName['Facilities & Maintenance']._id,
    departmentName: 'Facilities & Maintenance',
    designation: 'Campus Maintenance Supervisor',
    phoneNumber: '+91-90000-00003',
  });

  const student1 = await User.create({
    fullName: 'Aarav Sharma (Demo Student)',
    email: 'student@campuscare.edu',
    passwordHash: passHash,
    role: ROLES.STUDENT,
    studentId: 'CS2024-042',
    department: deptByName['IT & Lab Services']._id,
    departmentName: 'IT & Lab Services',
    course: 'B.Tech CSE',
    semester: '5',
    year: '3rd Year',
    section: 'A',
    phoneNumber: '+91-90000-00011',
    assignedHostel: hostels[0]._id,
    assignedRoom: roomA104._id,
  });

  const student2 = await User.create({
    fullName: 'Priya Verma (Demo Student)',
    email: 'priya@campuscare.edu',
    passwordHash: passHash,
    role: ROLES.STUDENT,
    studentId: 'EC2024-019',
    department: deptByName['Academic Affairs']._id,
    departmentName: 'Academic Affairs',
    course: 'B.Tech ECE',
    semester: '5',
    year: '3rd Year',
    section: 'A',
    phoneNumber: '+91-90000-00012',
    assignedHostel: hostels[1]._id,
  });

  roomA104.occupants.push(student1._id);
  await roomA104.save();

  // 4. Campus Locations
  await CampusLocation.insertMany([
    {
      name: 'Academic Block A (CSE & ECE)',
      code: 'BLK-A',
      type: 'Academic',
      building: 'Block A',
      description: 'Main lecture halls, CSE Labs 1-4, and Seminar Hall.',
      coordinates: { lat: 28.5455, lng: 77.1922 },
      floors: ['Ground', '1st Floor', '2nd Floor', '3rd Floor'],
    },
    {
      name: 'Central Library & Digital Resource Hub',
      code: 'CLIB',
      type: 'Library',
      building: 'Central Library',
      description: '3-floor reading hall, textbook stack, and digital archive.',
      coordinates: { lat: 28.5446, lng: 77.1931 },
      floors: ['Ground', '1st Floor', '2nd Floor'],
    },
    {
      name: 'Aryabhatta Boys Hostel',
      code: 'ABH-LOC',
      type: 'Hostel',
      building: 'Aryabhatta Hostel',
      description: 'Boys residential block and mess dining hall.',
      coordinates: { lat: 28.5462, lng: 77.1942 },
      floors: ['Ground', '1st Floor', '2nd Floor'],
    },
    {
      name: 'Student Medical & Security Gate',
      code: 'GATE-1',
      type: 'Medical',
      building: 'Main Gate & Health Center',
      description: '24/7 Campus Security Desk and Medical Room.',
      coordinates: { lat: 28.5439, lng: 77.1915 },
      floors: ['Ground'],
    },
  ]);

  // 5. Demo Complaints
  const now = Date.now();
  const c1 = await Complaint.create({
    trackingId: 'CC-2026-0001',
    title: 'Campus Wi-Fi Dead Zone in Block A 2nd Floor Labs',
    description:
      'The Wi-Fi access point near Room A-204 drops connections every 5 minutes during lab sessions, preventing students from accessing cloud lab portals.',
    category: 'Internet / Wi-Fi',
    subcategory: 'Access Point Failure',
    department: deptByName['IT & Lab Services']._id,
    building: 'Block A',
    floorRoom: '2nd Floor / Lab A-204',
    locationText: 'Near CSE Lab 2',
    coordinates: { lat: 28.5456, lng: 77.1923 },
    priority: 'High',
    status: 'In Progress',
    reporter: student1._id,
    assignedStaff: staffIT._id,
    deadlineAt: new Date(now + 18 * 60 * 60 * 1000),
    estimatedResolutionAt: new Date(now + 6 * 60 * 60 * 1000),
  });

  const c2 = await Complaint.create({
    trackingId: 'CC-2026-0002',
    title: 'Broken Water Cooler on Block A Ground Floor',
    description:
      'The drinking water cooler outside Lecture Hall 102 is leaking from the bottom valve and dispensing warm water.',
    category: 'Drinking Water',
    department: deptByName['Facilities & Maintenance']._id,
    building: 'Block A',
    floorRoom: 'Ground Floor',
    locationText: 'Outside LH-102',
    coordinates: { lat: 28.5452, lng: 77.1920 },
    priority: 'High',
    status: 'Assigned',
    reporter: student2._id,
    assignedStaff: staffFacilities._id,
    deadlineAt: new Date(now + 12 * 60 * 60 * 1000),
  });

  const c3 = await Complaint.create({
    trackingId: 'CC-2026-0003',
    title: 'Projector Bulb Dim in Seminar Room B-101',
    description:
      'The overhead projector in B-101 is barely visible during daytime lectures. Needs lamp replacement.',
    category: 'Classroom Problems',
    department: deptByName['Facilities & Maintenance']._id,
    building: 'Block B',
    floorRoom: '1st Floor / B-101',
    locationText: 'Seminar Room B-101',
    coordinates: { lat: 28.5448, lng: 77.1928 },
    priority: 'Medium',
    status: 'Resolved',
    reporter: student1._id,
    assignedStaff: staffFacilities._id,
    deadlineAt: new Date(now - 10 * 60 * 60 * 1000),
    resolvedAt: new Date(now - 14 * 60 * 60 * 1000),
    resolutionNotes: 'Replaced projector lamp and recalibrated display focus.',
  });

  const c4 = await Complaint.create({
    trackingId: 'CC-2026-0004',
    title: 'Washroom Exhaust Fan Not Working in Library 1st Floor',
    description: 'The ventilation exhaust fan in the 1st-floor washroom has stopped working since Monday.',
    category: 'Washroom / Sanitation',
    department: deptByName['Sanitation & Housekeeping']._id,
    building: 'Central Library',
    floorRoom: '1st Floor',
    coordinates: { lat: 28.5446, lng: 77.1932 },
    priority: 'Medium',
    status: 'Submitted',
    reporter: student1._id,
    deadlineAt: new Date(now + 36 * 60 * 60 * 1000),
  });

  await ComplaintHistory.insertMany([
    {
      complaint: c1._id,
      action: 'SUBMITTED',
      toStatus: 'Submitted',
      note: 'Complaint submitted by student.',
      actor: student1._id,
      actorRole: 'student',
      actorLabel: student1.fullName,
    },
    {
      complaint: c1._id,
      action: 'ASSIGNED',
      fromStatus: 'Submitted',
      toStatus: 'Assigned',
      note: 'Assigned to Rajesh Kumar (IT & Lab Services).',
      actor: adminUser._id,
      actorRole: 'admin',
      actorLabel: adminUser.fullName,
    },
    {
      complaint: c1._id,
      action: 'STATUS_IN_PROGRESS',
      fromStatus: 'Assigned',
      toStatus: 'In Progress',
      note: 'Inspecting AP-204 firmware and PoE switch port.',
      actor: staffIT._id,
      actorRole: 'staff',
      actorLabel: staffIT.fullName,
    },
    {
      complaint: c3._id,
      action: 'STATUS_RESOLVED',
      fromStatus: 'In Progress',
      toStatus: 'Resolved',
      note: 'Replaced projector lamp and verified HDMI input.',
      actor: staffFacilities._id,
      actorRole: 'staff',
      actorLabel: staffFacilities.fullName,
    },
  ]);

  // 6. Notifications
  await Notification.insertMany([
    {
      user: student1._id,
      type: 'COMPLAINT_STATUS_UPDATED',
      title: 'Complaint In Progress: CC-2026-0001',
      message: 'IT Staff is inspecting AP-204 firmware and PoE switch port.',
      link: `/complaints/${c1._id}`,
    },
    {
      user: student1._id,
      type: 'COMPLAINT_RESOLVED',
      title: 'Complaint Resolved: CC-2026-0003',
      message: 'Projector lamp has been replaced. Please share your feedback.',
      link: `/complaints/${c3._id}`,
    },
  ]);

  // 7. Announcements
  await Announcement.insertMany([
    {
      title: 'End-Semester Practical Exam Schedule Released (Sample)',
      description:
        'All B.Tech 5th Semester practical examinations will commence from Monday, 15th. Check your updated timetable and lab room assignments.',
      category: 'Examination Update',
      priority: 'High',
      isPinned: true,
      targetAudience: { courses: ['B.Tech CSE', 'B.Tech ECE'], semesters: ['5'] },
      createdBy: adminUser._id,
    },
    {
      title: 'Campus Wi-Fi Maintenance Window This Sunday',
      description:
        'Core router upgrades will run between 6:00 AM and 8:00 AM on Sunday. Brief connectivity drops may occur in Academic Block A.',
      category: 'Important Instruction',
      priority: 'Normal',
      createdBy: adminUser._id,
    },
  ]);

  // 8. Lost & Found
  await LostFoundItem.insertMany([
    {
      type: 'lost',
      itemName: 'Blue Dell Laptop Charger (65W USB-C)',
      description: 'Left near the charging desk in Central Library 1st Floor reading room.',
      category: 'Electronics',
      location: 'Central Library 1st Floor',
      itemDate: new Date(now - 24 * 60 * 60 * 1000),
      contactMethod: 'Security Desk',
      postedBy: student1._id,
    },
    {
      type: 'found',
      itemName: 'Silver Stainless Steel Water Bottle',
      description: 'Found on the front bench in Lecture Hall A-102 after morning lecture.',
      category: 'Accessories',
      location: 'Block A, Room 102',
      itemDate: new Date(now - 12 * 60 * 60 * 1000),
      contactMethod: 'Student Welfare Office',
      postedBy: student2._id,
    },
  ]);

  // 9. Timetables
  await Timetable.insertMany([
    {
      course: 'B.Tech CSE',
      semester: '5',
      section: 'A',
      day: 'Monday',
      subjectName: 'Operating Systems',
      subjectCode: 'CS501',
      teacherName: 'Prof. Vivek Kulkarni',
      classroomNumber: 'A-201',
      startTime: '09:00',
      endTime: '10:00',
    },
    {
      course: 'B.Tech CSE',
      semester: '5',
      section: 'A',
      day: 'Monday',
      subjectName: 'Database Management Systems',
      subjectCode: 'CS502',
      teacherName: 'Dr. Neha Kapoor',
      classroomNumber: 'A-203',
      startTime: '10:15',
      endTime: '11:15',
    },
    {
      course: 'B.Tech CSE',
      semester: '5',
      section: 'A',
      day: 'Tuesday',
      subjectName: 'Computer Networks Lab',
      subjectCode: 'CS505L',
      teacherName: 'Prof. Arvind Joshi',
      classroomNumber: 'CSE Lab 2',
      startTime: '11:30',
      endTime: '13:30',
    },
    {
      course: 'B.Tech CSE',
      semester: '5',
      section: 'A',
      day: 'Wednesday',
      subjectName: 'Software Engineering',
      subjectCode: 'CS503',
      teacherName: 'Dr. Meera Nair',
      classroomNumber: 'A-201',
      startTime: '09:00',
      endTime: '10:00',
    },
    {
      course: 'B.Tech CSE',
      semester: '5',
      section: 'A',
      day: 'Thursday',
      subjectName: 'Artificial Intelligence',
      subjectCode: 'CS504',
      teacherName: 'Dr. S. Iyer',
      classroomNumber: 'A-205',
      startTime: '14:00',
      endTime: '15:00',
    },
    {
      course: 'B.Tech CSE',
      semester: '5',
      section: 'A',
      day: 'Friday',
      subjectName: 'Cloud Computing Seminar',
      subjectCode: 'CS506',
      teacherName: 'Prof. Vivek Kulkarni',
      classroomNumber: 'Seminar Hall B-101',
      startTime: '10:15',
      endTime: '11:15',
    },
  ]);

  // 10. Library Books
  await LibraryBook.insertMany([
    {
      title: 'Operating System Concepts',
      author: 'Abraham Silberschatz',
      isbn: '978-1119800361',
      category: 'Computer Science',
      shelfLocation: 'Rack CS-04',
      totalCopies: 8,
      availableCopies: 5,
      description: 'Core operating systems textbook covering processes, memory, and storage.',
      issuedRecords: [
        {
          student: student1._id,
          issuedAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
          dueDate: new Date(now + 9 * 24 * 60 * 60 * 1000),
          status: 'issued',
        },
      ],
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      category: 'Software Architecture',
      shelfLocation: 'Rack CS-12',
      totalCopies: 4,
      availableCopies: 3,
      description: 'Distributed systems, reliability, scalability, and data modeling.',
    },
    {
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      category: 'Software Engineering',
      shelfLocation: 'Rack CS-09',
      totalCopies: 6,
      availableCopies: 0,
      description: 'Handbook of agile software craftsmanship.',
    },
  ]);

  // 11. Mess Menu & Sample Feedback
  await MessMenu.insertMany([
    {
      day: 'Monday',
      mealType: 'Breakfast',
      items: ['Aloo Paratha', 'Curd', 'Tea / Milk', 'Banana'],
      timings: '07:30 AM - 09:30 AM',
    },
    {
      day: 'Monday',
      mealType: 'Lunch',
      items: ['Rajma Masala', 'Jeera Rice', 'Roti', 'Mix Veg', 'Green Salad'],
      timings: '12:30 PM - 02:30 PM',
    },
    {
      day: 'Monday',
      mealType: 'Snacks',
      items: ['Samosa', 'Mint Chutney', 'Masala Chai'],
      timings: '05:00 PM - 06:00 PM',
    },
    {
      day: 'Monday',
      mealType: 'Dinner',
      items: ['Paneer Butter Masala', 'Dal Tadka', 'Tandoori Roti', 'Gulab Jamun'],
      timings: '07:30 PM - 09:30 PM',
    },
  ]);

  await MessFeedback.create({
    student: student1._id,
    hostel: hostels[0]._id,
    mealType: 'Lunch',
    foodQualityRating: 4,
    hygieneRating: 5,
    tasteRating: 4,
    suggestions: 'Keep drinking water dispensers chilled during lunch peak hours.',
  });

  // 12. Bus Routes
  await BusRoute.insertMany([
    {
      busNumber: 'BUS-01',
      routeName: 'North City Metro Express',
      driverName: 'Mahesh Yadav (Sample)',
      driverPhone: '+91-90000-22201',
      capacity: 50,
      stops: [
        { name: 'Central Metro Station', pickupTime: '07:35 AM', landmark: 'Gate 2' },
        { name: 'Sector 14 Chowk', pickupTime: '07:50 AM', landmark: 'City Mall' },
        { name: 'Campus Main Gate', pickupTime: '08:25 AM', landmark: 'Gate 1' },
      ],
      scheduleNotes: 'Return departure from Campus Main Gate at 05:15 PM (Mon-Fri).',
    },
    {
      busNumber: 'BUS-04',
      routeName: 'South Campus & Railway Link',
      driverName: 'Suresh Chauhan (Sample)',
      driverPhone: '+91-90000-22204',
      capacity: 45,
      stops: [
        { name: 'Railway Junction East', pickupTime: '07:30 AM', landmark: 'Platform 1 Exit' },
        { name: 'University Enclave', pickupTime: '07:55 AM', landmark: 'Clock Tower' },
        { name: 'Campus Main Gate', pickupTime: '08:30 AM', landmark: 'Gate 1' },
      ],
      scheduleNotes: 'Return departure at 05:30 PM.',
    },
  ]);

  // 13. Maintenance Request
  await MaintenanceRequest.create({
    requestCode: 'MNT-2026-0001',
    student: student1._id,
    equipmentType: 'Fan Repair',
    title: 'Ceiling Fan Making Loud Clicking Noise in Hostel Room A-104',
    description: 'The ceiling fan wobbles at speed 4 and produces a metallic sound.',
    building: 'Aryabhatta Hostel',
    floorRoom: '1st Floor / A-104',
    priority: 'Medium',
    status: 'Assigned',
    assignedStaff: staffFacilities._id,
  });

  // 14. Emergency Contacts
  await EmergencyContact.insertMany([
    {
      title: '24x7 Campus Security Control Room',
      category: 'Campus Security',
      phone: '+91-90000-99100',
      alternatePhone: '011-2000-9100',
      location: 'Main Gate Security Desk',
      availability: '24/7',
      instructions: 'Call immediately for unauthorized entry, campus safety threats, or night escort.',
      priorityOrder: 1,
    },
    {
      title: 'Campus Medical Room & First Aid',
      category: 'Medical Room',
      phone: '+91-90000-99102',
      location: 'Health Center, Ground Floor',
      availability: '24/7 Doctor On-Call',
      instructions: 'Visit or call for injuries, sudden illness, or medical emergency stabilization.',
      priorityOrder: 2,
    },
    {
      title: 'Campus Emergency Ambulance',
      category: 'Ambulance',
      phone: '+91-90000-99108',
      location: 'Health Center Bay',
      availability: '24/7',
      instructions: 'For severe emergencies also dial national emergency helpline 112 / 108.',
      priorityOrder: 3,
    },
    {
      title: 'Anti-Ragging Helpline & Squad',
      category: 'Anti-Ragging Committee',
      phone: '+91-90000-99111',
      email: 'antiragging@campuscare.sample',
      location: 'Dean Student Welfare Block',
      availability: '24/7 Confidential',
      instructions: 'Zero-tolerance rapid response. National Anti-Ragging Helpline: 1800-180-5522.',
      priorityOrder: 4,
    },
    {
      title: 'Chief Hostel Warden',
      category: 'Hostel Warden',
      phone: '+91-90000-11101',
      location: 'Hostel Admin Office',
      availability: '24/7',
      instructions: 'Contact for late-night hostel emergencies or urgent room safety issues.',
      priorityOrder: 5,
    },
    {
      title: 'Student Grievance Redressal Cell',
      category: 'Student Grievance Cell',
      phone: '+91-90000-99120',
      email: 'grievance@campuscare.sample',
      location: 'Admin Block, Room 108',
      availability: 'Mon-Sat, 9 AM - 6 PM',
      instructions: 'Escalations regarding unresolved academic or administrative grievances.',
      priorityOrder: 6,
    },
  ]);

  console.log('[Seed] CampusCare demo data seeded successfully.');
  console.log('Demo Accounts (Sample Data):');
  console.log('  Student: student@campuscare.edu / Demo@1234');
  console.log('  Staff:   staff@campuscare.edu / Demo@1234');
  console.log('  Admin:   admin@campuscare.edu / Demo@1234');

  if (closeAfter) {
    await disconnectDB();
  }
}

// Run directly via `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].includes('seed.js');
if (isDirectRun) {
  seedDatabase({ closeAfter: true }).catch((err) => {
    console.error('[Seed Error]', err);
    process.exit(1);
  });
}
