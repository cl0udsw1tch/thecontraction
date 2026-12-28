import { type AnchorHTMLAttributes, forwardRef } from "react";
import NextLink from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const linkVariants = cva(
    "font-heading underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-a0 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-a0 rounded-sm",
    {
        variants: {
            tone: {
                default: "text-text-a0",
                primary: "text-primary-a0",
                muted: "text-surface-a50",
            },
        },
        defaultVariants: {
            tone: "default",
        },
    }
);

export interface LinkProps
    extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "color">,
    VariantProps<typeof linkVariants> {
    href: string;
}

function isExternal(href: string) {
    return /^https?:\/\//.test(href) || href.startsWith("mailto:");
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
    ({ href, tone, className, children, ...props }, ref) => {
        const classes = cn(linkVariants({ tone }), className);

        if (isExternal(href)) {
            return (
                <a
                    ref={ref}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={classes}
                    {...props}
                >
                    {children}
                </a>
            );
        }

        return (
            <NextLink ref={ref} href={href} className={classes} {...props}>
                {children}
            </NextLink>
        );
    }
);

Link.displayName = "Link";
