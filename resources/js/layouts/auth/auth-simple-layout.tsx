import { Link } from '@inertiajs/react';
import { BrandMark } from '@/workforce/components/ui';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
            <div className="w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link
                            href={home()}
                            className="flex items-center gap-3 font-medium"
                        >
                            <BrandMark size={40} />
                            <span className="text-left">
                                <span className="block font-display text-[17px] leading-none font-bold tracking-[0.17em] text-white">
                                    INDOEZ
                                </span>
                                <span className="mt-1.5 block font-mono text-[8.5px] tracking-[0.155em] text-dim">
                                    AI WORKFORCE PLATFORM
                                </span>
                            </span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="text-xl font-medium">{title}</h1>
                            <p className="text-center text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
