import { redirect } from 'next/navigation';

export default function OnboardingPage(): never {
  redirect('/auth?mode=signup');
}
