import { RequireAuth } from '@/components/auth/require-auth';
import { WorkspaceScreen } from '@/components/auth/workspace-screen';

export default function WorkspacePage() {
  return <RequireAuth><WorkspaceScreen /></RequireAuth>;
}
