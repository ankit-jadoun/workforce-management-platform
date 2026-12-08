import { ResendVerificationForm } from '@/components/auth/resend-verification-form';
import { VerifyEmailAction } from '@/components/auth/verify-email-action';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <VerifyEmailAction token={token ?? ''}><ResendVerificationForm /></VerifyEmailAction>;
}
