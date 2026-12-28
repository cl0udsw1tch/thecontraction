"use client";


import { Flex } from "./ui/flex";
import { Button } from "./ui/button";
import { Nav } from "./nav";

import { ThemeToggle } from "./theme-toggle";

import { useAuth } from "@/lib/auth/auth-context";
import { Dropdown, DropdownItem } from "./ui/dropdown";
export function Header() {

    const { isAuthenticated, openAuthModal, logout } = useAuth();

    return (
        <Flex
            as="header"
            justify="between"
            align="center"
            className="w-full border-b border-border-a0 bg-surface-a0 px-6 py-4"
        >
            <Nav />
            <Flex gap="md">
                {isAuthenticated ? (
                    <Dropdown trigger={<Button size="sm">Profile</Button>}>
                        <DropdownItem onClick={logout}>Log out</DropdownItem>
                    </Dropdown>
                ) : (
                    <Button size="sm" onClick={() => openAuthModal("login")}>
                        Log In / Sign Up
                    </Button>
                )}
                <ThemeToggle />

            </Flex>

        </Flex>
    );
}
