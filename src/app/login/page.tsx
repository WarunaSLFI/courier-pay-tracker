import { AuthCard } from '@/components/AuthCard';
import { AuthForm } from '@/components/AuthForm';

export const metadata = { title: 'Log in – Courier Pay Tracker' };

export default function LoginPage() {
  return (
    <AuthCard title="Log in">
      <AuthForm mode="login" />
    </AuthCard>
  );
}
