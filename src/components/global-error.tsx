import type { ErrorComponentProps } from "@tanstack/react-router";
import { ErrorComponent, Link, useRouter } from "@tanstack/react-router";

export function GlobalError({ error }: ErrorComponentProps) {
	const router = useRouter();

	return (
		<main className="space-y-4 px-5 pt-32 md:px-10">
			<ErrorComponent error={error} />
			<div className="flex gap-4">
				<button
					type="button"
					onClick={() => router.invalidate()}
					className="underline"
				>
					Try again
				</button>
				<Link to="/" className="underline">
					Home
				</Link>
			</div>
		</main>
	);
}
