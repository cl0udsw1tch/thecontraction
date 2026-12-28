import { Flex } from "./ui/flex";
import { NavLink } from "./ui/nav-link";
import { useState } from "react";
const routes = [
    { href: "/", label: "Home" },
    { href: '/articles', label: 'Articles' },
    { href: '/leetcode', label: 'Leetcode' },
];

export function Nav() {
    return (
        <Flex as="nav" gap="md" aria-label="Main navigation">
            {routes.map((route) => (
                <NavLink key={route.href} href={route.href}>
                    {route.label}
                </NavLink>
            ))}
        </Flex>
    );

}
