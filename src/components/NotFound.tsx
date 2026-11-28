import { Link } from '@tanstack/react-router'
import * as React from 'react'

export function NotFound({ children }: { children?: React.ReactNode }) {
  return (
    <main className="space-y-4 px-5 pt-32 md:px-10">
      <h1 className="text-2xl font-bold">404</h1>
      {children ?? <p>The page you are looking for does not exist.</p>}
      <Link to="/" className="underline">
        Home
      </Link>
    </main>
  )
}
