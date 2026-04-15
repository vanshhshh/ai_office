import { redirect } from 'next/navigation';

export default function AutonomyControlRedirectPage(): never {
  redirect('/control-plane/autonomy-control');
}