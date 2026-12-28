import { type InputHTMLAttributes, forwardRef, useId } from "react";
import { Input } from "./input";
import { Text } from "./text";
import { Flex } from "./flex";

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(
    ({ label, error, id, ...props }, ref) => {
        const generatedId = useId();
        const inputId = id ?? generatedId;

        return (
            <Flex direction="column" align="stretch" gap="sm" className="w-full">
                <Text as="label" font="heading" size="sm" {...{ htmlFor: inputId }}>
                    {label}
                </Text>
                <Input ref={ref} id={inputId} error={!!error} {...props} />
                {error && (
                    <Text as="span" font="body" size="xs" className="text-danger-a0">
                        {error}
                    </Text>
                )}
            </Flex>
        );
    }
);

Field.displayName = "Field";
