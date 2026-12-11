import AuthForm from '@/components/auth/AuthForm';
import { generateMetadata } from '@/utils/generateMetaData';
import { Metadata } from 'next';

export const metadata: Metadata = {
  ...generateMetadata('Create an account — Persona'),
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
