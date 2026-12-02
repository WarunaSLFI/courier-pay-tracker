import { AuthCard } from '@/components/AuthCard';
import { AuthForm } from '@/components/AuthForm';

export const metadata = { title: 'Create account – Courier Pay Tracker' };

export default function SignupPage() {
  return (
    <AuthCard title="Create your account">
      <AuthForm mode="signup" />
    </AuthCard>
  );
}
