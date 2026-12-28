"use client";

import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { Flex } from "./flex";

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: ReactNode;
}

export function Modal({ isOpen, onClose, children }: ModalProps) {
    useEffect(() => {
        if (!isOpen) return;
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <Flex
            align="center"
            justify="center"
            className="fixed inset-0 z-50 bg-dark-a0/50"
            onClick={onClose}
        >
            <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                {children}
            </div>
        </Flex>,
        document.body
    );
}
