import { User } from '../auth/user.model.js';
import { Application } from './application.model.js';
import { Candidate } from './candidate.model.js';
import { Interview } from './interview.model.js';
import { JobOpening } from './job-opening.model.js';
import { Employee } from '../employees/employee.model.js';

export async function getRecruitmentOverview() {
  const [jobs, applications, interviewers] = await Promise.all([
    JobOpening.find().sort({ createdAt: -1 }).limit(500).lean(),
    Application.find().sort({ updatedAt: -1 }).limit(1000).lean(),
    User.find({ isActive: true, emailVerifiedAt: { $ne: null } }).select('_id fullName role').sort({ fullName: 1 }).limit(500).lean(),
  ]);
  const [candidates, interviews] = await Promise.all([
    Candidate.find({ _id: { $in: applications.map((item) => item.candidateId) } }).select('fullName email phone').lean(),
    Interview.find({ applicationId: { $in: applications.map((item) => item._id) } }).sort({ scheduledAt: 1 }).lean(),
  ]);
  const linkedEmployees = await Employee.find({ $or: [
    { _id: { $in: applications.map((item) => item.employeeId).filter(Boolean) } },
    { recruitmentApplicationId: { $in: applications.map((item) => item._id) } },
  ] }).select('employeeId fullName recruitmentApplicationId').lean();
  const candidateById = new Map(candidates.map((candidate) => [String(candidate._id), candidate]));
  const jobById = new Map(jobs.map((job) => [String(job._id), job]));
  const interviewerById = new Map(interviewers.map((person) => [String(person._id), person]));
  const employeeById = new Map(linkedEmployees.map((person) => [String(person._id), person]));
  const employeeByApplication = new Map(linkedEmployees.filter((person) => person.recruitmentApplicationId)
    .map((person) => [String(person.recruitmentApplicationId), person]));
  const interviewByApplication = new Map<string, Array<Record<string, unknown>>>();
  interviews.forEach((item) => {
    const list = interviewByApplication.get(String(item.applicationId)) ?? [];
    list.push({
      id: String(item._id), scheduledAt: item.scheduledAt, type: item.type, status: item.status,
      rating: item.rating, feedback: item.feedback, interviewerId: item.interviewerId ? String(item.interviewerId) : '',
      interviewerName: interviewerById.get(String(item.interviewerId))?.fullName ?? 'Unassigned',
    });
    interviewByApplication.set(String(item.applicationId), list);
  });
  return {
    jobs: jobs.map((job) => ({ id: String(job._id), title: job.title, department: job.department, location: job.location, employmentType: job.employmentType, description: job.description, headcount: job.headcount, status: job.status, closingDate: job.closingDate, createdAt: job.createdAt })),
    applications: applications.map((item) => {
      const candidate = candidateById.get(String(item.candidateId));
      const job = jobById.get(String(item.jobId));
      const employee = (item.employeeId && employeeById.get(String(item.employeeId))) || employeeByApplication.get(String(item._id));
      return {
        id: String(item._id), status: item.status, source: item.source, notes: item.notes, createdAt: item.createdAt,
        candidate: candidate ? { id: String(candidate._id), fullName: candidate.fullName, email: candidate.email, phone: candidate.phone } : null,
        job: job ? { id: String(job._id), title: job.title, department: job.department, location: job.location, employmentType: job.employmentType } : null,
        employeeProfile: employee ? { id: String(employee._id), employeeId: employee.employeeId, fullName: employee.fullName } : null,
        interviews: interviewByApplication.get(String(item._id)) ?? [],
      };
    }),
    interviewers: interviewers.map((person) => ({ id: String(person._id), fullName: person.fullName, role: person.role })),
  };
}
