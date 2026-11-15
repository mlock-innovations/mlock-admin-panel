import { redirect } from 'next/navigation';

// The panel's home address sends people to the dashboard. The middleware has already sent anyone who is not signed in to the login page.
export default function Home() {
  redirect('/dashboard');
}
