import { Link } from "react-router-dom";
import { Construction } from "lucide-react";
import { Button } from "@/components/Button";

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
        <Construction className="h-7 w-7" />
      </span>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-slate-600">{description}</p>
      <p className="mt-2 text-sm text-slate-500">
        This page will be implemented in the next increment.
      </p>
      <Link to="/" className="mt-8">
        <Button variant="secondary">
          ← Back to home
        </Button>
      </Link>
    </div>
  );
}
