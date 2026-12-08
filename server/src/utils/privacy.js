import { ROLES, SENSITIVE_CATEGORIES } from '../constants/domain.js';

/**
 * Formats a complaint document according to the viewer's role and identity.
 * - For anonymous complaints: hides reporter details from staff and other students.
 *   Only the reporter themselves and authorized administrators can see reporter identity.
 * - Never exposes reporter PII in public/map contexts.
 * - Respects hideAssignedStaffFromStudent privacy flag.
 */
export function serializeComplaintForUser(complaintDoc, viewer) {
  const obj = typeof complaintDoc.toObject === 'function' ? complaintDoc.toObject() : { ...complaintDoc };

  const viewerId = viewer?._id ? String(viewer._id) : null;
  const viewerRole = viewer?.role || 'public';
  const reporterId = obj.reporter?._id ? String(obj.reporter._id) : obj.reporter ? String(obj.reporter) : null;
  const isReporter = Boolean(viewerId && reporterId && viewerId === reporterId);
  const isAdmin = viewerRole === ROLES.ADMIN;

  if (obj.isAnonymous && !isReporter && !isAdmin) {
    obj.reporter = {
      _id: null,
      fullName: 'Anonymous Student',
      studentId: 'HIDDEN',
      departmentName: 'Confidential',
    };
    obj.privacyNotice =
      'Reporter identity is hidden from standard staff views. Authorized administrators may access restricted logs if required for safety or policy enforcement.';
  } else if (viewerRole === 'public') {
    delete obj.reporter;
    delete obj.assignedStaff;
  }

  if (obj.hideAssignedStaffFromStudent && viewerRole === ROLES.STUDENT) {
    obj.assignedStaff = obj.assignedStaff
      ? {
          _id: null,
          fullName: 'Assigned Department Officer',
          designation: 'Privacy Protected',
        }
      : null;
  }

  return obj;
}

/**
 * Checks whether a user is authorized to view a specific complaint.
 */
export function canUserAccessComplaint(complaint, user) {
  if (!user) return false;
  const userId = String(user._id);
  const reporterId = complaint.reporter?._id
    ? String(complaint.reporter._id)
    : String(complaint.reporter);

  if (user.role === ROLES.ADMIN) {
    return true;
  }

  if (user.role === ROLES.STUDENT) {
    const isSupporter = (complaint.supporters || []).some((s) => String(s) === userId);
    return reporterId === userId || isSupporter;
  }

  if (user.role === ROLES.STAFF) {
    const assignedStaffId = complaint.assignedStaff?._id
      ? String(complaint.assignedStaff._id)
      : complaint.assignedStaff
        ? String(complaint.assignedStaff)
        : null;
    const isDirectlyAssigned = assignedStaffId === userId;
    const complaintDeptId = complaint.department?._id
      ? String(complaint.department._id)
      : complaint.department
        ? String(complaint.department)
        : null;
    const userDeptId = user.department?._id
      ? String(user.department._id)
      : user.department
        ? String(user.department)
        : null;

    // Sensitive complaints (e.g. Ragging / Harassment) require explicit permission or direct assignment
    if (complaint.isSensitive || SENSITIVE_CATEGORIES.includes(complaint.category)) {
      return isDirectlyAssigned || Boolean(user.permissions?.canViewSensitiveComplaints);
    }

    return isDirectlyAssigned || Boolean(complaintDeptId && userDeptId && complaintDeptId === userDeptId);
  }

  return false;
}
