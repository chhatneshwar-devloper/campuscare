import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Complaint from '../models/Complaint.js';
import Feedback from '../models/Feedback.js';
import CampusLocation from '../models/CampusLocation.js';
import AuditLog from '../models/AuditLog.js';
import SystemSettings from '../models/SystemSettings.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/domain.js';
import { recordAuditLog } from '../services/auditService.js';
import { processDeadlinesAndEscalations } from '../services/deadlineService.js';

export async function getAdminAnalytics(_req, res, next) {
  try {
    const [
      totalStudents,
      totalStaff,
      totalComplaints,
      pendingComplaints,
      inProgressComplaints,
      resolvedComplaints,
      rejectedComplaints,
      overdueComplaints,
      escalatedComplaints,
      resolvedDocs,
      categoryStats,
      departmentStats,
      monthlyStats,
      feedbackAgg,
    ] = await Promise.all([
      User.countDocuments({ role: ROLES.STUDENT }),
      User.countDocuments({ role: ROLES.STAFF }),
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: { $in: ['Submitted', 'Pending', 'Under Review'] } }),
      Complaint.countDocuments({ status: { $in: ['Assigned', 'In Progress', 'Reopened'] } }),
      Complaint.countDocuments({ status: 'Resolved' }),
      Complaint.countDocuments({ status: 'Rejected' }),
      Complaint.countDocuments({ isOverdue: true, status: { $ne: 'Resolved' } }),
      Complaint.countDocuments({ status: 'Escalated' }),
      Complaint.find({ status: 'Resolved', resolvedAt: { $ne: null } }).select('createdAt resolvedAt'),
      Complaint.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Complaint.aggregate([
        {
          $lookup: {
            from: 'departments',
            localField: 'department',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$dept.name', 'Unassigned'] },
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Complaint.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Feedback.aggregate([
        {
          $group: {
            _id: null,
            avgOverall: { $avg: '$overallRating' },
            avgQuality: { $avg: '$resolutionQuality' },
            avgBehaviour: { $avg: '$staffBehaviour' },
            avgTime: { $avg: '$timeSatisfaction' },
            totalFeedback: { $sum: 1 },
            solvedCount: { $sum: { $cond: ['$wasSolved', 1, 0] } },
          },
        },
      ]),
    ]);

    let avgResolutionHours = 0;
    if (resolvedDocs.length > 0) {
      const totalHours = resolvedDocs.reduce((acc, doc) => {
        const diffMs = new Date(doc.resolvedAt).getTime() - new Date(doc.createdAt).getTime();
        return acc + Math.max(0, diffMs / (1000 * 60 * 60));
      }, 0);
      avgResolutionHours = Number((totalHours / resolvedDocs.length).toFixed(1));
    }

    const resolutionRate =
      totalComplaints > 0 ? Number(((resolvedComplaints / totalComplaints) * 100).toFixed(1)) : 0;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    res.json({
      summary: {
        totalStudents,
        totalStaff,
        totalComplaints,
        pendingComplaints,
        inProgressComplaints,
        resolvedComplaints,
        rejectedComplaints,
        overdueComplaints,
        escalatedComplaints,
        avgResolutionHours,
        resolutionRate,
      },
      charts: {
        categoryWise: categoryStats.map((c) => ({ name: c._id, count: c.count })),
        departmentPerformance: departmentStats.map((d) => ({
          department: d._id,
          total: d.total,
          resolved: d.resolved,
          pending: d.pending,
        })),
        monthlyTrends: monthlyStats.map((m) => ({
          month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
          total: m.total,
          resolved: m.resolved,
          pending: m.pending,
        })),
      },
      feedbackSummary: feedbackAgg[0] || {
        avgOverall: 0,
        avgQuality: 0,
        avgBehaviour: 0,
        avgTime: 0,
        totalFeedback: 0,
        solvedCount: 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportComplaintsCSV(req, res, next) {
  try {
    const complaints = await Complaint.find()
      .populate('department', 'name')
      .populate('assignedStaff', 'fullName')
      .sort({ createdAt: -1 });

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Tracking ID',
      'Title',
      'Category',
      'Department',
      'Building',
      'Priority',
      'Status',
      'Anonymous',
      'Assigned Staff',
      'Overdue',
      'Escalation Level',
      'Created At',
      'Resolved At',
    ];

    const rows = complaints.map((c) =>
      [
        c.trackingId,
        c.title,
        c.category,
        c.department?.name || '',
        c.building || '',
        c.priority,
        c.status,
        c.isAnonymous ? 'Yes' : 'No',
        c.assignedStaff?.fullName || 'Unassigned',
        c.isOverdue ? 'Yes' : 'No',
        c.escalationLevel,
        c.createdAt?.toISOString() || '',
        c.resolvedAt?.toISOString() || '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');

    await recordAuditLog({
      actor: req.user,
      action: 'EXPORT_COMPLAINTS_CSV',
      entityType: 'Complaint',
      details: { count: complaints.length },
      req,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="campuscare-complaints-report.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function getUsers(req, res, next) {
  try {
    const { role, search, department } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (department) filter.department = department;
    if (search) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { studentId: rx }, { employeeId: rx }];
    }

    const users = await User.find(filter)
      .populate('department', 'name code')
      .populate('assignedHostel', 'name code')
      .sort({ createdAt: -1 });

    res.json({ users });
  } catch (err) {
    next(err);
  }
}

export async function createStaffOrUser(req, res, next) {
  try {
    const {
      fullName,
      email,
      password,
      role = ROLES.STAFF,
      employeeId,
      studentId,
      department,
      designation,
      phoneNumber,
      course,
      semester,
      year,
      permissions,
    } = req.body;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password || 'CampusCare@123', env.bcryptSaltRounds);
    let deptName = '';
    if (department) {
      const dept = await Department.findById(department);
      deptName = dept?.name || '';
    }

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      passwordHash,
      role,
      employeeId: employeeId || undefined,
      studentId: studentId || undefined,
      department: department || null,
      departmentName: deptName,
      designation: designation || '',
      phoneNumber: phoneNumber || '',
      course: course || '',
      semester: semester || '',
      year: year || '',
      permissions: permissions || {},
      isApproved: true,
      isActive: true,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'USER_CREATED_BY_ADMIN',
      entityType: 'User',
      entityId: user._id,
      details: { role, email: user.email },
      req,
    });

    res.status(201).json({ message: 'User created successfully.', user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const { id } = req.params;
    const allowed = [
      'fullName',
      'role',
      'department',
      'departmentName',
      'designation',
      'phoneNumber',
      'isApproved',
      'isActive',
      'permissions',
      'assignedHostel',
      'assignedRoom',
      'course',
      'semester',
      'year',
      'section',
    ];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }

    if (updates.department) {
      const dept = await Department.findById(updates.department);
      if (dept) updates.departmentName = dept.name;
    }

    const updated = await User.findByIdAndUpdate(id, updates, { new: true })
      .populate('department', 'name code')
      .populate('assignedHostel', 'name code');

    if (!updated) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await recordAuditLog({
      actor: req.user,
      action: 'USER_UPDATED_BY_ADMIN',
      entityType: 'User',
      entityId: updated._id,
      details: { updates },
      req,
    });

    res.json({ message: 'User updated.', user: updated.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

export async function getDepartments(_req, res, next) {
  try {
    const departments = await Department.find().populate('headOfDepartment', 'fullName email').sort({ name: 1 });
    res.json({ departments });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const dept = await Department.create(req.body);
    await recordAuditLog({
      actor: req.user,
      action: 'DEPARTMENT_CREATED',
      entityType: 'Department',
      entityId: dept._id,
      details: { name: dept.name, code: dept.code },
      req,
    });
    res.status(201).json({ department: dept });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(req, res, next) {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!dept) return res.status(404).json({ message: 'Department not found.' });
    res.json({ department: dept });
  } catch (err) {
    next(err);
  }
}

export async function getCampusLocations(_req, res, next) {
  try {
    const locations = await CampusLocation.find().sort({ name: 1 });
    res.json({ locations });
  } catch (err) {
    next(err);
  }
}

export async function createCampusLocation(req, res, next) {
  try {
    const location = await CampusLocation.create(req.body);
    await recordAuditLog({
      actor: req.user,
      action: 'CAMPUS_LOCATION_CREATED',
      entityType: 'CampusLocation',
      entityId: location._id,
      req,
    });
    res.status(201).json({ location });
  } catch (err) {
    next(err);
  }
}

export async function deleteCampusLocation(req, res, next) {
  try {
    await CampusLocation.findByIdAndDelete(req.params.id);
    res.json({ message: 'Campus location removed.' });
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const limit = Math.min(200, Number(req.query.limit) || 80);
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function getSystemSettings(_req, res, next) {
  try {
    let settings = await SystemSettings.findOne({ key: 'default' });
    if (!settings) {
      settings = await SystemSettings.create({ key: 'default' });
    }
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSystemSettings(req, res, next) {
  try {
    const settings = await SystemSettings.findOneAndUpdate(
      { key: 'default' },
      req.body,
      { new: true, upsert: true }
    );
    await recordAuditLog({
      actor: req.user,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entityType: 'SystemSettings',
      entityId: settings._id,
      req,
    });
    res.json({ message: 'Settings saved.', settings });
  } catch (err) {
    next(err);
  }
}

export async function triggerEscalationCheck(req, res, next) {
  try {
    const summary = await processDeadlinesAndEscalations();
    await recordAuditLog({
      actor: req.user,
      action: 'MANUAL_ESCALATION_CHECK',
      entityType: 'Complaint',
      details: summary,
      req,
    });
    res.json({ message: 'Deadline & escalation sweep completed.', summary });
  } catch (err) {
    next(err);
  }
}
