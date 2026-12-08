import type { AuthContext } from '../auth/auth.types.js';
import { PerformanceGoal } from './performance-goal.model.js';
import { PerformanceReview } from './performance-review.model.js';
import { performanceEmployeeScope } from './performance.access.js';

export async function getPerformanceOverview(actor: AuthContext) {
  const people = await performanceEmployeeScope(actor);
  const employeeIds = people.map((person) => person._id);
  if (!employeeIds.length) return { goals: [], reviews: [], employees: [] };
  const [goals, reviews] = await Promise.all([
    PerformanceGoal.find({ employeeId: { $in: employeeIds } }).sort({ targetDate: 1 }).limit(1000).lean(),
    PerformanceReview.find({ employeeId: { $in: employeeIds } }).sort({ period: -1 }).limit(1000).lean(),
  ]);
  const employeeById = new Map(people.map((person) => [String(person._id), person]));
  const own = people.find((person) => person.userId && String(person.userId) === actor.userId);
  const canManageDetails = (employeeId: unknown) => {
    if (actor.role === 'super_admin' || actor.role === 'hr_manager') return true;
    const employee = employeeById.get(String(employeeId));
    return actor.role === 'team_manager' && Boolean(own && employee?.reportingManagerId && String(employee.reportingManagerId) === String(own._id));
  };
  const ownerFields = (employeeId: unknown) => ({
    employeeId: String(employeeId), employeeName: employeeById.get(String(employeeId))?.fullName ?? 'Employee',
    employeeNumber: employeeById.get(String(employeeId))?.employeeId ?? '',
  });
  return {
    goals: goals.map((goal) => ({
      id: String(goal._id), ...ownerFields(goal.employeeId), title: goal.title, description: goal.description,
      category: goal.category, startDate: goal.startDate, targetDate: goal.targetDate, status: goal.status,
      progress: goal.progress, kpis: goal.kpis, canEditProgress: true, canManageDetails: canManageDetails(goal.employeeId),
    })),
    reviews: reviews.map((review) => ({
      id: String(review._id), ...ownerFields(review.employeeId), period: review.period, selfRating: review.selfRating,
      selfSummary: review.selfSummary, strengths: review.strengths, developmentAreas: review.developmentAreas,
      managerRating: review.managerRating, managerFeedback: review.managerFeedback, developmentPlan: review.developmentPlan,
      status: review.status, submittedAt: review.submittedAt, completedAt: review.completedAt,
      canReview: canManageDetails(review.employeeId) && !(employeeById.get(String(review.employeeId))?.userId && String(employeeById.get(String(review.employeeId))?.userId) === actor.userId),
    })),
    employees: people.map((person) => ({ id: String(person._id), fullName: person.fullName, employeeId: person.employeeId, canManageDetails: canManageDetails(person._id) })),
  };
}
