const publicDemoEmails = new Set([
  'superadmin123@gmail.com',
  'hrmanager123@gmail.com',
  'teammanager123@gmail.com',
  'employee123@gmail.com',
]);

export function isPublicDemoAccount(email: string) {
  return publicDemoEmails.has(email.trim().toLowerCase());
}
