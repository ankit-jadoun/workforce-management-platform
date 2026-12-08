import { DepartmentDetailScreen } from '@/components/departments/department-detail-screen';

export default async function DepartmentPage({ params }: { params: Promise<{ departmentId: string }> }) {
  const { departmentId } = await params;
  return <DepartmentDetailScreen departmentId={departmentId} />;
}
