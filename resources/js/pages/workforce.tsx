import { Head } from '@inertiajs/react';
import App from '@/workforce/App';
import type { WorkforceState } from '@/workforce/types';

export default function Workforce({
    workforce,
}: {
    workforce: WorkforceState;
}) {
    return (
        <>
            <Head title="AI Operations Center" />
            <App initial={workforce} />
        </>
    );
}
