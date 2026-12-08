import LibraryBook from '../models/LibraryBook.js';
import Hostel from '../models/Hostel.js';
import HostelRoom from '../models/HostelRoom.js';
import MessMenu from '../models/MessMenu.js';
import MessFeedback from '../models/MessFeedback.js';
import BusRoute from '../models/BusRoute.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Department from '../models/Department.js';
import { DEFAULT_SLA_HOURS, ROLES } from '../constants/domain.js';
import { persistUploadedFiles } from '../services/uploadService.js';
import { createNotification } from '../services/notificationService.js';

// ================= LIBRARY SERVICES =================
export async function getLibraryBooks(req, res, next) {
  try {
    const { search, category, availableOnly } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (availableOnly === 'true') filter.availableCopies = { $gt: 0 };
    if (search) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { author: rx }, { isbn: rx }, { category: rx }];
    }

    const books = await LibraryBook.find(filter)
      .populate('issuedRecords.student', 'fullName studentId email')
      .sort({ title: 1 });

    // Only expose a student's own issued records to students
    const serialized = books.map((b) => {
      const obj = b.toObject();
      if (req.user.role === ROLES.STUDENT) {
        obj.issuedRecords = obj.issuedRecords.filter(
          (rec) => String(rec.student?._id || rec.student) === String(req.user._id)
        );
      }
      return obj;
    });

    res.json({ books: serialized });
  } catch (err) {
    next(err);
  }
}

export async function createOrUpdateBook(req, res, next) {
  try {
    const { id } = req.params;
    const book = id
      ? await LibraryBook.findByIdAndUpdate(id, req.body, { new: true })
      : await LibraryBook.create(req.body);
    res.status(id ? 200 : 201).json({ book });
  } catch (err) {
    next(err);
  }
}

export async function issueOrReturnBook(req, res, next) {
  try {
    const { action, studentId, dueDate, recordId } = req.body;
    const book = await LibraryBook.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });

    if (action === 'issue') {
      if (book.availableCopies < 1) {
        return res.status(400).json({ message: 'No copies available to issue.' });
      }
      book.issuedRecords.push({
        student: studentId,
        issuedAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        status: 'issued',
      });
      book.availableCopies -= 1;
    } else if (action === 'return') {
      const rec = book.issuedRecords.id(recordId);
      if (!rec || rec.status === 'returned') {
        return res.status(400).json({ message: 'Active issue record not found.' });
      }
      rec.status = 'returned';
      rec.returnedAt = new Date();
      book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
    }

    await book.save();
    res.json({ message: `Book ${action}ed successfully.`, book });
  } catch (err) {
    next(err);
  }
}

// ================= HOSTEL SERVICES =================
export async function getHostelInfo(req, res, next) {
  try {
    if (req.user.role === ROLES.STUDENT) {
      if (!req.user.assignedHostel) {
        return res.json({
          hostel: null,
          room: null,
          message: 'No hostel assigned to your student profile.',
        });
      }
      const hostel = await Hostel.findById(req.user.assignedHostel);
      const room = req.user.assignedRoom
        ? await HostelRoom.findById(req.user.assignedRoom).populate('occupants', 'fullName studentId')
        : null;
      return res.json({ hostel, room });
    }

    const [hostels, rooms] = await Promise.all([
      Hostel.find().sort({ name: 1 }),
      HostelRoom.find().populate('hostel', 'name code').populate('occupants', 'fullName studentId'),
    ]);
    res.json({ hostels, rooms });
  } catch (err) {
    next(err);
  }
}

export async function createHostel(req, res, next) {
  try {
    const hostel = await Hostel.create(req.body);
    res.status(201).json({ hostel });
  } catch (err) {
    next(err);
  }
}

export async function createHostelRoom(req, res, next) {
  try {
    const room = await HostelRoom.create(req.body);
    res.status(201).json({ room });
  } catch (err) {
    next(err);
  }
}

// ================= MESS MENU & FEEDBACK =================
export async function getMessData(_req, res, next) {
  try {
    const [menus, recentFeedback, agg] = await Promise.all([
      MessMenu.find().sort({ day: 1, mealType: 1 }),
      MessFeedback.find().populate('student', 'fullName').sort({ createdAt: -1 }).limit(25),
      MessFeedback.aggregate([
        {
          $group: {
            _id: '$mealType',
            avgQuality: { $avg: '$foodQualityRating' },
            avgHygiene: { $avg: '$hygieneRating' },
            avgTaste: { $avg: '$tasteRating' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    res.json({ menus, recentFeedback, analytics: agg });
  } catch (err) {
    next(err);
  }
}

export async function upsertMessMenu(req, res, next) {
  try {
    const { day, mealType, items, timings, specialNote, hostel } = req.body;
    const menu = await MessMenu.findOneAndUpdate(
      { day, mealType },
      { day, mealType, items, timings, specialNote, hostel: hostel || null },
      { new: true, upsert: true }
    );
    res.json({ message: 'Mess menu updated.', menu });
  } catch (err) {
    next(err);
  }
}

export async function submitMessFeedback(req, res, next) {
  try {
    const feedback = await MessFeedback.create({
      ...req.body,
      student: req.user._id,
      hostel: req.user.assignedHostel || null,
    });
    res.status(201).json({ message: 'Mess feedback recorded. Thank you!', feedback });
  } catch (err) {
    next(err);
  }
}

// ================= BUS & TRANSPORT SERVICES =================
export async function getBusRoutes(_req, res, next) {
  try {
    const routes = await BusRoute.find({ isActive: true }).sort({ busNumber: 1 });
    res.json({
      routes,
      trackingNotice:
        'Showing verified campus bus routes and scheduled stop timings managed by Campus Transport Cell. Live GPS telemetry is not enabled.',
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertBusRoute(req, res, next) {
  try {
    const { id } = req.params;
    const route = id
      ? await BusRoute.findByIdAndUpdate(id, req.body, { new: true })
      : await BusRoute.create(req.body);
    res.status(id ? 200 : 201).json({ route });
  } catch (err) {
    next(err);
  }
}

export async function deleteBusRoute(req, res, next) {
  try {
    await BusRoute.findByIdAndDelete(req.params.id);
    res.json({ message: 'Bus route removed.' });
  } catch (err) {
    next(err);
  }
}

// ================= MAINTENANCE REQUESTS =================
export async function getMaintenanceRequests(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === ROLES.STUDENT) {
      filter.student = req.user._id;
    } else if (req.user.role === ROLES.STAFF) {
      filter.$or = [{ assignedStaff: req.user._id }, { status: 'Submitted' }];
    }

    const requests = await MaintenanceRequest.find(filter)
      .populate('student', 'fullName studentId')
      .populate('assignedStaff', 'fullName designation')
      .populate('linkedComplaint', 'trackingId status')
      .sort({ createdAt: -1 });

    res.json({ requests });
  } catch (err) {
    next(err);
  }
}

export async function createMaintenanceRequest(req, res, next) {
  try {
    const {
      equipmentType,
      title,
      description,
      building,
      floorRoom,
      priority,
      syncWithComplaintSystem = true,
    } = req.body;

    const images = req.files?.length ? await persistUploadedFiles(req.files) : [];
    const count = await MaintenanceRequest.countDocuments();
    const requestCode = `MNT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    let linkedComplaint = null;
    if (syncWithComplaintSystem) {
      const dept = await Department.findOne({ name: 'Facilities & Maintenance' });
      const slaHours = DEFAULT_SLA_HOURS[priority] || 48;
      linkedComplaint = await Complaint.create({
        trackingId: `CC-${new Date().getFullYear()}-M${String(count + 1).padStart(3, '0')}-${Math.floor(100 + Math.random() * 900)}`,
        title: `[Maintenance] ${title}`,
        description: `Equipment: ${equipmentType}\n${description}`,
        category: 'Maintenance Requests',
        subcategory: equipmentType,
        department: dept?._id || null,
        building,
        floorRoom,
        media: images,
        priority,
        status: 'Submitted',
        reporter: req.user._id,
        deadlineAt: new Date(Date.now() + slaHours * 60 * 60 * 1000),
        sourceModule: 'maintenance',
      });

      await ComplaintHistory.create({
        complaint: linkedComplaint._id,
        action: 'SUBMITTED',
        toStatus: 'Submitted',
        note: `Created via Maintenance Request (${requestCode}).`,
        actor: req.user._id,
        actorRole: req.user.role,
        actorLabel: req.user.fullName,
      });
    }

    const request = await MaintenanceRequest.create({
      requestCode,
      student: req.user._id,
      equipmentType,
      title,
      description,
      building,
      floorRoom,
      priority,
      images,
      linkedComplaint: linkedComplaint?._id || null,
    });

    res.status(201).json({
      message: 'Maintenance request submitted.',
      request,
      linkedTrackingId: linkedComplaint?.trackingId || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMaintenanceRequest(req, res, next) {
  try {
    const { status, assignedStaff, resolutionNotes } = req.body;
    const request = await MaintenanceRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Maintenance request not found.' });

    if (status) request.status = status;
    if (assignedStaff) request.assignedStaff = assignedStaff;
    if (resolutionNotes !== undefined) request.resolutionNotes = resolutionNotes;

    const proof = req.files?.length ? await persistUploadedFiles(req.files) : [];
    if (proof.length) request.resolutionProof.push(...proof);

    await request.save();

    if (request.linkedComplaint && status) {
      await Complaint.findByIdAndUpdate(request.linkedComplaint, {
        status,
        ...(assignedStaff ? { assignedStaff } : {}),
        ...(status === 'Resolved' ? { resolvedAt: new Date(), resolutionNotes } : {}),
      });
    }

    await createNotification({
      userId: request.student,
      type: 'COMPLAINT_STATUS_UPDATED',
      title: `Maintenance ${request.requestCode}: ${request.status}`,
      message: resolutionNotes || `Your maintenance request "${request.title}" is now ${request.status}.`,
      link: '/maintenance',
    });

    res.json({ message: 'Maintenance request updated.', request });
  } catch (err) {
    next(err);
  }
}
