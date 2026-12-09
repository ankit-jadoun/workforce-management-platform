import type { AuthRole } from '@/services/auth-api';

export type DemoRole = {
  id: AuthRole;
  title: string;
  useCase: string;
  email: string;
  password: string;
  capabilities: string[];
};

export const demoRoles: DemoRole[] = [
  {
    id: 'super_admin',
    title: 'Super Admin',
    useCase: 'Complete platform administration across the workspace.',
    email: 'superadmin123@gmail.com',
    password: 'AdminDemo!2026-Workforce',
    capabilities: [
      'Manage workspace settings and access',
      'Create and organize departments',
      'Invite HR, team managers, and employees',
      'Manage roles and account permissions',
      'Review organization-wide reports',
    ],
  },
  {
    id: 'hr_manager',
    title: 'HR Manager',
    useCase: 'Run employee operations, recruitment, and onboarding.',
    email: 'hrmanager123@gmail.com',
    password: 'HRDemo!2026-Workforce',
    capabilities: [
      'Manage employee records and profiles',
      'Move candidates through hiring and onboarding',
      'Review attendance and leave requests',
      'Organize employee documents',
      'Monitor people operations and reports',
    ],
  },
  {
    id: 'team_manager',
    title: 'Team Manager',
    useCase: 'Keep an assigned team connected and moving forward.',
    email: 'teammanager123@gmail.com',
    password: 'TeamMDemo!2026-Workforce',
    capabilities: [
      'View assigned team members',
      'Monitor team attendance',
      'Review team leave requests',
      'Track employee performance',
      'Manage permitted team activities',
    ],
  },
  {
    id: 'employee',
    title: 'Employee',
    useCase: 'Use a personal workspace for everyday work needs.',
    email: 'employee123@gmail.com',
    password: 'EmployeeDemo!2026-Workforce',
    capabilities: [
      'View and update a personal profile',
      'Check in and review attendance',
      'Request time off and track leave',
      'Access personal documents and announcements',
      'Follow personal performance updates',
    ],
  },
];
