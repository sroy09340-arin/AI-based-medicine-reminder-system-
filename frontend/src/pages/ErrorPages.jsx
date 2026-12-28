import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { Button, Card } from '../components/common/UI';

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9]">
      <PublicHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBEAEA] text-[#C0392B]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B365D]">Access restricted</h1>
          <p className="mt-2 text-sm text-[#5C6675]">
            You do not have administrator permissions to view this page. Contact your team
            administrator if you believe this is a mistake.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="primary">Go to Dashboard</Button>
            </Link>
            <Link to="/">
              <Button variant="neutral">Home</Button>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9]">
      <PublicHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F4F4] text-[#0F888D]">
            <Compass className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B365D]">Page not found</h1>
          <p className="mt-2 text-sm text-[#5C6675]">
            The page you are looking for does not exist or may have been moved.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/">
              <Button variant="primary">Back to Home</Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="secondary">Dashboard</Button>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
