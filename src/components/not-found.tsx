import { Link } from "@tanstack/react-router";

export function NotFound() {
	return (
		<main className="space-y-4 px-5 pt-32 md:px-10">
			<h1 className="font-bold text-2xl">404</h1>
			<p>The page you are looking for does not exist.</p>
			<Link to="/" className="underline">
				Home
			</Link>
		</main>
	);
}
