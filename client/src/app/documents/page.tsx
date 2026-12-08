import { RequireAuth } from '@/components/auth/require-auth';
import { DocumentsScreen } from '@/components/documents/documents-screen';

export default function DocumentsPage() {
  return <RequireAuth><DocumentsScreen /></RequireAuth>;
}
