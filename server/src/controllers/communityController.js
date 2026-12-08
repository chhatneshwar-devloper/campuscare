import LostFoundItem from '../models/LostFoundItem.js';
import Announcement from '../models/Announcement.js';
import Timetable from '../models/Timetable.js';
import EmergencyContact from '../models/EmergencyContact.js';
import User from '../models/User.js';
import { ROLES } from '../constants/domain.js';
import { persistUploadedFiles } from '../services/uploadService.js';
import { createNotification, emitBroadcastEvent } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

// ================= LOST & FOUND =================
export async function getLostFoundItems(req, res, next) {
  try {
    const { type, category, location, status, search, includeHidden } = req.query;
    const filter = {};
    if (req.user.role !== ROLES.ADMIN || includeHidden !== 'true') {
      filter.moderationStatus = 'approved';
    }
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (location) filter.location = new RegExp(location.trim(), 'i');
    if (search) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ itemName: rx }, { description: rx }, { location: rx }];
    }

    const items = await LostFoundItem.find(filter)
      .populate('postedBy', 'fullName departmentName')
      .populate('claims.claimant', 'fullName studentId')
      .sort({ createdAt: -1 });

    // Protect personal contact details — never return email/phone directly on public Lost & Found feed
    const sanitized = items.map((item) => {
      const obj = item.toObject();
      const isOwner = String(obj.postedBy?._id || obj.postedBy) === String(req.user._id);
      if (!isOwner && req.user.role !== ROLES.ADMIN) {
        obj.claims = obj.claims.filter(
          (c) => String(c.claimant?._id || c.claimant) === String(req.user._id)
        );
      }
      return obj;
    });

    res.json({ items: sanitized });
  } catch (err) {
    next(err);
  }
}

export async function createLostFoundItem(req, res, next) {
  try {
    const { type, itemName, description, category, location, itemDate, contactMethod } = req.body;
    const files = req.file ? await persistUploadedFiles([req.file]) : [];

    const item = await LostFoundItem.create({
      type,
      itemName,
      description,
      category,
      location,
      itemDate: itemDate ? new Date(itemDate) : new Date(),
      imageUrl: files[0]?.url || '',
      contactMethod: contactMethod || 'Platform Relay',
      postedBy: req.user._id,
    });

    // Check for potential complementary match (lost <-> found)
    const oppositeType = type === 'lost' ? 'found' : 'lost';
    const rx = new RegExp(itemName.split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const potentialMatches = await LostFoundItem.find({
      type: oppositeType,
      status: 'Open',
      moderationStatus: 'approved',
      category,
      $or: [{ itemName: rx }, { description: rx }],
    }).limit(3);

    for (const match of potentialMatches) {
      await createNotification({
        userId: match.postedBy,
        type: 'LOST_FOUND_MATCH',
        title: `Possible Lost & Found Match: ${itemName}`,
        message: `A new ${type} report "${itemName}" near ${location} may match your ${oppositeType} item "${match.itemName}".`,
        link: '/lost-found',
      });
    }

    res.status(201).json({ message: 'Item posted successfully.', item });
  } catch (err) {
    next(err);
  }
}

export async function submitLostFoundClaim(req, res, next) {
  try {
    const { message, verificationDetail } = req.body;
    const item = await LostFoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found.' });
    if (item.status === 'Returned') {
      return res.status(400).json({ message: 'This item has already been returned.' });
    }

    item.claims.push({
      claimant: req.user._id,
      message,
      verificationDetail,
      status: 'pending',
    });
    await item.save();

    await createNotification({
      userId: item.postedBy,
      type: 'LOST_FOUND_MATCH',
      title: `New Claim Request for "${item.itemName}"`,
      message: `${req.user.fullName} submitted a claim verification request.`,
      link: '/lost-found',
    });

    res.status(201).json({ message: 'Claim request submitted for verification.', item });
  } catch (err) {
    next(err);
  }
}

export async function updateLostFoundStatusOrClaim(req, res, next) {
  try {
    const { status, moderationStatus, claimId, claimAction } = req.body;
    const item = await LostFoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found.' });

    const isOwner = String(item.postedBy) === String(req.user._id);
    if (!isOwner && req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ message: 'Not authorized to update this post.' });
    }

    if (status) item.status = status;
    if (moderationStatus && req.user.role === ROLES.ADMIN) {
      item.moderationStatus = moderationStatus;
    }

    if (claimId && claimAction) {
      const claim = item.claims.id(claimId);
      if (claim) {
        claim.status = claimAction;
        claim.reviewedBy = req.user._id;
        if (claimAction === 'approved') {
          item.status = 'Claimed';
          await createNotification({
            userId: claim.claimant,
            type: 'LOST_FOUND_MATCH',
            title: `Claim Approved: ${item.itemName}`,
            message: `Your claim for "${item.itemName}" was verified. Coordinate pickup via ${item.contactMethod}.`,
            link: '/lost-found',
          });
        }
      }
    }

    await item.save();
    res.json({ message: 'Item updated.', item });
  } catch (err) {
    next(err);
  }
}

// ================= ANNOUNCEMENTS =================
export async function getAnnouncements(req, res, next) {
  try {
    const now = new Date();
    const { category, includeExpired } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (includeExpired !== 'true' && req.user.role !== ROLES.ADMIN) {
      filter.$or = [{ expiryDate: null }, { expiryDate: { $gte: now } }];
    }

    const all = await Announcement.find(filter)
      .populate('createdBy', 'fullName role')
      .sort({ isPinned: -1, publishDate: -1 });

    // Filter by student's target audience if student
    const filtered =
      req.user.role === ROLES.STUDENT
        ? all.filter((ann) => {
            const ta = ann.targetAudience || {};
            const deptOk =
              !ta.departments?.length ||
              ta.departments.includes(req.user.departmentName) ||
              ta.departments.includes('All');
            const courseOk =
              !ta.courses?.length || ta.courses.includes(req.user.course) || ta.courses.includes('All');
            const semOk =
              !ta.semesters?.length ||
              ta.semesters.includes(req.user.semester) ||
              ta.semesters.includes('All');
            return deptOk && courseOk && semOk;
          })
        : all;

    res.json({ announcements: filtered });
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncement(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      priority,
      expiryDate,
      isPinned,
      targetAudience,
    } = req.body;

    const files = req.file ? await persistUploadedFiles([req.file]) : [];
    let parsedAudience = targetAudience;
    if (typeof targetAudience === 'string') {
      try {
        parsedAudience = JSON.parse(targetAudience);
      } catch {
        parsedAudience = {};
      }
    }

    const announcement = await Announcement.create({
      title,
      description,
      category: category || 'College Notice',
      priority: priority || 'Normal',
      attachmentUrl: files[0]?.url || '',
      attachmentName: files[0]?.originalName || '',
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      isPinned: isPinned === true || isPinned === 'true',
      targetAudience: parsedAudience || {},
      createdBy: req.user._id,
    });

    const users = await User.find({ isActive: true }).select('_id');
    for (const u of users.slice(0, 100)) {
      await createNotification({
        userId: u._id,
        type: 'NEW_ANNOUNCEMENT',
        title: `Announcement: ${title}`,
        message: description.slice(0, 140),
        link: '/announcements',
        sendEmailFlag: priority === 'Urgent',
      });
    }

    emitBroadcastEvent('announcement:new', announcement);
    await recordAuditLog({
      actor: req.user,
      action: 'ANNOUNCEMENT_CREATED',
      entityType: 'Announcement',
      entityId: announcement._id,
      req,
    });

    res.status(201).json({ message: 'Announcement published.', announcement });
  } catch (err) {
    next(err);
  }
}

export async function deleteAnnouncement(req, res, next) {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ message: 'Announcement deleted.' });
  } catch (err) {
    next(err);
  }
}

// ================= TIMETABLES =================
export async function getTimetables(req, res, next) {
  try {
    const { course, semester, section, day } = req.query;
    const filter = { isActive: true };

    if (req.user.role === ROLES.STUDENT) {
      filter.course = course || req.user.course;
      filter.semester = semester || req.user.semester;
      filter.section = section || req.user.section || 'A';
    } else {
      if (course) filter.course = course;
      if (semester) filter.semester = semester;
      if (section) filter.section = section;
    }
    if (day) filter.day = day;

    const entries = await Timetable.find(filter).sort({ day: 1, startTime: 1 });
    res.json({ entries });
  } catch (err) {
    next(err);
  }
}

export async function createTimetableEntry(req, res, next) {
  try {
    const entry = await Timetable.create(req.body);
    res.status(201).json({ message: 'Timetable entry added.', entry });
  } catch (err) {
    next(err);
  }
}

export async function deleteTimetableEntry(req, res, next) {
  try {
    await Timetable.findByIdAndDelete(req.params.id);
    res.json({ message: 'Timetable entry deleted.' });
  } catch (err) {
    next(err);
  }
}

// ================= EMERGENCY CONTACTS =================
export async function getEmergencyContacts(_req, res, next) {
  try {
    const contacts = await EmergencyContact.find({ isActive: true }).sort({ priorityOrder: 1 });
    res.json({
      contacts,
      disclaimer:
        'CampusCare Emergency Help provides verified campus contact numbers. It is NOT a replacement for national emergency services (Dial 112 / 100 / 102 / 108 in immediate life-threatening emergencies).',
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertEmergencyContact(req, res, next) {
  try {
    const { id } = req.params;
    const contact = id
      ? await EmergencyContact.findByIdAndUpdate(id, req.body, { new: true })
      : await EmergencyContact.create(req.body);

    await recordAuditLog({
      actor: req.user,
      action: id ? 'EMERGENCY_CONTACT_UPDATED' : 'EMERGENCY_CONTACT_CREATED',
      entityType: 'EmergencyContact',
      entityId: contact._id,
      req,
    });
    res.status(id ? 200 : 201).json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function deleteEmergencyContact(req, res, next) {
  try {
    await EmergencyContact.findByIdAndDelete(req.params.id);
    res.json({ message: 'Emergency contact removed.' });
  } catch (err) {
    next(err);
  }
}
