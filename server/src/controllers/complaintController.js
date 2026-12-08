import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import ComplaintAssignment from '../models/ComplaintAssignment.js';
import Department from '../models/Department.js';
import Feedback from '../models/Feedback.js';
import SystemSettings from '../models/SystemSettings.js';
import User from '../models/User.js';
import {
  CATEGORY_DEPARTMENT_MAP,
  DEFAULT_SLA_HOURS,
  ROLES,
  SENSITIVE_CATEGORIES,
} from '../constants/domain.js';
import { canUserAccessComplaint, serializeComplaintForUser } from '../utils/privacy.js';
import { persistUploadedFiles } from '../services/uploadService.js';
import { createNotification, emitBroadcastEvent } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

async function generateTrackingId() {
  const year = new Date().getFullYear();
  const count = await Complaint.countDocuments();
  const rand = Math.floor(100 + Math.random() * 900);
  const seq = String(count + 1).padStart(4, '0');
  const candidate = `CC-${year}-${seq}-${rand}`;
  const exists = await Complaint.exists({ trackingId: candidate });
  return exists ? `CC-${year}-${Date.now().toString().slice(-6)}` : candidate;
}

export async function createComplaint(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      subcategory,
      department,
      building,
      floorRoom,
      locationText,
      priority,
      isAnonymous,
      coordinates,
    } = req.body;

    let deptDoc = null;
    if (department && /^[a-fA-F0-9]{24}$/.test(department)) {
      deptDoc = await Department.findById(department);
    } else {
      const mappedDeptName = CATEGORY_DEPARTMENT_MAP[category] || 'Student Welfare Office';
      deptDoc = await Department.findOne({ name: mappedDeptName });
      if (!deptDoc) {
        deptDoc = await Department.findOne();
      }
    }

    const isSensitive = SENSITIVE_CATEGORIES.includes(category);
    const settings = await SystemSettings.findOne({ key: 'default' });
    const slaHours =
      settings?.slaHoursByPriority?.[priority] ||
      DEFAULT_SLA_HOURS[priority] ||
      deptDoc?.defaultSlaHours ||
      48;

    const deadlineAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);
    const media = req.files?.length ? await persistUploadedFiles(req.files) : [];
    const trackingId = await generateTrackingId();

    const complaint = await Complaint.create({
      trackingId,
      title,
      description,
      category,
      subcategory,
      department: deptDoc?._id || null,
      building,
      floorRoom,
      locationText,
      coordinates: coordinates || { lat: null, lng: null },
      showOnPublicMap: !isSensitive && !isAnonymous,
      media,
      priority,
      status: 'Submitted',
      isAnonymous: Boolean(isAnonymous),
      isSensitive,
      reporter: req.user._id,
      deadlineAt,
    });

    await ComplaintHistory.create({
      complaint: complaint._id,
      action: 'SUBMITTED',
      fromStatus: '',
      toStatus: 'Submitted',
      note: isAnonymous
        ? 'Complaint submitted anonymously.'
        : 'Complaint submitted by student.',
      actor: req.user._id,
      actorRole: req.user.role,
      actorLabel: isAnonymous ? 'Anonymous Student' : req.user.fullName,
    });

    // Notify reporter
    await createNotification({
      userId: req.user._id,
      type: 'COMPLAINT_SUBMITTED',
      title: `Complaint Submitted: ${trackingId}`,
      message: `Your complaint "${title}" has been registered and assigned SLA deadline ${deadlineAt.toLocaleString()}.`,
      link: `/complaints/${complaint._id}`,
      metadata: { trackingId, complaintId: complaint._id },
    });

    // Notify department staff (if not sensitive) & admins
    const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id');
    for (const admin of admins) {
      await createNotification({
        userId: admin._id,
        type: 'COMPLAINT_SUBMITTED',
        title: `New ${priority} Complaint: ${trackingId}`,
        message: `[${category}] ${title}`,
        link: `/complaints/${complaint._id}`,
      });
    }

    if (deptDoc && !isSensitive) {
      const deptStaff = await User.find({
        role: ROLES.STAFF,
        department: deptDoc._id,
        isActive: true,
        isApproved: true,
      }).select('_id');
      for (const staff of deptStaff) {
        await createNotification({
          userId: staff._id,
          type: 'COMPLAINT_SUBMITTED',
          title: `New Department Complaint: ${trackingId}`,
          message: `[${category}] ${title} (${building || 'Campus'})`,
          link: `/complaints/${complaint._id}`,
        });
      }
    }

    if (complaint.showOnPublicMap && complaint.coordinates?.lat) {
      emitBroadcastEvent('map:issue_added', {
        _id: complaint._id,
        trackingId: complaint.trackingId,
        category: complaint.category,
        status: complaint.status,
      });
    }

    const populated = await Complaint.findById(complaint._id)
      .populate('department', 'name code')
      .populate('reporter', 'fullName studentId departmentName');

    res.status(201).json({
      message: 'Complaint submitted successfully.',
      complaint: serializeComplaintForUser(populated, req.user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getComplaints(req, res, next) {
  try {
    const {
      status,
      category,
      priority,
      department,
      overdue,
      search,
      assignedToMe,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (req.user.role === ROLES.STUDENT) {
      filter.$or = [{ reporter: req.user._id }, { supporters: req.user._id }];
    } else if (req.user.role === ROLES.STAFF) {
      if (assignedToMe === 'true') {
        filter.assignedStaff = req.user._id;
      } else {
        const staffConditions = [{ assignedStaff: req.user._id }];
        if (req.user.department) {
          staffConditions.push({
            department: req.user.department._id || req.user.department,
            ...(req.user.permissions?.canViewSensitiveComplaints ? {} : { isSensitive: false }),
          });
        }
        filter.$or = staffConditions;
      }
    }

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (department && req.user.role === ROLES.ADMIN) filter.department = department;
    if (overdue === 'true') filter.isOverdue = true;

    if (search) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { trackingId: rx },
            { title: rx },
            { description: rx },
            { building: rx },
            { locationText: rx },
          ],
        },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Complaint.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('department', 'name code')
        .populate('assignedStaff', 'fullName designation email')
        .populate('reporter', 'fullName studentId departmentName email'),
      Complaint.countDocuments(filter),
    ]);

    const serialized = items.map((item) => serializeComplaintForUser(item, req.user));

    res.json({
      complaints: serialized,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getComplaintById(req, res, next) {
  try {
    const { id } = req.params;
    const query = /^[a-fA-F0-9]{24}$/.test(id)
      ? { _id: id }
      : { trackingId: id.trim().toUpperCase() };

    const complaint = await Complaint.findOne(query)
      .populate('department', 'name code contactEmail')
      .populate('assignedStaff', 'fullName designation email phoneNumber')
      .populate('reporter', 'fullName studentId departmentName course semester email phoneNumber');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (!canUserAccessComplaint(complaint, req.user)) {
      return res.status(403).json({ message: 'You do not have permission to view this complaint.' });
    }

    const historyFilter = { complaint: complaint._id };
    if (req.user.role === ROLES.STUDENT) {
      historyFilter.isInternal = false;
    }

    const [history, feedback] = await Promise.all([
      ComplaintHistory.find(historyFilter).sort({ createdAt: 1 }),
      Feedback.find({ complaint: complaint._id }).sort({ createdAt: -1 }),
    ]);

    res.json({
      complaint: serializeComplaintForUser(complaint, req.user),
      history,
      feedback,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaintStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, note, isInternal, estimatedResolutionAt, rejectionReason } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }
    if (!canUserAccessComplaint(complaint, req.user)) {
      return res.status(403).json({ message: 'Not authorized to update this complaint.' });
    }

    const prevStatus = complaint.status;
    complaint.status = status;

    if (estimatedResolutionAt !== undefined) {
      complaint.estimatedResolutionAt = estimatedResolutionAt ? new Date(estimatedResolutionAt) : null;
    }
    if (status === 'Rejected' && rejectionReason) {
      complaint.rejectionReason = rejectionReason;
    }
    if (status === 'Resolved') {
      complaint.resolvedAt = new Date();
      complaint.isOverdue = false;
      if (note && !isInternal) {
        complaint.resolutionNotes = note;
      }
    }

    const proofFiles = req.files?.length ? await persistUploadedFiles(req.files) : [];
    if (proofFiles.length) {
      complaint.resolutionProof.push(...proofFiles);
    }

    await complaint.save();

    await ComplaintHistory.create({
      complaint: complaint._id,
      action: `STATUS_${status.toUpperCase().replace(/\s+/g, '_')}`,
      fromStatus: prevStatus,
      toStatus: status,
      note: note || rejectionReason || `Status updated to ${status}.`,
      isInternal: Boolean(isInternal),
      actor: req.user._id,
      actorRole: req.user.role,
      actorLabel: `${req.user.fullName} (${req.user.role})`,
      attachments: proofFiles,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'COMPLAINT_STATUS_UPDATED',
      entityType: 'Complaint',
      entityId: complaint._id,
      details: { trackingId: complaint.trackingId, fromStatus: prevStatus, toStatus: status },
      req,
    });

    if (!isInternal) {
      const notifType =
        status === 'Resolved'
          ? 'COMPLAINT_RESOLVED'
          : status === 'Rejected'
            ? 'COMPLAINT_REJECTED'
            : 'COMPLAINT_STATUS_UPDATED';

      const recipients = [complaint.reporter, ...(complaint.supporters || [])];
      const uniqueIds = [...new Set(recipients.map((r) => String(r)))];
      for (const uid of uniqueIds) {
        await createNotification({
          userId: uid,
          type: notifType,
          title: `Complaint ${status}: ${complaint.trackingId}`,
          message: note || `Your complaint "${complaint.title}" status is now ${status}.`,
          link: `/complaints/${complaint._id}`,
          metadata: { complaintId: complaint._id, status },
        });
      }
    }

    const updated = await Complaint.findById(complaint._id)
      .populate('department', 'name code')
      .populate('assignedStaff', 'fullName designation email')
      .populate('reporter', 'fullName studentId departmentName email');

    res.json({
      message: `Complaint status updated to ${status}.`,
      complaint: serializeComplaintForUser(updated, req.user),
    });
  } catch (err) {
    next(err);
  }
}

export async function assignComplaint(req, res, next) {
  try {
    const { id } = req.params;
    const { staffId, departmentId, priority, hideAssignedStaffFromStudent, note } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    // Staff can only self-accept unassigned/department complaints
    if (req.user.role === ROLES.STAFF) {
      if (!canUserAccessComplaint(complaint, req.user)) {
        return res.status(403).json({ message: 'Not authorized to assign this complaint.' });
      }
      if (staffId && String(staffId) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Staff can only accept tasks for themselves.' });
      }
    }

    const targetStaffId = staffId || (req.user.role === ROLES.STAFF ? req.user._id : null);
    let targetStaff = null;
    if (targetStaffId) {
      targetStaff = await User.findById(targetStaffId);
      if (!targetStaff || targetStaff.role !== ROLES.STAFF) {
        return res.status(400).json({ message: 'Selected assignee must be a valid staff member.' });
      }
    }

    const prevStatus = complaint.status;
    if (departmentId) complaint.department = departmentId;
    if (targetStaff) complaint.assignedStaff = targetStaff._id;
    if (priority) complaint.priority = priority;
    if (hideAssignedStaffFromStudent !== undefined) {
      complaint.hideAssignedStaffFromStudent = hideAssignedStaffFromStudent;
    }
    if (['Submitted', 'Pending', 'Under Review'].includes(complaint.status) && targetStaff) {
      complaint.status = 'Assigned';
    }

    await complaint.save();

    if (targetStaff) {
      await ComplaintAssignment.create({
        complaint: complaint._id,
        department: complaint.department,
        staff: targetStaff._id,
        assignedBy: req.user._id,
        status: String(targetStaff._id) === String(req.user._id) ? 'accepted' : 'assigned',
        notes: note || '',
        acceptedAt: String(targetStaff._id) === String(req.user._id) ? new Date() : null,
      });

      await createNotification({
        userId: targetStaff._id,
        type: 'COMPLAINT_ASSIGNED',
        title: `Task Assigned: ${complaint.trackingId}`,
        message: `You have been assigned complaint "${complaint.title}".`,
        link: `/complaints/${complaint._id}`,
      });
    }

    await ComplaintHistory.create({
      complaint: complaint._id,
      action: 'ASSIGNED',
      fromStatus: prevStatus,
      toStatus: complaint.status,
      note: note || (targetStaff ? `Assigned to ${targetStaff.fullName}.` : 'Department/priority updated.'),
      actor: req.user._id,
      actorRole: req.user.role,
      actorLabel: req.user.fullName,
    });

    await createNotification({
      userId: complaint.reporter,
      type: 'COMPLAINT_ASSIGNED',
      title: `Complaint Assigned: ${complaint.trackingId}`,
      message: `Your complaint "${complaint.title}" has been assigned to the concerned team.`,
      link: `/complaints/${complaint._id}`,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'COMPLAINT_ASSIGNED',
      entityType: 'Complaint',
      entityId: complaint._id,
      details: { staffId: targetStaff?._id, departmentId, priority },
      req,
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('department', 'name code')
      .populate('assignedStaff', 'fullName designation email')
      .populate('reporter', 'fullName studentId departmentName email');

    res.json({
      message: 'Complaint assignment updated.',
      complaint: serializeComplaintForUser(updated, req.user),
    });
  } catch (err) {
    next(err);
  }
}

export async function addComplaintNote(req, res, next) {
  try {
    const { id } = req.params;
    const { note, isInternal = false } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ message: 'Message or note text is required.' });
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }
    if (!canUserAccessComplaint(complaint, req.user)) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    const internalFlag = req.user.role === ROLES.STUDENT ? false : Boolean(isInternal);
    const attachments = req.files?.length ? await persistUploadedFiles(req.files) : [];

    const entry = await ComplaintHistory.create({
      complaint: complaint._id,
      action: internalFlag ? 'INTERNAL_NOTE' : 'COMMENT',
      fromStatus: complaint.status,
      toStatus: complaint.status,
      note: note.trim(),
      isInternal: internalFlag,
      actor: req.user._id,
      actorRole: req.user.role,
      actorLabel:
        complaint.isAnonymous && req.user.role === ROLES.STUDENT
          ? 'Anonymous Student'
          : `${req.user.fullName} (${req.user.role})`,
      attachments,
    });

    if (!internalFlag) {
      if (req.user.role === ROLES.STUDENT && complaint.assignedStaff) {
        await createNotification({
          userId: complaint.assignedStaff,
          type: 'NEW_STAFF_MESSAGE',
          title: `Student Reply on ${complaint.trackingId}`,
          message: note.trim().slice(0, 140),
          link: `/complaints/${complaint._id}`,
        });
      } else if (req.user.role !== ROLES.STUDENT) {
        await createNotification({
          userId: complaint.reporter,
          type: 'NEW_STAFF_MESSAGE',
          title: `New Staff Message on ${complaint.trackingId}`,
          message: note.trim().slice(0, 140),
          link: `/complaints/${complaint._id}`,
        });
      }
    }

    res.status(201).json({ message: 'Added to complaint timeline.', entry });
  } catch (err) {
    next(err);
  }
}

export async function reopenComplaint(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const complaint = await Complaint.findById(id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }
    if (String(complaint.reporter) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ message: 'Only the complaint reporter or an admin can reopen this complaint.' });
    }
    if (!['Resolved', 'Rejected'].includes(complaint.status)) {
      return res.status(400).json({ message: 'Only resolved or rejected complaints can be reopened.' });
    }

    const prevStatus = complaint.status;
    complaint.status = 'Reopened';
    complaint.reopenCount += 1;
    complaint.resolutionCycle += 1;
    complaint.deadlineAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    complaint.isOverdue = false;
    await complaint.save();

    await ComplaintHistory.create({
      complaint: complaint._id,
      action: 'REOPENED',
      fromStatus: prevStatus,
      toStatus: 'Reopened',
      note: reason || 'Student reported that the issue remains unresolved and reopened the complaint.',
      actor: req.user._id,
      actorRole: req.user.role,
      actorLabel: complaint.isAnonymous ? 'Anonymous Student' : req.user.fullName,
    });

    if (complaint.assignedStaff) {
      await createNotification({
        userId: complaint.assignedStaff,
        type: 'COMPLAINT_STATUS_UPDATED',
        title: `Complaint Reopened: ${complaint.trackingId}`,
        message: reason || `Complaint "${complaint.title}" has been reopened by the student.`,
        link: `/complaints/${complaint._id}`,
      });
    }

    res.json({
      message: 'Complaint reopened successfully.',
      complaint: serializeComplaintForUser(complaint, req.user),
    });
  } catch (err) {
    next(err);
  }
}

export async function submitFeedback(req, res, next) {
  try {
    const { id } = req.params;
    const complaint = await Complaint.findById(id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }
    if (String(complaint.reporter) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the student who submitted this complaint can submit feedback.' });
    }
    if (complaint.status !== 'Resolved') {
      return res.status(400).json({ message: 'Feedback can only be submitted after a complaint is resolved.' });
    }

    const existing = await Feedback.findOne({
      complaint: complaint._id,
      resolutionCycle: complaint.resolutionCycle,
    });
    if (existing) {
      return res.status(409).json({
        message: 'Feedback has already been submitted for this resolution cycle.',
      });
    }

    const feedback = await Feedback.create({
      complaint: complaint._id,
      student: req.user._id,
      resolutionCycle: complaint.resolutionCycle,
      ...req.body,
    });

    res.status(201).json({
      message: 'Thank you for your resolution feedback!',
      feedback,
    });
  } catch (err) {
    next(err);
  }
}

export async function supportDuplicateComplaint(req, res, next) {
  try {
    const { id } = req.params;
    const complaint = await Complaint.findById(id);
    if (!complaint || complaint.isSensitive || complaint.isAnonymous) {
      return res.status(404).json({ message: 'Publicly joinable complaint not found.' });
    }

    const userId = String(req.user._id);
    if (String(complaint.reporter) === userId) {
      return res.status(400).json({ message: 'You are already the primary reporter of this complaint.' });
    }
    const alreadySupported = (complaint.supporters || []).some((s) => String(s) === userId);
    if (!alreadySupported) {
      complaint.supporters.push(req.user._id);
      await complaint.save();
      await ComplaintHistory.create({
        complaint: complaint._id,
        action: 'SUPPORTER_JOINED',
        fromStatus: complaint.status,
        toStatus: complaint.status,
        note: 'Another student confirmed experiencing the same issue and joined this complaint.',
        actor: req.user._id,
        actorRole: req.user.role,
        actorLabel: req.user.fullName,
      });
    }

    res.json({
      message: 'You have been added to this complaint and will receive status updates.',
      supportersCount: complaint.supporters.length,
      complaintId: complaint._id,
      trackingId: complaint.trackingId,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMapComplaints(req, res, next) {
  try {
    const { category, status } = req.query;
    const filter = {
      showOnPublicMap: true,
      isSensitive: false,
      isAnonymous: false,
      'coordinates.lat': { $ne: null },
      'coordinates.lng': { $ne: null },
    };
    if (category) filter.category = category;
    if (status) filter.status = status;

    const complaints = await Complaint.find(filter)
      .select('trackingId title description category status priority building floorRoom locationText coordinates createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ issues: complaints });
  } catch (err) {
    next(err);
  }
}
