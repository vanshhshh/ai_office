import { redirect } from 'next/navigation';

export default function ControlPlaneIndexPage(): never {
  redirect('/control-plane/dashboard');
}

