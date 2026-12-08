export const ROLES = {
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const COMPLAINT_CATEGORIES = [
  'Academic Issues',
  'Faculty-Related Issues',
  'Classroom Problems',
  'Laboratory Problems',
  'Library Problems',
  'Hostel Problems',
  'Mess / Food Quality',
  'Drinking Water',
  'Washroom / Sanitation',
  'Electricity Problems',
  'Internet / Wi-Fi',
  'Transport / Bus Problems',
  'Security Issues',
  'Ragging / Harassment',
  'Infrastructure Problems',
  'Maintenance Requests',
  'Other Issues',
];

export const SENSITIVE_CATEGORIES = [
  'Ragging / Harassment',
  'Security Issues',
  'Faculty-Related Issues',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Pending',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Reopened',
  'Rejected',
  'Escalated',
];

export const ACTIVE_STATUSES = [
  'Submitted',
  'Pending',
  'Under Review',
  'Assigned',
  'In Progress',
  'Reopened',
  'Escalated',
];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const DEFAULT_SLA_HOURS = {
  Critical: 6,
  High: 24,
  Medium: 72,
  Low: 120,
};

export const CATEGORY_DEPARTMENT_MAP = {
  'Academic Issues': 'Academic Affairs',
  'Faculty-Related Issues': 'Academic Affairs',
  'Classroom Problems': 'Facilities & Maintenance',
  'Laboratory Problems': 'IT & Lab Services',
  'Library Problems': 'Central Library',
  'Hostel Problems': 'Hostel Administration',
  'Mess / Food Quality': 'Hostel & Mess Committee',
  'Drinking Water': 'Facilities & Maintenance',
  'Washroom / Sanitation': 'Sanitation & Housekeeping',
  'Electricity Problems': 'Electrical Engineering Cell',
  'Internet / Wi-Fi': 'IT & Lab Services',
  'Transport / Bus Problems': 'Campus Transport Cell',
  'Security Issues': 'Campus Security',
  'Ragging / Harassment': 'Anti-Ragging & Grievance Cell',
  'Infrastructure Problems': 'Civil & Infrastructure',
  'Maintenance Requests': 'Facilities & Maintenance',
  'Other Issues': 'Student Welfare Office',
};

export const MAINTENANCE_TYPES = [
  'Fan Repair',
  'Light Repair',
  'Furniture Repair',
  'Projector Repair',
  'Computer / Lab Equipment Repair',
  'Water Cooler Repair',
  'Classroom Cleaning',
  'Electrical Repair',
];
