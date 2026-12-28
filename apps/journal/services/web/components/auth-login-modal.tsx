"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "./ui/modal";
import { Card } from "./ui/card";
import { Flex } from "./ui/flex";
import { Field } from "./ui/field";
import { Button } from "./ui/button";
import { Text } from "./ui/text";
import { useAuth } from "@/lib/auth/auth-context";
import { z, ZodError } from 'zod'
import { api, schemas } from "@/lib/api";
import axios from "axios";
import { getBodySchema, getResponseSchema, handle_err } from "@/lib/api-helpers";
import type { ZodiosBodyByAlias, ZodiosErrorByAlias, ZodiosBodyByPath, ZodiosErrorByPath } from '@zodios/core'
import { AxiosError } from "axios";
import { post$auth$login$body, post$auth$login$e401 } from "@/lib/api-types";

export function AuthLoginModal() {
    const { isAuthModalOpen, closeAuthModal, authMode, setAuthMode, login } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const isLogin = authMode === "login";

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);
        setIsSubmitting(true);

        const formData = new FormData(e.currentTarget);
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;

        try {
            const body = { email, password };
            if (authMode === "signup") {
                await axios("/api/auth/signup", { method: "POST", data: body });
            } else {
                await axios("/api/auth/login", { method: "POST", data: body });
            }
            login();
        } catch (err) {
            handle_err(err, setError);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Modal isOpen={isAuthModalOpen} onClose={closeAuthModal}>
            <Card width="sm" padding="lg">
                <form onSubmit={handleSubmit}>
                    <Flex direction="column" align="stretch" gap="md">
                        <Text as="h2" font="heading" size="2xl" className="text-center">
                            {isLogin ? "Log In" : "Sign Up"}
                        </Text>
                        <Field label="Email" type="email" name="email" placeholder="you@example.com" required />
                        <Field label="Password" type="password" name="password" required />
                        {error && (
                            <Text as="p" font="body" size="sm" className="text-center text-red-600">
                                {error}
                            </Text>
                        )}
                        <Button type="submit" isLoading={isSubmitting} className="w-full">
                            {isLogin ? "Log In" : "Sign Up"}
                        </Button>
                        <Text as="p" font="body" size="sm" tone="muted" className="text-center">
                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                            <button
                                type="button"
                                onClick={() => setAuthMode(isLogin ? "signup" : "login")}
                                className="font-heading text-text-a0 underline-offset-4 hover:underline"
                            >
                                {isLogin ? "Sign up" : "Log in"}
                            </button>
                        </Text>
                    </Flex>
                </form>
            </Card>
        </Modal>
    );
}
